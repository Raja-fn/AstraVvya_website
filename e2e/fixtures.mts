import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import type { Context, Row } from "./backend.mts";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
/** Today in India, as the site works it out. */
const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

const astrologer = (n: number, display_name: string, status: string, o: Row = {}): Row => ({
  id: uuid(n), display_name, status, bio: "Twenty years of guidance for families.", photo_url: null,
  skills: ["Vedic", "Love"], languages: ["Hindi", "English"], experience_years: 20, chat_rate_paise: 1500,
  rating_avg: 4.8, rating_count: 12, orders_count: 40, busy_until: null, is_verified: true, can_post: true, ...o,
});
const raj = { display_name: "Pandit Raj", photo_url: null };
const pooja = (n: number, title: string, price_paise: number, o: Row): Row => ({
  id: uuid(n), title, price_paise, astrologer_id: null, description: "Performed with full vidhi.",
  includes: ["Samagri", "Video of the pooja"], duration_minutes: 60, temple_name: null, temple_city: null,
  temple_slug: null, image_url: null, status: "approved", is_active: true, sort: n,
  created_at: "2026-12-01T00:00:00Z", astrologers: null, ...o,
});
const product = (n: number, name: string, price_paise: number, o: Row = {}): Row => ({
  id: uuid(n), name, name_hi: null, category_id: uuid(50), description: `About the ${name}.`, description_hi: null,
  includes: ["Diya", "Incense"], includes_hi: [], price_paise, mrp_paise: null, image_urls: [], rating_avg: 0,
  rating_count: 0, stock: null, is_active: true, sort_order: n, created_at: "2026-12-01T00:00:00Z", ...o,
});
const reading = (sign: number, period: string, period_start: string, lang = "en"): Row => ({
  sign, period, period_start, lang, text: `A steady day for sign ${sign}.`, is_sample: false,
  scores_json: { love: 72, career: 64, health: 81, money: 55, lucky_number: 7, lucky_colour: "Yellow", good_time: "9–11 AM" },
});

const fixture = (name: string) =>
  JSON.parse(readFileSync(new URL(`../tests/fixtures/${name}.json`, import.meta.url), "utf8"));
const iso = (ms = 0) => new Date(Date.now() + ms).toISOString();

