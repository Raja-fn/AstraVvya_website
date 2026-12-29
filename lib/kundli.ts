import { invoke } from "./backend";
import { supabase } from "./supabase/client";

/** Keys as in the app's translations ("planetName"). */
export const PLANETS = {
  Su: "sun", Mo: "moon", Ma: "mars", Me: "mercury", Ju: "jupiter",
  Ve: "venus", Sa: "saturn", Ra: "rahu", Ke: "ketu",
} as const;
export type Planet = (typeof PLANETS)[keyof typeof PLANETS];

export interface PlanetPosition {
  planet: Planet;
  /** 1 (Aries) to 12 (Pisces). */
  sign: number;
  /** Degrees within the sign. Null when it can't be known. */
  degree: number | null;
  nakshatra: string | null;
  pada: number | null;
  /** Null when the birth time is unknown. */
  house: number | null;
  retrograde: boolean;
  /** True when even the sign could differ (Moon with no birth time). */
  uncertain: boolean;
}

export interface Ascendant {
  sign: number;
  degree: number | null;
  nakshatra: string | null;
  pada: number | null;
}

export interface KundliChart {
  /** True when the chart is NOT calculated from the birth details. */
  isSample: boolean;
  timeKnown: boolean;
  ascendant: Ascendant | null;
  planets: PlanetPosition[];
  doshas: {
    type: "mangal" | "kaalSarp";
    status: "present" | "absent" | "unknown";
  }[];
}

export interface DashaPeriod {
  lord: Planet;
  /** "2026-01-31" */
  start: string;
  /** Exclusive: the next period starts on this day. */
  end: string;
  subPeriods: DashaPeriod[];
}

export interface Kundli {
  chart: KundliChart;
  /** Null when the birth time is unknown. */
  dasha: DashaPeriod[] | null;
  /** Where the planets are now. */
  transit: PlanetPosition[];
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the server's answer */
const position = (p: any): PlanetPosition => ({
  planet: PLANETS[p.key as keyof typeof PLANETS],
  sign: p.sign,
  degree: p.degree ?? null,
  nakshatra: p.nakshatra ?? null,
  pada: p.pada ?? null,
  house: p.house ?? null,
  retrograde: p.retrograde ?? false,
  uncertain: p.uncertain ?? false,
});

const period = (d: any): DashaPeriod => ({
  lord: PLANETS[d.lord as keyof typeof PLANETS],
  start: d.start,
  end: d.end,
  subPeriods: (d.sub_periods ?? []).map(period),
});

/** Throws when the answer isn't a chart, rather than show a wrong one. */
export function kundliFromJson(raw: any): Kundli {
  const c = raw.chart_json;
  if (typeof c.is_sample !== "boolean") throw new Error("Not a chart");
  const a = c.ascendant;
  return {
    chart: {
      isSample: c.is_sample,
      timeKnown: c.time_known,
      ascendant: a
        ? {
            sign: a.sign,
            degree: a.degree ?? null,
            nakshatra: a.nakshatra ?? null,
            pada: a.pada ?? null,
          }
        : null,
      planets: c.planets.map(position),
      doshas: (c.doshas ?? []).map((d: any) => ({
        type: d.key === "kaal_sarp" ? "kaalSarp" : "mangal",
        status: d.status,
      })),
    },
    dasha: raw.dasha_json ? raw.dasha_json.periods.map(period) : null,
    transit: (raw.transit ?? []).map(position),
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** The chart for a birth profile, from the server's calculation. */
export const fetchKundli = async (birthProfileId: string): Promise<Kundli> =>
  kundliFromJson(
    await invoke(supabase(), "compute-kundli", {
      birth_profile_id: birthProfileId,
    }),
  );

export const planetIn = (chart: KundliChart, planet: Planet) =>
  chart.planets.find((p) => p.planet === planet);

/** The Moon sign, or null when it isn't certain. */
export function moonSignOf(chart: KundliChart): number | null {
  const moon = planetIn(chart, "moon");
  return moon && !moon.uncertain ? moon.sign : null;
}

/** What Home and the horoscope need from a chart. */
export const kundliSummary = ({ chart }: Kundli) => ({
  /** Null without a birth time. */
  ascendant: chart.ascendant?.sign ?? null,
  moonSign: moonSignOf(chart),
  isSample: chart.isSample,
});

/** "12°05'". Rounds down, so it never shows 60 minutes or 30 degrees. */
export function formatDegree(degree: number): string {
  const minutes = Math.floor(degree * 60 + 1e-6);
  return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, "0")}'`;
}

export const LIFE_TOPICS = [
  { name: "career", icon: "work_outline" },
  { name: "love", icon: "favorite_outline" },
  { name: "marriage", icon: "diversity_1_outlined" },
  { name: "education", icon: "school_outlined" },
  { name: "health", icon: "spa_outlined" },
  { name: "wealth", icon: "savings_outlined" },
] as const;
export type LifeTopic = (typeof LIFE_TOPICS)[number]["name"];

export interface LifeReport {
  summary: string;
  sections: { heading: string; body: string }[];
  remedies: string[];
  isSample: boolean;
}

/** A reading about one part of life, written by AI from the chart. */
export async function fetchLifeReport(
  birthProfileId: string,
  topic: LifeTopic,
  lang: string,
): Promise<LifeReport> {
  const r = await invoke<{
    is_sample?: boolean;
    report: Partial<Omit<LifeReport, "isSample">>;
  }>(
    supabase(),
    "life-report",
    { birth_profile_id: birthProfileId, topic, lang },
    // The first time, the AI writes it.
    60_000,
  );
  return {
    summary: r.report.summary ?? "",
    sections: (r.report.sections ?? []).map((s) => ({
      heading: s.heading ?? "",
      body: s.body ?? "",
    })),
    remedies: r.report.remedies ?? [],
    isSample: r.is_sample ?? false,
  };
}
