import type { SupabaseClient } from "@supabase/supabase-js";

import { invoke, query } from "./backend";
import { addDays, formatDob, formatDayMonth } from "./dates";

export const SIGNS = [
  "aries", "taurus", "gemini", "cancer", "leo", "virgo",
  "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
] as const;

/** Message key for a sign's name, 1 (Aries) to 12 (Pisces). */
export const signKey = (sign: number) => {
  const s = SIGNS[sign - 1] ?? "aries";
  return `sign${(s[0]!.toUpperCase() + s.slice(1)) as Capitalize<typeof s>}` as const;
};

export type HoroscopePeriod = "daily" | "weekly" | "yearly";
export const HOROSCOPE_TABS = [
  { name: "today", period: "daily" },
  { name: "tomorrow", period: "daily" },
  { name: "weekly", period: "weekly" },
  { name: "yearly", period: "yearly" },
] as const;
export type HoroscopeTab = (typeof HOROSCOPE_TABS)[number]["name"];

/** The date a tab's reading starts on. Weeks start on Monday. */
export function tabStart(tab: HoroscopeTab, today: string): string {
  switch (tab) {
    case "today":
      return today;
    case "tomorrow":
      return addDays(today, 1);
    case "weekly": {
      const day = new Date(`${today}T00:00:00Z`).getUTCDay();
      return addDays(today, -((day + 6) % 7));
    }
    case "yearly":
      return `${today.slice(0, 4)}-01-01`;
  }
}

/** "2 Dec 2026", "30 Nov – 6 Dec 2026" or "2026". */
export function formatPeriod(
  period: HoroscopePeriod,
  start: string,
  lang: string,
): string {
  if (period === "yearly") return start.slice(0, 4);
  if (period === "daily") return formatDob(start, lang);
  const end = addDays(start, 6);
  const first =
    start.slice(0, 4) === end.slice(0, 4)
      ? formatDayMonth(`${start}T00:00:00Z`, lang, "UTC")
      : formatDob(start, lang);
  return `${first} – ${formatDob(end, lang)}`;
}

export interface HoroscopeQuery {
  sign: number;
  period: HoroscopePeriod;
  start: string;
  lang: string;
}

export interface Horoscope {
  sign: number;
  period: HoroscopePeriod;
  start: string;
  text: string;
  isSample: boolean;
  scores: {
    love: number;
    career: number;
    health: number;
    money: number;
    luckyNumber: number;
    luckyColour: string;
    goodTime: string;
  };
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export function horoscopeFromRow(r: any): Horoscope {
  // A response without this must fail instead of looking real.
  if (typeof r.is_sample !== "boolean") throw new Error("is_sample is missing");
  const s = r.scores_json;
  return {
    sign: r.sign,
    period: r.period,
    start: r.period_start,
    text: r.text,
    isSample: r.is_sample,
    scores: {
      love: s.love,
      career: s.career,
      health: s.health,
      money: s.money,
      luckyNumber: s.lucky_number,
      luckyColour: s.lucky_colour,
      goodTime: s.good_time,
    },
  };
}

/** The saved reading for exactly this sign and date, or null. */
export async function readHoroscope(
  client: SupabaseClient,
  q: HoroscopeQuery,
): Promise<Horoscope | null> {
  const row = await query(() =>
    client
      .from("horoscopes")
      .select("sign, period, period_start, text, scores_json, is_sample")
      .eq("sign", q.sign)
      .eq("period", q.period)
      .eq("period_start", q.start)
      .eq("lang", q.lang)
      .maybeSingle(),
  );
  return row ? horoscopeFromRow(row) : null;
}

/**
 * For signed-in users: the server returns the saved reading, or has one
 * written the first time anyone asks for it.
 */
export async function askHoroscope(
  client: SupabaseClient,
  q: HoroscopeQuery,
): Promise<Horoscope | null> {
  const { horoscope } = await invoke<{ horoscope: unknown }>(
    client,
    "horoscope",
    { sign: q.sign, period: q.period, period_start: q.start, lang: q.lang },
    60_000,
  );
  return horoscope ? horoscopeFromRow(horoscope) : null;
}
