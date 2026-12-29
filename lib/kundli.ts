import { invoke } from "./backend";
import { supabase } from "./supabase/client";

/** The raw chart for a birth profile, from the server's calculation. */
export const fetchKundliRaw = (birthProfileId: string) =>
  invoke<unknown>(supabase(), "compute-kundli", {
    birth_profile_id: birthProfileId,
  });

/** What Home and the horoscope need from a chart. */
export interface KundliSummary {
  /** 1 (Aries) to 12, or null without a birth time. */
  ascendant: number | null;
  moonSign: number | null;
  isSample: boolean;
}

export function kundliSummary(raw: unknown): KundliSummary {
  const chart = (raw as { chart_json?: Record<string, unknown> })?.chart_json;
  const planets = (chart?.planets ?? []) as {
    key: string;
    sign: number;
    uncertain?: boolean;
  }[];
  const moon = planets.find((p) => p.key === "Mo");
  return {
    ascendant: (chart?.ascendant as { sign?: number } | null)?.sign ?? null,
    moonSign: moon && !moon.uncertain ? moon.sign : null,
    isSample: chart?.is_sample !== false,
  };
}