/** Made-up data for the browser tests. */
export const seed = (): Record<string, Row[]> => ({
  profiles: [],
  astrologers: [
    astrologer(1, "Pandit Raj", "online"),
    astrologer(2, "Acharya Meera", "busy", { skills: ["Tarot"], rating_avg: 0, rating_count: 0 }),
    astrologer(3, "Guru Dev", "offline", { skills: ["Vedic", "Love", "Career", "Marriage", "Health", "Finance"] }),
    astrologer(4, "Not Listed", "online", { is_verified: false }),
  ],
  astrologer_services: [
    { astrologer_id: uuid(1), kind: "video_call", title: "Kundli reading", description: "Over video", duration_minutes: 30, price_paise: 99900, is_active: true, sort: 1 },
    { astrologer_id: uuid(1), kind: "puja", title: "Griha shanti", description: "", duration_minutes: null, price_paise: null, is_active: true, sort: 2 },
  ],
  temples: [
    { slug: "somnath", name: "Somnath Temple", city: "Veraval", state: "Gujarat", deity: "Lord Shiva", about: "The first of the twelve Jyotirlingas.", image_url: null, sort: 1, is_active: true },
    { slug: "empty", name: "Empty Mandir", city: "Puri", state: "Odisha", deity: "", about: "", image_url: null, sort: 2, is_active: true },
  ],
  pooja_packages: [
    pooja(21, "Rudrabhishek", 210000, { kind: "temple", category: "temple", temple_slug: "somnath", temple_name: "Somnath Temple", temple_city: "Veraval" }),
    pooja(22, "Laghu Rudra", 110000, { kind: "temple", category: "temple", temple_slug: "somnath", temple_name: "Somnath Temple", temple_city: "Veraval" }),
    pooja(23, "Vivah Sanskar", 1100000, { kind: "home", category: "wedding", advance_paise: 330000, astrologer_id: uuid(1), astrologers: raj }),
    pooja(24, "Lakshmi Puja", 150000, { kind: "online", category: "festival", astrologer_id: uuid(1), astrologers: raj }),
    pooja(25, "Waiting for review", 100, { kind: "online", category: "other", status: "pending" }),
  ],
  store_categories: [
    { id: uuid(50), slug: "kits", name: "Puja Kits", name_hi: "पूजा किट", sort_order: 1, is_active: true },
    { id: uuid(51), slug: "malas", name: "Malas", name_hi: null, sort_order: 2, is_active: true },
  ],
  store_products: [
    product(41, "Navratri Kit", 99900, { mrp_paise: 124900, name_hi: "नवरात्रि किट", stock: 2 }),
    product(42, "Rudraksha Mala", 49950, { category_id: uuid(51), rating_avg: 4.5, rating_count: 8 }),
    product(43, "Brass Diya", 25000, { stock: 0 }),
  ],
  community_posts: [
    { id: uuid(61), author_id: uuid(1), kind: "text", body: "Om Namah Shivaya to all.", media_url: null, status: "live", like_count: 3, created_at: "2026-12-20T05:00:00Z", astrologers: raj },
    { id: uuid(62), author_id: uuid(1), kind: "video", body: "Evening aarti", media_url: "http://localhost:54399/missing.mp4", status: "live", like_count: 0, created_at: "2026-12-19T05:00:00Z", astrologers: raj },
    { id: uuid(63), author_id: uuid(1), kind: "text", body: "Hidden by an admin", media_url: null, status: "hidden", like_count: 0, created_at: "2026-12-21T05:00:00Z", astrologers: raj },
  ],
  live_sessions: [
    { id: uuid(71), astrologer_id: uuid(1), title: "Evening aarti", status: "live", started_at: "2026-12-28T12:00:00Z", ended_at: null, astrologers: raj },
    { id: uuid(72), astrologer_id: uuid(1), title: "Yesterday", status: "ended", started_at: "2026-12-27T12:00:00Z", ended_at: "2026-12-27T13:00:00Z", astrologers: raj },
  ],
  ai_astrologers: [
    { id: uuid(81), name: "Vidya", name_hi: "विद्या", specialty: "Career and money", specialty_hi: "करियर और धन", intro: "Clear, practical answers.", intro_hi: null, photo_url: null, is_active: true, sort: 1 },
    { id: uuid(82), name: "Arjun Dev", name_hi: "अर्जुन देव", specialty: "Love and marriage", specialty_hi: "प्रेम और विवाह", intro: "Gentle guidance.", intro_hi: null, photo_url: null, is_active: true, sort: 2 },
  ],
  // Only today's readings, and none for Pisces.
  horoscopes: Array.from({ length: 11 }, (_, i) => reading(i + 1, "daily", today)),
  app_config: [
    { key: "home_offer", value: { enabled: true, label: "First chat", title: "Your first {minutes} minutes are free", button: "Chat now" } },
    { key: "free_chat_minutes", value: 5 },
    { key: "store_free_shipping_from_paise", value: 49900 },
    { key: "store_cod_max_paise", value: 100000 },
    { key: "support", value: { email: "help@example.com", phone: "+91 98765 43210", hours: "10 AM to 7 PM" } },
    { key: "terms_text", value: "Test terms.\n\nSecond paragraph." },
  ],
});

const asked = (db: Record<string, Row[]>, userId: string | null) =>
  (db.ai_messages ?? []).filter((m) => m.role === "user" && db.ai_conversations!.some((c) => c.id === m.conversation_id && c.user_id === userId)).length;

type Handler = (input: never, context: Context) => unknown;

const PLACES = [
  { id: 1, name: "Pune", admin1: "Maharashtra", country: "India", lat: 18.52, lng: 73.85, tz: "Asia/Kolkata" },
  { id: 2, name: "Punalur", admin1: "Kerala", country: "India", lat: 9.01, lng: 76.92, tz: "Asia/Kolkata" },
];

