import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";
import { POOJA_KINDS, type PoojaKind } from "./pooja";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */

export interface StoreOrder {
  id: string;
  status: string;
  totalPaise: number;
  /** To be paid in cash on delivery. */
  cod: boolean;
  createdAt: string;
  trackingUrl: string | null;
  items: { name: string; imageUrl: string | null; quantity: number }[];
}

/** Links typed in by other people: only ever to a web page. */
export const webLink = (url: unknown): string | null =>
  typeof url === "string" && /^https?:\/\//i.test(url) ? url : null;

export const orderFromRow = (r: any): StoreOrder => ({
  id: r.id,
  status: r.status,
  totalPaise: r.total_paise,
  cod: r.payment_gateway === "cod",
  createdAt: r.created_at,
  trackingUrl: webLink(r.tracking_url),
  items: (r.store_order_items ?? []).map((i: any) => ({
    name: i.name,
    imageUrl: i.image_url ?? null,
    quantity: i.quantity,
  })),
});

export async function fetchOrders(client: SupabaseClient): Promise<StoreOrder[]> {
  const rows = await query(() =>
    client
      .from("store_orders")
      .select(
        "id, status, total_paise, payment_gateway, created_at, tracking_url, store_order_items(name, image_url, unit_price_paise, quantity)",
      )
      // Unpaid attempts aren't orders yet.
      .neq("status", "created")
      .order("created_at", { ascending: false })
      .limit(50),
  );
  return (rows ?? []).map(orderFromRow);
}

export interface PoojaBooking {
  id: string;
  kind: PoojaKind;
  title: string;
  pricePaise: number;
  /** What was paid online; less than the price when the rest is paid in person. */
  advancePaise: number;
  scheduledAt: string;
  status: string;
  place: string | null;
  /** On one line, for a pooja at home. */
  address: string | null;
  panditName: string | null;
  panditNote: string | null;
  proofUrl: string | null;
}

export function bookingFromRow(r: any): PoojaBooking {
  const a = r.address;
  return {
    id: r.id,
    kind: POOJA_KINDS.find((k) => k === r.kind) ?? "online",
    title: r.title,
    pricePaise: r.price_paise,
    advancePaise: r.advance_paise ?? r.price_paise,
    scheduledAt: r.scheduled_at,
    status: r.status,
    place: r.temple_name
      ? [r.temple_name, r.temple_city].filter(Boolean).join(", ")
      : null,
    address: a
      ? [a.line1, a.line2, a.city, a.state, a.pincode]
          .filter((s) => typeof s === "string" && s.trim())
          .join(", ")
      : null,
    panditName: r.astrologers?.display_name ?? null,
    panditNote: r.pandit_note ?? null,
    proofUrl: webLink(r.proof_url),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function fetchBookings(
  client: SupabaseClient,
  userId: string,
): Promise<PoojaBooking[]> {
  const rows = await query(() =>
    client
      .from("pooja_bookings")
      .select(
        "id, kind, title, temple_name, temple_city, price_paise, advance_paise, scheduled_at, address, devotee_name, gotra, phone, notes, status, pandit_note, proof_url, astrologers(display_name)",
      )
      .eq("user_id", userId)
      // Unpaid attempts aren't bookings yet.
      .not("status", "in", "(created,failed)")
      .order("created_at", { ascending: false })
      .limit(50),
  );
  return (rows ?? []).map(bookingFromRow);
}

/** How far ahead a booking must and may be; the database checks the same. */
const LEAD_MS = 3 * 3_600_000;
const MAX_MS = 180 * 86_400_000;

/** A date and time typed in India time, as UTC. Null when either is missing. */
export function indiaTime(date: string, time: string): Date | null {
  const d = new Date(`${date}T${time}:00+05:30`);
  return date && time && !Number.isNaN(d.getTime()) ? d : null;
}

export interface BookingForm {
  date: string;
  time: string;
  name: string;
  phone: string;
}
export type BookingProblem =
  | "poojaNeedTime"
  | "poojaNeedName"
  | "poojaNeedPhone"
  | "poojaNeedAddress";

/** The first problem with the form, or null when it can be sent. */
export function bookingProblem(
  f: BookingForm,
  needsAddress: boolean,
  now = Date.now(),
): BookingProblem | null {
  const when = indiaTime(f.date, f.time)?.getTime();
  if (when === undefined || when < now + LEAD_MS || when > now + MAX_MS) {
    return "poojaNeedTime";
  }
  if (f.name.trim().length < 2) return "poojaNeedName";
  if (!/^\+?[0-9]{10,15}$/.test(f.phone)) return "poojaNeedPhone";
  return needsAddress ? "poojaNeedAddress" : null;
}
