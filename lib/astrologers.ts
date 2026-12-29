import type { SupabaseClient } from "@supabase/supabase-js";

import type { IconName } from "@/components/ui/icon";

import { query } from "./backend";

export type AstrologerStatus = "online" | "busy" | "offline";

export interface Astrologer {
  id: string;
  name: string;
  bio: string;
  photoUrl: string | null;
  skills: string[];
  languages: string[];
  experienceYears: number;
  chatRatePaise: number;
  ratingAvg: number;
  ratingCount: number;
  ordersCount: number;
  status: AstrologerStatus;
  busyUntil: string | null;
  isVerified: boolean;
}

const COLUMNS =
  "id, display_name, bio, photo_url, skills, languages, experience_years, chat_rate_paise, rating_avg, rating_count, orders_count, status, busy_until, is_verified";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
export const astrologerFromRow = (r: any): Astrologer => ({
  id: r.id,
  name: r.display_name,
  bio: r.bio ?? "",
  photoUrl: r.photo_url ?? null,
  skills: r.skills ?? [],
  languages: r.languages ?? [],
  experienceYears: r.experience_years ?? 0,
  chatRatePaise: r.chat_rate_paise,
  ratingAvg: Number(r.rating_avg ?? 0),
  ratingCount: r.rating_count ?? 0,
  ordersCount: r.orders_count ?? 0,
  status: r.status ?? "offline",
  busyUntil: r.busy_until ?? null,
  isVerified: r.is_verified === true,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

const RANK = { online: 0, busy: 1, offline: 2 };

/** Online first, then busy, then offline; best rated first within each. */
export const sortForList = (all: Astrologer[]): Astrologer[] =>
  [...all].sort(
    (a, b) =>
      RANK[a.status] - RANK[b.status] ||
      b.ratingAvg - a.ratingAvg ||
      (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );

/** Verified astrologers, in list order. */
export async function fetchAstrologers(
  client: SupabaseClient,
): Promise<Astrologer[]> {
  const rows = await query(() =>
    client.from("astrologers").select(COLUMNS).eq("is_verified", true),
  );
  return sortForList((rows ?? []).map(astrologerFromRow));
}

/** Minutes until a busy astrologer is likely to be free, at least 1. */
export function waitMinutes(a: Astrologer, now: number | null): number {
  if (!a.busyUntil || now === null) return 5;
  return Math.max(1, Math.ceil((Date.parse(a.busyUntil) - now) / 60_000));
}

/** Specialties people filter by, as stored. */
export const SPECIALTIES = [
  "All", "Love", "Career", "Marriage", "Tarot", "Health", "Finance",
];

export function filterAstrologers(
  all: Astrologer[],
  f: { query: string; specialty: number; onlineOnly: boolean },
): Astrologer[] {
  const q = f.query.trim().toLowerCase();
  const skill = SPECIALTIES[f.specialty]?.toLowerCase();
  return all.filter(
    (a) =>
      (!q ||
        a.name.toLowerCase().includes(q) ||
        a.skills.some((s) => s.toLowerCase().includes(q))) &&
      (f.specialty === 0 || a.skills.some((s) => s.toLowerCase() === skill)) &&
      (!f.onlineOnly || a.status === "online"),
  );
}

// ---------------------------------------------------------------- services

export const SERVICE_ICONS = {
  voice_note: "mic_none_rounded",
  audio_call: "call_outlined",
  video_call: "videocam_outlined",
  kundli_matching: "favorite_border_rounded",
  written_report: "description_outlined",
  puja: "local_fire_department_outlined",
} as const satisfies Record<string, IconName>;
export type ServiceKind = keyof typeof SERVICE_ICONS;

export interface PanditService {
  kind: ServiceKind;
  title: string;
  description: string;
  durationMinutes: number | null;
  /** Only once an admin has set one. */
  pricePaise: number | null;
}

/** The services a listed pandit offers, in their order. */
export async function fetchServices(
  client: SupabaseClient,
  astrologerId: string,
): Promise<PanditService[]> {
  const rows = await query(() =>
    client
      .from("astrologer_services")
      .select("kind, title, description, duration_minutes, price_paise")
      .eq("astrologer_id", astrologerId)
      .eq("is_active", true)
      .order("sort"),
  );
  return (rows ?? [])
    .filter((r) => r.kind in SERVICE_ICONS)
    .map((r) => ({
      kind: r.kind as ServiceKind,
      title: r.title ?? "",
      description: r.description ?? "",
      durationMinutes: r.duration_minutes ?? null,
      pricePaise: r.price_paise ?? null,
    }));
}
