import type { SupabaseClient } from "@supabase/supabase-js";

import { invoke } from "./backend";
import { formatTob } from "./dates";

/** A place to work the Panchang out for. */
export interface PanchangPlace {
  name: string;
  lat: number;
  lng: number;
  tz: string;
}
export const DELHI: PanchangPlace = {
  name: "New Delhi",
  lat: 28.6139,
  lng: 77.209,
  tz: "Asia/Kolkata",
};

/** Times are local to the place, "YYYY-MM-DDTHH:MM". */
export interface TimeWindow {
  start: string;
  end: string;
}

export interface DayPanchang {
  date: string;
  /** 0 = Sunday to 6 = Saturday. */
  weekday: number;
  sunrise: string | null;
  sunset: string | null;
  /** 1 to 30; 16 to 30 are Krishna paksha. */
  tithi: { number: number; ends: string | null };
  nakshatra: { name: string; ends: string | null };
  /** 1 to 27. */
  yoga: { number: number; ends: string | null };
  karana: { key: string; ends: string | null };
  sun_sign: number;
  moon_sign: number;
  rahu_kaal: TimeWindow | null;
  yamaganda: TimeWindow | null;
  gulika: TimeWindow | null;
  abhijit: TimeWindow | null;
}

export const MUHURAT_EVENTS = [
  { name: "marriage", wire: "marriage" },
  { name: "grihaPravesh", wire: "griha_pravesh" },
  { name: "vehicle", wire: "vehicle" },
  { name: "property", wire: "property" },
  { name: "business", wire: "business" },
] as const;

export interface MuhuratDay {
  date: string;
  weekday: number;
  tithi: number;
  nakshatra: string;
  yoga: number;
  abhijit: TimeWindow | null;
}

const at = (p: PanchangPlace) => ({ lat: p.lat, lng: p.lng, tz: p.tz });

export const fetchPanchang = async (
  client: SupabaseClient,
  date: string,
  place: PanchangPlace,
): Promise<DayPanchang> =>
  (
    await invoke<{ panchang: DayPanchang }>(client, "panchang", {
      kind: "day",
      date,
      ...at(place),
    })
  ).panchang;

export const fetchMuhurat = async (
  client: SupabaseClient,
  event: string,
  from: string,
  place: PanchangPlace,
): Promise<MuhuratDay[]> =>
  (
    await invoke<{ days: MuhuratDay[] }>(client, "panchang", {
      kind: "muhurat",
      event,
      from,
      days: 90,
      ...at(place),
    })
  ).days;

const TITHIS = [
  "pratipada", "dwitiya", "tritiya", "chaturthi", "panchami", "shashthi",
  "saptami", "ashtami", "navami", "dashami", "ekadashi", "dwadashi",
  "trayodashi", "chaturdashi", "purnima",
];
/** Key for a tithi's name, 1 to 30. */
export const tithiKey = (tithi: number): string =>
  tithi === 30 ? "amavasya" : TITHIS[(tithi - 1) % 15]!;
export const isShuklaPaksha = (tithi: number): boolean => tithi <= 15;

export const YOGAS = [
  "vishkambha", "priti", "ayushman", "saubhagya", "shobhana", "atiganda",
  "sukarma", "dhriti", "shula", "ganda", "vriddhi", "dhruva", "vyaghata",
  "harshana", "vajra", "siddhi", "vyatipata", "variyana", "parigha", "shiva",
  "siddha", "sadhya", "shubha", "shukla", "brahma", "indra", "vaidhriti",
];

/** "6:42 AM", through [nextDay] when it falls after [date]. */
export function panchangTime(
  local: string | null,
  date: string,
  nextDay: (time: string) => string,
): string {
  if (!local || local.length < 16) return "–";
  const time = formatTob(local.slice(11, 16), "en");
  return local.slice(0, 10) === date ? time : nextDay(time);
}
