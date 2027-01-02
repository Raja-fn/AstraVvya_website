import type { SupabaseClient } from "@supabase/supabase-js";

import type { IconName } from "@/components/ui/icon";

import { query } from "./backend";
import { mandirPhoto } from "./mandir-photos";

export const POOJA_KINDS = ["home", "online", "temple"] as const;
export type PoojaKind = (typeof POOJA_KINDS)[number];

export const POOJA_CATEGORIES = [
  "festival", "wedding", "havan", "griha", "temple", "astrology", "other",
] as const;
export type PoojaCategory = (typeof POOJA_CATEGORIES)[number];

export const KIND_ICONS: Record<PoojaKind, IconName> = {
  home: "home_outlined",
  online: "videocam_outlined",
  temple: "temple_hindu_outlined",
};
export const KIND_LABELS = {
  home: "poojaKindHome",
  online: "poojaKindOnline",
  temple: "poojaKindTemple",
} as const;
export const CATEGORY_ICONS: Record<PoojaCategory, IconName> = {
  festival: "celebration_outlined",
  wedding: "diversity_1_outlined",
  havan: "local_fire_department_outlined",
  griha: "cottage_outlined",
  temple: "temple_hindu_outlined",
  astrology: "auto_awesome_outlined",
  other: "spa_outlined",
};

export const categoryOf = (name: unknown): PoojaCategory | null =>
  POOJA_CATEGORIES.find((c) => c === name) ?? null;

/** A famous mandir. Pooja packages can be performed there. */
export interface Temple {
  slug: string;
  name: string;
  deity: string;
  about: string;
  imageUrl: string | null;
  city: string;
  /** "Ujjain, Madhya Pradesh" */
  place: string;
}

/** A pooja at a fixed price. */
export interface PoojaPackage {
  id: string;
  /** Null when run by AstraVvya's own Temple Seva team. */
  astrologerId: string | null;
  kind: PoojaKind;
  category: PoojaCategory;
  title: string;
  description: string;
  includes: string[];
  durationMinutes: number;
  pricePaise: number;
  /** Paid online when booking; the rest goes to the pandit after the pooja. */
  advancePaise: number;
  /** "Kashi Vishwanath, Varanasi" for a temple pooja. */
  place: string | null;
  templeSlug: string | null;
  imageUrl: string | null;
  panditName: string | null;
  panditPhotoUrl: string | null;
}

const COLUMNS =
  "id, astrologer_id, kind, category, title, description, includes, duration_minutes, price_paise, advance_paise, temple_name, temple_city, temple_slug, image_url, astrologers(display_name, photo_url)";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
export const templeFromRow = (r: any): Temple => ({
  slug: r.slug,
  name: r.name,
  deity: r.deity ?? "",
  about: r.about ?? "",
  imageUrl: r.image_url || mandirPhoto(r.slug),
  city: r.city ?? "",
  place: [r.city, r.state].filter(Boolean).join(", "),
});

export function packageFromRow(r: any): PoojaPackage {
  const kind = POOJA_KINDS.find((k) => k === r.kind) ?? "online";
  return {
    id: r.id,
    astrologerId: r.astrologer_id ?? null,
    kind,
    category: categoryOf(r.category) ?? "other",
    title: r.title,
    description: r.description ?? "",
    includes: r.includes ?? [],
    durationMinutes: r.duration_minutes ?? 60,
    pricePaise: r.price_paise,
    advancePaise: r.advance_paise ?? r.price_paise,
    place:
      kind === "temple" && r.temple_name
        ? [r.temple_name, r.temple_city].filter(Boolean).join(", ")
        : null,
    templeSlug: r.temple_slug ?? null,
    imageUrl: r.image_url || mandirPhoto(r.temple_slug),
    panditName: r.astrologers?.display_name ?? null,
    panditPhotoUrl: r.astrologers?.photo_url ?? null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Approved packages from listed pandits and AstraVvya's Temple Seva. */
export async function fetchPackages(
  client: SupabaseClient,
): Promise<PoojaPackage[]> {
  const rows = await query(() =>
    client
      .from("pooja_packages")
      .select(COLUMNS)
      .eq("status", "approved")
      .eq("is_active", true)
      .order("sort")
      .order("created_at", { ascending: false })
      .limit(200),
  );
  return (rows ?? []).map(packageFromRow);
}

export async function fetchPackage(
  client: SupabaseClient,
  id: string,
): Promise<PoojaPackage | null> {
  const row = await query(() =>
    client.from("pooja_packages").select(COLUMNS).eq("id", id).maybeSingle(),
  );
  return row ? packageFromRow(row) : null;
}

/** The listed mandirs, in display order. */
export async function fetchTemples(client: SupabaseClient): Promise<Temple[]> {
  const rows = await query(() =>
    client
      .from("temples")
      .select("slug, name, city, state, deity, about, image_url")
      .eq("is_active", true)
      .order("sort")
      .order("name"),
  );
  return (rows ?? []).map(templeFromRow);
}

/** The packages performed at a mandir, cheapest first. */
export const packagesAt = (slug: string, all: PoojaPackage[]): PoojaPackage[] =>
  all
    .filter((p) => p.templeSlug === slug)
    .sort((a, b) => a.pricePaise - b.pricePaise);

/** Temple poojas that aren't at a listed mandir keep their own row. */
export function otherTemplePoojas(
  all: PoojaPackage[],
  temples: Temple[],
): PoojaPackage[] {
  const listed = new Set(temples.map((t) => t.slug));
  return all.filter(
    (p) =>
      (p.category === "temple" || p.kind === "temple") &&
      !(p.templeSlug && listed.has(p.templeSlug)),
  );
}

export const filterPackages = (
  all: PoojaPackage[],
  category: PoojaCategory | null,
  kind: PoojaKind | null,
): PoojaPackage[] =>
  all.filter(
    (p) =>
      (!category ||
        p.category === category ||
        (category === "temple" && p.kind === "temple")) &&
      (!kind || p.kind === kind),
  );