export const rpcs: Record<string, Handler> = {
  my_payout_details: (_: Row, { userId, db }) =>
    (db.payouts ?? []).filter((r) => r.user_id === userId).map((r) => ({
      account_holder: r.p_account_holder, account_last4: String(r.p_account_number).slice(-4), ifsc: r.p_ifsc,
      pan_masked: `XXXXX${String(r.p_pan).slice(-5)}`, aadhaar_last4: r.p_aadhaar_last4,
    })),
  save_payout_details: (q: Row, { userId, db }) => {
    needUser(userId);
    db.payouts = [...(db.payouts ?? []).filter((r) => r.user_id !== userId), { ...q, user_id: userId }];
  },
  place_cod_order: (q: { p_items: { product_id: string; quantity: number }[]; p_address_id: string }, context) => {
    const row = storeOrder({ items: q.p_items, address_id: q.p_address_id }, context);
    const mine = (context.db.store_orders ??= []).filter((o) => o.user_id === context.userId && o.payment_gateway === "cod");
    if (mine.length >= 3) throw { status: 400, code: "23514", hint: "cod_open_orders" };
    const saved = { ...row, id: randomUUID(), status: "paid", payment_gateway: "cod", created_at: iso() };
    context.db.store_orders.push(saved);
    return saved.id;
  },
  my_premium: (_: Row, { userId, db }) => (db.premium ?? []).filter((r) => r.user_id === userId),
  // What Razorpay's webhook does on the real server.
  fake_webhook: ({ order_id }: { order_id: string }, { db }) => {
    for (const table of ["store_orders", "pooja_bookings", "chat_passes"]) {
      const row = db[table]?.find((r) => r.order_id === order_id);
      if (row) Object.assign(row, { status: "paid", paid_at: new Date().toISOString() });
    }
  },
  start_consultation: (q: { p_astrologer_id: string; p_pass_id?: string }, { userId, db }) => {
    const pass = db.chat_passes?.find((p) => p.id === q.p_pass_id && p.user_id === userId);
    if (q.p_pass_id && pass?.status !== "paid") throw { status: 400, code: "23514", hint: "pass_unavailable" };
    if (pass) pass.status = "used";
    const profile = db.birth_profiles?.find((p) => p.user_id === userId && p.is_primary);
    const row = {
      id: crypto.randomUUID(), user_id: userId, astrologer_id: q.p_astrologer_id, status: "requested", started_at: null,
      ended_at: null, rate_paise: 1500, free_seconds: pass ? 0 : 300, billed_seconds: 0, billed_paise: 0, payout_paise: 0,
      requested_at: iso(), end_reason: null, billing: pass ? "pass" : "wallet", prepaid_seconds: pass ? (pass.minutes as number) * 60 : 0,
      birth_details_json: { name: profile?.name ?? "User" },
    };
    (db.consultations ??= []).push(row);
    return row;
  },
  respond_consultation: (q: { p_id: string; p_accept: boolean }, { userId, db }) => {
    const c = db.consultations?.find((x) => x.id === q.p_id && x.astrologer_id === userId && x.status === "requested");
    if (!c) throw { status: 400, code: "P0001", message: "not open" };
    if (!q.p_accept) return Object.assign(c, { status: "cancelled", end_reason: "declined" });
    (db.messages ??= []).push({
      id: randomUUID(), consultation_id: c.id, sender_id: null, attachment_url: null, created_at: iso(),
      body: `Birth details: ${(c.birth_details_json as Row).name}, 21 Mar 1995, 10:30, Pune`,
    });
    return Object.assign(c, { status: "active", started_at: iso(), billed_seconds: 60 });
  },
  end_stale_lives: (_: Row, { userId, db }) => {
    needUser(userId);
    for (const l of db.live_sessions!) {
      // The sample live is as old as the sample data.
      if (l.title === "Left running" && l.status === "live") l.status = "ended";
    }
  },
  set_astrologer_status: (q: { p_status: string }, { userId, db }) => {
    const a = db.astrologers?.find((x) => x.id === userId);
    if (!a || a.status === "busy") throw { status: 400, code: "P0001", message: "busy", hint: "busy" };
    a.status = q.p_status;
  },
  respond_pooja_booking: (q: { p_id: string; p_accept: boolean; p_note: string | null }, { userId, db }) => {
    const b = db.pooja_bookings?.find((x) => x.id === q.p_id && x.astrologer_id === userId && x.status === "paid");
    if (!b) throw { status: 400, code: "P0001", message: "not pending", hint: "not_pending" };
    if (!q.p_accept && !q.p_note) throw { status: 400, code: "P0001", message: "note", hint: "note_required" };
    Object.assign(b, { status: q.p_accept ? "confirmed" : "declined", pandit_note: q.p_note });
  },
  complete_pooja_booking: (q: { p_id: string; p_proof_url: string | null; p_note: string | null }, { userId, db }) => {
    const b = db.pooja_bookings?.find((x) => x.id === q.p_id && x.astrologer_id === userId && x.status === "confirmed");
    if (!b) throw { status: 400, code: "P0001", message: "not confirmed", hint: "not_confirmed" };
    Object.assign(b, { status: "completed", pandit_note: q.p_note, proof_url: q.p_proof_url });
  },
  end_consultation: (q: { p_id: string }, { userId, db }) => {
    const c = db.consultations?.find((x) => x.id === q.p_id && (x.user_id === userId || x.astrologer_id === userId));
    if (!c) throw { status: 400, code: "P0002", message: "not found" };
    return Object.assign(c, c.status === "requested"
      ? { status: "cancelled", end_reason: "cancelled_by_user" }
      : { status: "ended", ended_at: iso(), end_reason: c.user_id === userId ? "user_ended" : "astrologer_ended" });
  },
  rate_consultation: (q: { p_id: string; p_rating: number; p_comment: string | null }, { userId, db }) => {
    const c = db.consultations?.find((x) => x.id === q.p_id && x.user_id === userId && x.status === "ended");
    if (!c || q.p_rating < 1 || q.p_rating > 5) throw { status: 400, code: "P0001", message: "bad rating" };
    (db.reviews ??= []).push({ consultation_id: c.id, rating: q.p_rating, comment: q.p_comment });
  },
  ai_quota: (_: Row, { userId, db }) => {
    const used = asked(db, userId);
    return { free_left: Math.max(0, 1 - used), price_paise: 500, daily_left: 5 - used };
  },
  rate_ai_answer: (q: { p_message_id: string; p_helpful: boolean }, { db }) => {
    const m = db.ai_messages?.find((x) => x.id === q.p_message_id);
    if (m) m.helpful = q.p_helpful;
  },
  mark_notifications_seen: (_: Row, { userId, db }) => {
    const rows = (db.notification_seen ??= []);
    const row = rows.find((r) => r.user_id === userId);
    if (row) row.seen_at = iso();
    else rows.push({ user_id: userId, seen_at: iso() });
  },
  follower_count: ({ p_astrologer }: { p_astrologer: string }, { db }) =>
    (db.follows ?? []).filter((f) => f.astrologer_id === p_astrologer).length + 7,
  search_places: ({ q }: { q: string }) =>
    PLACES.filter((p) => p.name.toLowerCase().startsWith(q.toLowerCase())),
  save_primary_birth_profile: (p: Row, { db, userId }) => {
    const rows = (db.birth_profiles ??= []);
    let row = rows.find((r) => r.user_id === userId && r.is_primary);
    if (!row) rows.push((row = { id: randomUUID(), user_id: userId, is_primary: true, created_at: new Date().toISOString() }));
    return Object.assign(row, {
      name: p.p_name, gender: p.p_gender, dob: p.p_dob,
      tob: p.p_tob ? `${p.p_tob}:00` : null,
      place_name: p.p_place_name, lat: p.p_lat, lng: p.p_lng, tz: p.p_tz,
    });
  },
};

