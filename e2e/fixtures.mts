import { randomUUID } from "node:crypto";

import type { Context, Row } from "./backend.mts";

/** Made-up data for the browser tests. */
export const seed = (): Record<string, Row[]> => ({
  profiles: [],
  app_config: [
    { key: "support", value: { email: "help@example.com", phone: "+91 98765 43210", hours: "10 AM to 7 PM" } },
    { key: "terms_text", value: "Test terms.\n\nSecond paragraph." },
  ],
});

type Handler = (input: never, context: Context) => unknown;

const PLACES = [
  { id: 1, name: "Pune", admin1: "Maharashtra", country: "India", lat: 18.52, lng: 73.85, tz: "Asia/Kolkata" },
  { id: 2, name: "Punalur", admin1: "Kerala", country: "India", lat: 9.01, lng: 76.92, tz: "Asia/Kolkata" },
];

export const rpcs: Record<string, Handler> = {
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

export const functions: Record<string, Handler> = {
  "compute-kundli": () => ({ chart_json: {}, dasha_json: null, transit: [] }),
  "delete-account": () => ({ ok: true }),
};
