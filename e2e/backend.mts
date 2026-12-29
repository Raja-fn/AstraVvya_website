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

function userOf(req: IncomingMessage): string | null {
  const token = req.headers.authorization?.split(" ")[1]?.split(".")[1];
  try {
    const sub = JSON.parse(Buffer.from(token ?? "", "base64url").toString()).sub;
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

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

async function body(req: IncomingMessage): Promise<Row> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  try {
    return JSON.parse(Buffer.concat(chunks).toString() || "{}") as Row;
  } catch {
    return {};
  }
}

const OWNED = ["birth_profiles", "user_addresses", "store_orders", "pooja_bookings", "wallets", "pandit_applications", "notifications", "ai_conversations", "chat_passes", "subscriptions", "follows", "community_likes", "notification_seen", "consultations"];

/** Column defaults the site relies on. */
const DEFAULTS: Record<string, Row> = { birth_profiles: { is_primary: false } };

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
  const own = (r: Row) => !OWNED.includes(table) || r.user_id === userId;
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
    const added = (Array.isArray(input) ? input : [input]).map((r: Row) => ({
      id: randomUUID(),
      user_id: userId,
      created_at: new Date().toISOString(),
      ...DEFAULTS[table],
      ...r,
    }));
    rows.push(...added);
    return reply(added, 201);
  }
  const hit = rows.filter((r) => own(r) && matches(r, url.searchParams));
  if (req.method === "PATCH") {
    const change = await body(req);
    hit.forEach((r) => Object.assign(r, change));
  } else if (req.method === "DELETE") {
    db[table] = rows.filter((r) => !hit.includes(r));
  }
  return reply(hit);
}

const port = Number(process.env.MOCK_PORT ?? 54399);
createServer((req, res) => {
  handle(req, res).catch((e) => {
    console.error(e);
    res.writeHead(500).end("{}");
  });
}).listen(port, () => console.log(`mock backend on ${port}`));
