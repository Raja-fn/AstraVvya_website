/**
 * Supabase Realtime for the mock backend: row changes, broadcasts and
 * presence, in the wire format of @supabase/realtime-js (version 2.0.0).
 */
import { createHash, randomUUID } from "node:crypto";
import type { Server } from "node:http";
import type { Duplex } from "node:stream";

import type { Row } from "./backend.mts";

interface Binding { id: number; event: string; table: string; filter?: string }
interface Member {
  socket: Duplex;
  joinRef: string | null;
  topic: string;
  userId: string | null;
  bindings: Binding[];
  key: string;
  presence: Row | null;
}

/** One WebSocket frame from the server. */
function frame(opcode: number, data: Buffer): Buffer {
  const n = data.length;
  const head =
    n < 126 ? Buffer.from([0x80 | opcode, n])
    : n < 65536 ? Buffer.from([0x80 | opcode, 126, n >> 8, n & 255])
    : Buffer.concat([Buffer.from([0x80 | opcode, 127, 0, 0, 0, 0]), Buffer.from(new Uint32Array([n]).buffer).reverse()]);
  return Buffer.concat([head, data]);
}

export function realtime(
  server: Server,
  userOfToken: (token: string | undefined) => string | null,
  canSee: (table: string, row: Row, userId: string | null) => boolean,
) {
  const members = new Set<Member>();
  const send = (m: { socket: Duplex }, message: unknown[]) => {
    if (m.socket.writable) m.socket.write(frame(1, Buffer.from(JSON.stringify(message))));
  };
  const tell = (m: Member, event: string, payload: unknown) => send(m, [null, null, m.topic, event, payload]);
  const others = (m: Member) => [...members].filter((x) => x !== m && x.topic === m.topic);

  const leave = (m: Member) => {
    members.delete(m);
    if (!m.presence) return;
    for (const x of others(m)) tell(x, "presence_diff", { joins: {}, leaves: { [m.key]: { metas: [m.presence] } } });
  };

  function onText(socket: Duplex, text: string) {
    const [joinRef, ref, topic, event, payload] = JSON.parse(text);
    const reply = (response: unknown = {}) =>
      send({ socket }, [joinRef, ref, topic, "phx_reply", { status: "ok", response }]);
    const member = [...members].find((m) => m.socket === socket && m.topic === topic);
    if (event === "phx_join") {
      if (member) leave(member);
      const config = payload.config ?? {};
      const bindings: Binding[] = (config.postgres_changes ?? []).map((b: Omit<Binding, "id">, i: number) => ({ ...b, id: i + 1 }));
      const m: Member = {
        socket, joinRef, topic, bindings, presence: null,
        userId: userOfToken(payload.access_token), key: config.presence?.key || randomUUID(),
      };
      members.add(m);
      reply({ postgres_changes: bindings });
      const here = Object.fromEntries(others(m).filter((x) => x.presence).map((x) => [x.key, { metas: [x.presence] }]));
      tell(m, "presence_state", here);
      if (bindings.length) {
        tell(m, "system", { extension: "postgres_changes", status: "ok", channel: topic, message: "Subscribed to PostgreSQL" });
      }
      return;
    }
    if (event === "phx_leave" && member) leave(member);
    if (event === "presence" && member && payload.event === "track") {
      member.presence = { phx_ref: randomUUID(), ...payload.payload };
      const joins = { [member.key]: { metas: [member.presence] } };
      for (const x of [member, ...others(member)]) tell(x, "presence_diff", { joins, leaves: {} });
    }
    if (event === "broadcast" && member) for (const x of others(member)) tell(x, "broadcast", payload);
    if (ref) reply();
  }

  /** Broadcasts from the browser come as bytes: lengths, names, then JSON. */
  function onBinary(socket: Duplex, data: Buffer) {
    const [, joinRef = 0, ref = 0, topic = 0, event = 0, meta = 0] = data;
    let at = 7 + joinRef + ref;
    const next = (n: number) => data.subarray(at, (at += n)).toString();
    const topicName = next(topic);
    const eventName = next(event);
    at += meta;
    const payload = JSON.parse(data.subarray(at).toString());
    const from = [...members].find((m) => m.socket === socket && m.topic === topicName);
    if (from) for (const x of others(from)) tell(x, "broadcast", { type: "broadcast", event: eventName, payload });
  }

  server.on("upgrade", (req, socket: Duplex) => {
    const accept = createHash("sha1")
      .update(`${req.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    let buffer = Buffer.alloc(0);
    socket.on("data", (chunk: Buffer) => {
      buffer = Buffer.concat([buffer, chunk]);
      while (buffer.length >= 6) {
        const opcode = buffer[0]! & 15;
        let n = buffer[1]! & 127;
        let at = 2;
        if (n === 126) [n, at] = [buffer.readUInt16BE(2), 4];
        else if (n === 127) {
          if (buffer.length < 10) return;
          [n, at] = [Number(buffer.readBigUInt64BE(2)), 10];
        }
        if (buffer.length < at + 4 + n) return;
        const mask = buffer.subarray(at, at + 4);
        const data = Buffer.from(buffer.subarray(at + 4, at + 4 + n).map((b, i) => b ^ mask[i % 4]!));
        buffer = buffer.subarray(at + 4 + n);
        if (opcode === 8) socket.end(frame(8, data));
        else if (opcode === 9) socket.write(frame(10, data));
        else if (opcode === 1) onText(socket, data.toString());
        else if (opcode === 2) onBinary(socket, data);
      }
    });
    const gone = () => [...members].filter((m) => m.socket === socket).forEach(leave);
    socket.on("close", gone);
    socket.on("error", gone);
  });

  /** Tells everyone who watches the row, and may read it. */
  return function changed(table: string, type: "INSERT" | "UPDATE" | "DELETE", row: Row, old: Row) {
    for (const m of members) {
      const ids = m.bindings
        .filter((b) => {
          const [, col = "", value] = /^(\w+)=eq\.(.*)$/.exec(b.filter ?? "") ?? [];
          return b.table === table && (b.event === "*" || b.event === type) && (!b.filter || String(row[col]) === value);
        })
        .map((b) => b.id);
      if (!ids.length || !canSee(table, row, m.userId)) continue;
      tell(m, "postgres_changes", {
        ids,
        data: { type, schema: "public", table, commit_timestamp: new Date().toISOString(), columns: [], record: type === "DELETE" ? {} : row, old_record: old, errors: null },
      });
    }
  };
}