const needUser = (userId: string | null) => {
  if (!userId) throw { status: 401, error: { code: "unauthorized", message: "Sign in" } };
};
const window = (date: string, start: string, end: string) => ({ start: `${date}T${start}`, end: `${date}T${end}` });

const refuse = (code: string, status = 400, message = code) => {
  throw { status, error: { code, message } };
};
/** An unpaid order and what the site needs to open Razorpay with it. */
function order(db: Record<string, Row[]>, table: string, idKey: string, amount: number, row: Row, gateway = "razorpay") {
  const id = crypto.randomUUID();
  (db[table] ??= []).push({ id, status: "created", order_id: `order_${id}`, created_at: new Date().toISOString(), ...row });
  return {
    gateway, order_id: `order_${id}`, key_id: gateway === "razorpay" ? "rzp_test_fake" : null, payment_session_id: null,
    environment: "sandbox", amount_paise: amount, currency: "INR", description: "Test order", [idKey]: id,
  };
}

type StoreOrderRequest = { items: { product_id: string; quantity: number }[]; address_id: string };
const storeOrder = (q: StoreOrderRequest, { userId, db }: Context) => {
    needUser(userId);
    if (!db.user_addresses?.some((a) => a.id === q.address_id && a.user_id === userId)) refuse("bad_address");
    const items = q.items.map((i) => {
      const p = db.store_products!.find((x) => x.id === i.product_id);
      if (!p) return refuse("unknown_product");
      if (p.stock !== null && (p.stock as number) < i.quantity) refuse("out_of_stock");
      return { name: p.name, image_url: null, unit_price_paise: p.price_paise as number, quantity: i.quantity };
    }) as { unit_price_paise: number; quantity: number }[];
    const subtotal = items.reduce((sum, i) => sum + i.unit_price_paise * i.quantity, 0);
    const total = subtotal + (subtotal >= 49900 ? 0 : 4900);
    return { total_paise: total, store_order_items: items, user_id: userId, tracking_url: null };
};

