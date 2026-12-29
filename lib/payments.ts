import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";
import { normalizePhone } from "./phone";

/** What a create-*-order function returns to open the gateway's checkout. */
export interface PaymentCheckout {
  gateway: "razorpay" | "cashfree";
  /** Razorpay's order_... */
  orderId: string;
  /** Razorpay's public key id, always from the server. */
  keyId: string | null;
  amountPaise: number;
  description: string;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a function's reply */
export const checkoutFromJson = (j: any): PaymentCheckout => ({
  gateway: j.gateway === "razorpay" ? "razorpay" : "cashfree",
  orderId: j.order_id,
  keyId: j.key_id || null,
  amountPaise: j.amount_paise,
  description: j.description ?? "",
});

/** A 10-digit Indian mobile number, or null. */
export function indianMobile(text: string): string | null {
  const phone = normalizePhone(text);
  return phone?.startsWith("+91") ? phone.slice(3) : null;
}

export type PaidTable = "store_orders" | "pooja_bookings" | "chat_passes";

/**
 * Whether the server has marked the row paid. "failed" isn't final: when a
 * second try in the same checkout works, the server still turns it to paid.
 */
export const isPaidStatus = (status: unknown): boolean =>
  typeof status === "string" &&
  !["created", "failed", "cancelled"].includes(status);

export async function isRowPaid(
  client: SupabaseClient,
  table: PaidTable,
  id: string,
): Promise<boolean> {
  const row = await query(() =>
    client.from(table).select("status").eq("id", id).maybeSingle(),
  );
  return isPaidStatus((row as { status?: string } | null)?.status);
}

/**
 * Asks until [check] says yes. False once [limit] has passed; a check that
 * fails (say, no signal for a moment) is just tried again.
 */
export async function waitUntil(
  check: () => Promise<boolean>,
  { every = 2_000, limit = 60_000 } = {},
): Promise<boolean> {
  const until = Date.now() + limit;
  for (;;) {
    if (await check().catch(() => false)) return true;
    if (Date.now() >= until) return false;
    await new Promise((resolve) => setTimeout(resolve, every));
  }
}
