/**
 * A stand-in for Supabase, so browser tests never touch the live database,
 * send SMS or take payments. Holds everything in memory and speaks just
 * enough of the auth, REST and functions APIs for the site.
 *
 * Each signed-in test user (by phone) only sees rows with their own user_id.
 * Code for every phone: 123456.
 */
import { createHash, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { functions, rpcs, seed } from "./fixtures.mts";
import { realtime } from "./realtime.mts";

export type Row = Record<string, unknown>;
export interface Context {
  userId: string | null;
  db: Record<string, Row[]>;
}

const db: Record<string, Row[]> = seed();
const users = new Map<string, Row>();
const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");

const uuidOf = (text: string) => {
  const h = createHash("md5").update(text).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20)}`;
};

function session(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const id = uuidOf(digits);
  const user = {
    id,
    aud: "authenticated",
    role: "authenticated",
    phone: digits,
    app_metadata: { provider: "phone" },
    user_metadata: {},
    created_at: new Date().toISOString(),
  };
  users.set(id, user);
  if (!db.profiles!.some((p) => p.id === id)) {
    // Numbers ending in 99 are pandits.
    const role = digits.endsWith("99") ? "astrologer" : "user";
    db.profiles!.push({ id, role, language: null, full_name: null });
  }
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const access = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: id, exp, role: "authenticated", aud: "authenticated", session_id: randomUUID() })}.c2ln`;
  return {
    access_token: access,
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    refresh_token: digits,
    user,
  };
}

