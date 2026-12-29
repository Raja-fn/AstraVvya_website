import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";

export interface AddressForm {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
}
export interface Address extends AddressForm {
  id: string;
}

const COLUMNS = "id, name, phone, line1, line2, city, state, pincode";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
const fromRow = (r: any): Address => ({ ...r, line2: r.line2 ?? "" });

/** 10-digit Indian numbers get +91; numbers with + are kept as typed. */
export function addressPhone(raw: string): string {
  const digits = raw.replace(/[^0-9+]/g, "");
  if (digits.startsWith("+")) return digits;
  const d = digits.replace(/^0/, "");
  return d.length === 10 ? `+91${d}` : d;
}

export type AddressErrors = Partial<
  Record<keyof AddressForm, "addressRequired" | "addressBadPhone" | "addressBadPincode">
>;

export function checkAddress(a: AddressForm): AddressErrors {
  const errors: AddressErrors = {};
  for (const key of ["name", "line1", "city", "state"] as const) {
    if (!a[key].trim()) errors[key] = "addressRequired";
  }
  if (!/^\+?[0-9]{10,15}$/.test(addressPhone(a.phone))) {
    errors.phone = "addressBadPhone";
  }
  if (!/^[1-9][0-9]{5}$/.test(a.pincode)) errors.pincode = "addressBadPincode";
  return errors;
}

/** "12 MG Road, Indiranagar, Bengaluru, Karnataka 560038" */
export const addressLine = (a: AddressForm): string =>
  [a.line1, a.line2.trim(), a.city, `${a.state} ${a.pincode}`]
    .filter(Boolean)
    .join(", ");

export async function fetchAddresses(client: SupabaseClient): Promise<Address[]> {
  const rows = await query(() =>
    client
      .from("user_addresses")
      .select(COLUMNS)
      .order("created_at", { ascending: false }),
  );
  return (rows ?? []).map(fromRow);
}

export async function addAddress(
  client: SupabaseClient,
  a: AddressForm,
): Promise<Address> {
  const line2 = a.line2.trim();
  const row = await query(() =>
    client
      .from("user_addresses")
      .insert({
        name: a.name.trim(),
        phone: addressPhone(a.phone),
        line1: a.line1.trim(),
        ...(line2 ? { line2 } : {}),
        city: a.city.trim(),
        state: a.state.trim(),
        pincode: a.pincode,
      })
      .select(COLUMNS)
      .single(),
  );
  return fromRow(row);
}