export const functions: Record<string, Handler> = {
  "create-store-order": (q: StoreOrderRequest, context) => {
    const row = storeOrder(q, context);
    return order(context.db, "store_orders", "store_order_id", row.total_paise, row);
  },
  "create-pooja-order": (q: Record<string, string>, { userId, db }) => {
    needUser(userId);
    if (q.notes === "payments off") refuse("payments_not_configured", 503);
    const p = db.pooja_packages!.find((x) => x.id === q.package_id);
    if (!p) return refuse("unknown_package");
    const address = db.user_addresses?.find((a) => a.id === q.address_id && a.user_id === userId);
    if (p.kind === "home" && !address) refuse("bad_address");
    return order(db, "pooja_bookings", "booking_id", (p.advance_paise ?? p.price_paise) as number, {
      user_id: userId, kind: p.kind, title: p.title, temple_name: p.temple_name, temple_city: p.temple_city,
      price_paise: p.price_paise, advance_paise: p.advance_paise ?? p.price_paise, scheduled_at: q.scheduled_at, address: address ?? null, devotee_name: q.devotee_name,
      phone: q.phone, astrologers: p.astrologers, pandit_note: null, proof_url: null,
    });
  },
  // 30 minutes needs a phone number; 10 minutes picks the gateway we can't open.
  "create-chat-order": (q: { astrologer_id: string; minutes: number; phone?: string }, { userId, db }) => {
    needUser(userId);
    if (q.minutes === 30 && !q.phone) refuse("phone_needed");
    const rate = db.astrologers!.find((a) => a.id === q.astrologer_id)!.chat_rate_paise as number;
    return order(db, "chat_passes", "pass_id", rate * q.minutes, {
      user_id: userId, astrologer_id: q.astrologer_id, minutes: q.minutes, paid_at: null,
    }, q.minutes === 10 ? "cashfree" : "razorpay");
  },
  // The app's own test charts, moved to a Cancer Lagna with the Moon in Leo.
  "compute-kundli": (q: { birth_profile_id: string }, { userId, db }) => {
    const p = db.birth_profiles?.find((x) => x.id === q.birth_profile_id && x.user_id === userId);
    if (!p) return refuse("not_found", 404);
    if (!p.tob) return fixture("kundli_time_unknown");
    const k = fixture("kundli_time_known");
    k.chart_json.is_sample = false;
    k.chart_json.ascendant.sign = 4;
    for (const planet of k.chart_json.planets) {
      if (planet.key === "Mo") planet.sign = 5;
      planet.house = ((planet.sign - 4 + 12) % 12) + 1;
    }
    return k;
  },
  "ai-astrologer": async (q: { birth_profile_id: string; question: string; conversation_id?: string; persona_id?: string }, { userId, db }) => {
    needUser(userId);
    await new Promise((r) => setTimeout(r, 400));
    if (q.question.includes("premium")) refuse("premium_required", 402, "Get Premium to ask more.");
    if (q.question.includes("busy")) refuse("question_in_progress", 409, "Your last question is still being answered.");
    const conversations = (db.ai_conversations ??= []);
    let c = conversations.find((x) => x.id === q.conversation_id);
    if (!c) {
      c = { id: randomUUID(), user_id: userId, birth_profile_id: q.birth_profile_id, persona_id: q.persona_id ?? null };
      conversations.push(c);
    }
    c.updated_at = iso();
    const answer = { summary: `About "${q.question}": the coming months are steady.`, points: ["Saturn supports patient work.", "Avoid haste in March."], based_on: "Moon in Leo, Venus Mahadasha" };
    const add = (o: Row, ms: number) => {
      const row = { id: randomUUID(), conversation_id: c.id, status: "answered", helpful: null, answer_json: null, created_at: iso(ms), ...o };
      (db.ai_messages ??= []).push(row);
      return row;
    };
    const question = add({ role: "user", content: q.question }, 0);
    const reply = add({ role: "assistant", content: answer.summary, answer_json: answer }, 1);
    return { conversation_id: c.id, question_id: question.id, answer: { id: reply.id, ...answer }, is_sample: false };
  },
  "life-report": (q: { topic: string; lang: string }, { userId }) => {
    needUser(userId);
    return {
      is_sample: false,
      report: {
        summary: `Your ${q.topic} chart is strong (${q.lang}).`,
        sections: [{ heading: "What helps you", body: "The Sun in the 2nd house gives a clear voice." }, { heading: "The next year", body: "Growth comes in steady steps." }],
        remedies: ["Offer water to the Sun at sunrise.", "Give to someone in need on Saturdays."],
      },
    };
  },
  "match-kundli": (q: { groom_id: string; bride_id: string }, { userId, db }) => {
    const find = (id: string) => db.birth_profiles?.find((x) => x.id === id && x.user_id === userId);
    const [groom, bride] = [find(q.groom_id), find(q.bride_id)];
    if (!groom || !bride) return refuse("not_found", 404);
    if (!groom.tob || !bride.tob) return refuse("birth_time_needed", 422);
    const m = fixture("match_result");
    m.person_a_json.name = groom.name;
    m.person_b_json.name = bride.name;
    m.result_json.is_sample = false;
    (db.kundli_matches ??= []).push({ user_id: userId, ...q });
    return m;
  },
  "live-token": (q: { live_id: string }, { userId, db }) => {
    needUser(userId);
    const live = db.live_sessions!.find((l) => l.id === q.live_id);
    if (!live) return refuse("not_found", 404);
    if (live.status !== "live") refuse("ended", 410);
    if (live.title === "Not set up") refuse("video_not_configured", 503);
    return { app_id: "fake", channel: q.live_id, token: "fake", uid: 2002, host_uid: 1001, role: live.astrologer_id === userId ? "host" : "audience" };
  },
  // Writes readings that aren't saved yet, as the server does.
  horoscope: (q: { sign: number; period: string; period_start: string; lang: string }, { userId }) => {
    needUser(userId);
    return { horoscope: { ...reading(q.sign, q.period, q.period_start, q.lang), text: `Written for you: ${q.period}, sign ${q.sign}.` } };
  },
  panchang: (q: { kind: string; date: string; from: string; event: string }, { userId }) => {
    needUser(userId);
    if (q.kind === "muhurat") {
      return {
        days: q.event === "business" ? [] : [
          { date: "2027-01-14", weekday: 4, tithi: 7, nakshatra: "Rohini", yoga: 3, abhijit: window("2027-01-14", "12:09", "12:51") },
          { date: "2027-02-02", weekday: 2, tithi: 26, nakshatra: "Mula", yoga: 5, abhijit: null },
        ],
      };
    }
    return {
      panchang: {
        date: q.date, weekday: new Date(`${q.date}T00:00:00Z`).getUTCDay(),
        sunrise: `${q.date}T07:12`, sunset: `${q.date}T17:33`,
        tithi: { number: 20, ends: `${q.date}T13:40` }, nakshatra: { name: "Magha", ends: "2099-01-01T01:05" },
        yoga: { number: 2, ends: null }, karana: { key: "vishti", ends: null }, sun_sign: 9, moon_sign: 5,
        rahu_kaal: window(q.date, "08:29", "09:47"), yamaganda: null, gulika: null,
        abhijit: window(q.date, "12:02", "12:44"),
      },
    };
  },
  "delete-account": () => ({ ok: true }),
};