function userOfToken(token?: string): string | null {
  try {
    const sub = JSON.parse(Buffer.from(token?.split(".")[1] ?? "", "base64url").toString()).sub;
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

const userOf = (req: IncomingMessage) => userOfToken(req.headers.authorization?.split(" ")[1]);

/** col=eq.x, in.(a,b), is.null, not.is.null, gt/gte/lt/lte, or=(…) is ignored. */
function matches(row: Row, params: URLSearchParams): boolean {
  for (const [key, raw] of params) {
    if (["select", "order", "limit", "offset", "or", "on_conflict", "columns"].includes(key) || key.includes(".")) continue;
    const negate = raw.startsWith("not.");
    const [, op, value = ""] = /^(\w+)\.(.*)$/s.exec(negate ? raw.slice(4) : raw) ?? [];
    const cell = row[key];
    const text = String(cell);
    const ok =
      op === "eq" ? text === value
      : op === "neq" ? text !== value
      : op === "is" ? (value === "null" ? cell == null : text === value)
      : op === "in" ? value.slice(1, -1).split(",").map((v) => v.replace(/^"|"$/g, "")).includes(text)
      : op === "gt" ? text > value
      : op === "gte" ? text >= value
      : op === "lt" ? text < value
      : op === "lte" ? text <= value
      : true;
    if (ok === negate) return false;
  }
  return true;
}

async function bytes(req: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return Buffer.concat(chunks);
}
async function body(req: IncomingMessage): Promise<Row> {
  const data = await bytes(req);
  try {
    return JSON.parse(data.toString() || "{}") as Row;
  } catch {
    return {};
  }
}

const OWNED = ["birth_profiles", "user_addresses", "store_orders", "pooja_bookings", "wallets", "pandit_applications", "notifications", "ai_conversations", "chat_passes", "subscriptions", "follows", "community_likes", "notification_seen"];
/** Row level security: what a user may read. */
function canSee(table: string, r: Row, userId: string | null): boolean {
  if (table === "consultations") return userId !== null && (r.user_id === userId || r.astrologer_id === userId);
  if (table === "messages") return !!db.consultations?.some((c) => c.id === r.consultation_id && canSee("consultations", c, userId));
  if (table === "ai_messages") return !!db.ai_conversations?.some((c) => c.id === r.conversation_id && c.user_id === userId);
  if (table === "notifications" && r.user_id === null) return true;
  if (table === "pooja_bookings" && r.astrologer_id === userId) return true;
  return !OWNED.includes(table) || r.user_id === userId;
}

/** Pandits see their own rows by another column than user_id. */
const PANDIT_COLUMN: Record<string, string> = {
  pooja_bookings: "astrologer_id", pooja_packages: "astrologer_id", live_sessions: "astrologer_id", community_posts: "author_id",
};

/** Uploaded pictures, by path. */
const files = new Map<string, Buffer>();

/** Column defaults the site relies on. */
const DEFAULTS: Record<string, Row> = {
  birth_profiles: { is_primary: false },
  pandit_applications: { status: "pending", admin_note: null },
  pooja_packages: { status: "pending", admin_note: null, sort: 0 },
  community_posts: { status: "live", like_count: 0, media_url: null },
  live_sessions: { status: "live", ended_at: null },
};
/** Values the database fills in from who is asking. */
function filled(table: string, userId: string | null): Row {
  const column = PANDIT_COLUMN[table];
  if (!column || table === "pooja_bookings") return {};
  const me = db.astrologers?.find((a) => a.id === userId);
  return {
    [column]: userId,
    started_at: new Date().toISOString(),
    ...(me && { astrologers: { display_name: me.display_name, photo_url: me.photo_url } }),
  };
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://x");
  const send = (status: number, data: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(data === undefined ? "" : JSON.stringify(data));
  };
  res.setHeader("access-control-allow-origin", req.headers.origin ?? "*");
  res.setHeader("access-control-allow-headers", req.headers["access-control-request-headers"] ?? "*");
  res.setHeader("access-control-allow-methods", "*");
  res.setHeader("access-control-expose-headers", "content-range");
  if (req.method === "OPTIONS") return send(200, {});

  const userId = userOf(req);
  const context: Context = { userId, db };
  const path = url.pathname;

  if (path === "/auth/v1/otp") return send(200, {});
  if (path === "/auth/v1/verify") {
    const { phone, token } = await body(req);
    return token === "123456"
      ? send(200, session(String(phone)))
      : send(403, { code: "otp_expired", error_code: "otp_expired", msg: "Token has expired or is invalid" });
  }
  if (path === "/auth/v1/token") return send(200, session(String((await body(req)).refresh_token)));
  if (path === "/auth/v1/user") return userId && users.has(userId) ? send(200, users.get(userId)) : send(401, { msg: "no" });
  if (path.startsWith("/auth/v1/logout")) return send(204, undefined);
  if (path.startsWith("/auth/v1/")) return send(200, { keys: [] });

  const file = /^\/storage\/v1\/object\/(sign\/)?(chat-attachments\/.+)$/.exec(path);
  if (file) {
    const [, sign, name = ""] = file;
    if (req.method === "GET") {
      if (!files.has(name) || !url.searchParams.has("token")) return send(400, { message: "Object not found" });
      res.writeHead(200, { "content-type": "image/jpeg" });
      return void res.end(files.get(name));
    }
    if (!db.consultations?.some((c) => name.startsWith(`chat-attachments/${c.id}/`) && canSee("consultations", c, userId))) {
      return send(400, { statusCode: "403", message: "new row violates row-level security policy" });
    }
    if (sign) return send(200, { signedURL: `/object/sign/${name}?token=t` });
    // A form upload: the picture is the last part.
    const form = await bytes(req);
    const from = form.lastIndexOf("\r\n\r\n") + 4;
    files.set(name, form.subarray(from, form.lastIndexOf("\r\n--")));
    return send(200, { Key: name, Id: randomUUID() });
  }

  // Buckets anyone can read; people write into their own folder.
  const open = /^\/storage\/v1\/object\/(public\/)?((?:community-media|pandit-photos)\/([^/]+)\/.+)$/.exec(path);
  if (open) {
    const [, , name = "", folder] = open;
    if (req.method === "GET") {
      if (!files.has(name)) return send(400, { message: "Object not found" });
      res.writeHead(200, { "content-type": "image/jpeg" });
      return void res.end(files.get(name));
    }
    if (folder !== userId) return send(400, { statusCode: "403", message: "new row violates row-level security policy" });
    const form = await bytes(req);
    files.set(name, form.subarray(form.lastIndexOf("\r\n\r\n") + 4, form.lastIndexOf("\r\n--")));
    return send(200, { Key: name, Id: randomUUID() });
  }

  const rpc = /^\/rest\/v1\/rpc\/(\w+)$/.exec(path)?.[1];
  const fn = /^\/functions\/v1\/([\w-]+)$/.exec(path)?.[1];
  if (rpc || fn) {
    const run = rpc ? rpcs[rpc] : functions[fn!];
    if (!run) return send(404, { message: `Not in the mock: ${rpc ?? fn}` });
    try {
      return send(200, (await run((await body(req)) as never, context)) ?? null);
    } catch (e) {
      const { status = 400, ...rest } = e as { status?: number };
      return send(status, rest);
    }
  }

  const table = /^\/rest\/v1\/(\w+)$/.exec(path)?.[1];
  if (!table) return send(404, { message: "Not in the mock" });
  const rows = (db[table] ??= []);
  const own = (r: Row) => canSee(table, r, userId);
  const single = req.headers.accept?.includes("vnd.pgrst.object");
  const reply = (found: Row[], status = 200) => {
    res.setHeader("content-range", `0-${Math.max(found.length - 1, 0)}/${found.length}`);
    if (!single) return send(status, found);
    return found.length === 1 ? send(status, found[0]) : send(406, { code: "PGRST116", message: "not one row", details: `${found.length} rows` });
  };
  if (req.method === "GET" || req.method === "HEAD") {
    let found = rows.filter((r) => own(r) && matches(r, url.searchParams));
    for (const o of (url.searchParams.get("order") ?? "").split(",").filter(Boolean).reverse()) {
      const [col = "", dir] = o.split(".");
      found = [...found].sort((a, b) => {
        const [x, y] = [a[col], b[col]] as [string, string];
        return (x < y ? -1 : x > y ? 1 : 0) * (dir === "desc" ? -1 : 1);
      });
    }
    const limit = Number(url.searchParams.get("limit") ?? 1000);
    return reply(found.slice(Number(url.searchParams.get("offset") ?? 0)).slice(0, limit));
  }
  if (req.method === "POST") {
    const input = await body(req);
    if (table === "messages" && !db.consultations?.some((c) => c.id === input.consultation_id && c.status === "active" && canSee("consultations", c, userId))) {
      return send(403, { code: "42501", message: "new row violates row-level security policy" });
    }
    const title = input.title;
    if (table === "live_sessions" && rows.some((r) => r.status === "live" && r.astrologer_id === userId)) {
      return send(409, { code: "23505", message: `duplicate key value violates unique constraint "live_sessions_one_per_pandit" (${title})` });
    }
    const added = (Array.isArray(input) ? input : [input]).map((r: Row) => ({
      id: randomUUID(),
      user_id: userId,
      created_at: new Date().toISOString(),
      ...DEFAULTS[table],
      ...filled(table, userId),
      ...(table === "messages" && { sender_id: userId, body: null, attachment_url: null }),
      ...r,
    }));
    rows.push(...added);
    return reply(added, 201);
  }
  const hit = rows.filter((r) => own(r) && matches(r, url.searchParams));
  if (req.method === "PATCH") {
    const change = await body(req);
    hit.forEach((r) => Object.assign(r, change));
    // Every change by a pandit goes back to the admin.
    if (["pooja_packages", "pandit_applications"].includes(table) && !("status" in change)) {
      hit.forEach((r) => (r.status = "pending"));
    }
  } else if (req.method === "DELETE") {
    db[table] = rows.filter((r) => !hit.includes(r));
  }
  return reply(hit);
}

const port = Number(process.env.MOCK_PORT ?? 54399);
const server = createServer((req, res) => {
  handle(req, res)
    .then(() => req.method !== "GET" && publish())
    .catch((e) => {
      console.error(e);
      res.writeHead(500).end("{}");
    });
});
const changed = realtime(server, userOfToken, canSee);

/** Sends what changed in the tables the site watches since the last look. */
const watched = ["consultations", "messages", "notifications", "wallets", "live_sessions", "astrologers"];
const look = () => new Map(watched.map((t) => [t, new Map((db[t] ?? []).map((r) => [r, JSON.stringify(r)]))]));
let last = look();
function publish() {
  const now = look();
  for (const table of watched) {
    const before = last.get(table)!;
    const after = now.get(table)!;
    for (const [row, text] of after) {
      const old = before.get(row);
      if (old === undefined) changed(table, "INSERT", row, {});
      else if (old !== text) changed(table, "UPDATE", row, JSON.parse(old));
    }
    for (const row of before.keys()) if (!after.has(row)) changed(table, "DELETE", row, row);
  }
  last = now;
}

server.listen(port, () => console.log(`mock backend on ${port}`));
