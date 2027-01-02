import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";
import { bookingFromRow, type PoojaBooking } from "./orders";
import { packageFromRow, type PoojaCategory, type PoojaKind } from "./pooja";

/** A pandit's own package, as they typed it. */
export interface PackageForm {
  kind: PoojaKind;
  category: PoojaCategory;
  title: string;
  description: string;
  /** One per line. */
  includes: string;
  minutes: string;
  rupees: string;
  /** A listed mandir; null means the pandit types the temple. */
  templeSlug: string | null;
  templeName: string;
  templeCity: string;
  imageUrl: string | null;
  isActive: boolean;
}
export const NEW_PACKAGE: PackageForm = {
  kind: "home", category: "other", title: "", description: "", includes: "",
  minutes: "60", rupees: "", templeSlug: null, templeName: "", templeCity: "",
  imageUrl: null, isActive: true,
};
export interface MyPackage {
  id: string;
  status: "pending" | "approved" | "rejected";
  adminNote: string | null;
  pricePaise: number;
  form: PackageForm;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export function myPackageFromRow(r: any): MyPackage {
  const p = packageFromRow(r);
  return {
    id: p.id,
    status: r.status === "approved" || r.status === "rejected" ? r.status : "pending",
    adminNote: r.admin_note || null,
    pricePaise: p.pricePaise,
    form: {
      kind: p.kind,
      category: p.category,
      title: p.title,
      description: p.description,
      includes: p.includes.join("\n"),
      minutes: String(p.durationMinutes),
      rupees: String(Math.floor(p.pricePaise / 100)),
      templeSlug: p.templeSlug,
      templeName: r.temple_name ?? "",
      templeCity: r.temple_city ?? "",
      imageUrl: p.imageUrl,
      isActive: r.is_active !== false,
    },
  };
}

const whole = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text) : NaN);
const within = (n: number, min: number, max: number) => n >= min && n <= max;

/** The first problem with the form, or null when it can be saved. */
export function packageProblem(f: PackageForm) {
  if (f.title.trim().length < 3) return "packageNeedTitle";
  if (!within(whole(f.rupees), 51, 500_000)) return "packageNeedPrice";
  if (!within(whole(f.minutes), 15, 1440)) return "packageNeedDuration";
  if (
    f.kind === "temple" &&
    !f.templeSlug &&
    (f.templeName.trim().length < 2 || f.templeCity.trim().length < 2)
  ) {
    return "packageNeedTemple";
  }
  return null;
}

/** The columns a pandit may write. The server sends every change for review. */
export function packageRow(f: PackageForm) {
  const temple = f.kind === "temple";
  return {
    kind: f.kind,
    category: temple ? "temple" : f.category,
    title: f.title.trim(),
    description: f.description.trim(),
    includes: f.includes.split("\n").map((s) => s.trim()).filter(Boolean),
    duration_minutes: whole(f.minutes),
    price_paise: whole(f.rupees) * 100,
    temple_name: temple ? f.templeName.trim() : null,
    temple_city: temple ? f.templeCity.trim() : null,
    temple_slug: temple ? f.templeSlug : null,
    image_url: f.imageUrl,
    is_active: f.isActive,
  };
}

const COLUMNS =
  "id, astrologer_id, kind, category, title, description, includes, duration_minutes, price_paise, temple_name, temple_city, temple_slug, image_url, status, admin_note, is_active";

export async function fetchMyPackages(
  client: SupabaseClient,
  userId: string,
): Promise<MyPackage[]> {
  const rows = await query(() =>
    client
      .from("pooja_packages")
      .select(COLUMNS)
      .eq("astrologer_id", userId)
      .order("created_at", { ascending: false }),
  );
  return (rows ?? []).map(myPackageFromRow);
}

export const savePackage = (
  client: SupabaseClient,
  id: string | null,
  form: PackageForm,
) =>
  query(() => {
    const row = packageRow(form);
    const table = client.from("pooja_packages");
    return (id ? table.update(row).eq("id", id) : table.insert(row)).select("id").single();
  });

export const deletePackage = (client: SupabaseClient, id: string) =>
  query(() => client.from("pooja_packages").delete().eq("id", id));

// ------------------------------------------------------------- bookings

/** What the pandit needs to know about a booking, besides the booking. */
export interface PanditBooking extends PoojaBooking {
  devoteeName: string;
  phone: string;
  gotra: string | null;
  notes: string | null;
}

export async function fetchPanditBookings(
  client: SupabaseClient,
  userId: string,
): Promise<PanditBooking[]> {
  const rows = await query(() =>
    client
      .from("pooja_bookings")
      .select(
        "id, kind, title, temple_name, temple_city, price_paise, advance_paise, scheduled_at, address, devotee_name, gotra, phone, notes, status, pandit_note, proof_url",
      )
      .eq("astrologer_id", userId)
      // Unpaid attempts aren't bookings yet.
      .not("status", "in", "(created,failed)")
      .order("scheduled_at", { ascending: false })
      .limit(100),
  );
  return (rows ?? []).map((r) => ({
    ...bookingFromRow(r),
    devoteeName: r.devotee_name ?? "",
    phone: r.phone ?? "",
    gotra: r.gotra || null,
    notes: r.notes || null,
  }));
}

export const respondBooking = (
  client: SupabaseClient,
  id: string,
  accept: boolean,
  note: string | null = null,
) =>
  query(() =>
    client.rpc("respond_pooja_booking", { p_id: id, p_accept: accept, p_note: note }),
  );

export const completeBooking = (
  client: SupabaseClient,
  id: string,
  proofUrl: string | null,
  note: string,
) =>
  query(() =>
    client.rpc("complete_pooja_booking", {
      p_id: id,
      p_proof_url: proofUrl,
      p_note: note.trim() || null,
    }),
  );
