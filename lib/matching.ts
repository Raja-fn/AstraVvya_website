import { invoke } from "./backend";
import type { BirthProfile } from "./birth-profiles";
import type { MsgKey } from "./errors";
import { supabase } from "./supabase/client";
import { createValue } from "./value";

export const ROLES = ["groom", "bride"] as const;
export type Role = (typeof ROLES)[number];
export type MatchForm = Partial<Record<Role, BirthProfile>>;

/** Who has been picked for each role. */
export const matchForm = createValue<MatchForm>({});

/** Why [person] can't be picked for [role], or null if they can. */
export function problemWith(form: MatchForm, role: Role, person: BirthProfile): MsgKey | null {
  if (person.tob === null) return "msgMatchTimeNeeded";
  const other = form[role === "groom" ? "bride" : "groom"];
  return other?.id === person.id ? "msgAlreadyPicked" : null;
}

/** The app's names, in English, for the report. */
export const KOOTA_LABELS = {
  varna: ["Varna", "Values"],
  vashya: ["Vashya", "Influence"],
  tara: ["Tara", "Wellbeing"],
  yoni: ["Yoni", "Intimacy"],
  grahaMaitri: ["Graha Maitri", "Friendship"],
  gana: ["Gana", "Temperament"],
  bhakoot: ["Bhakoot", "Love and family"],
  nadi: ["Nadi", "Health"],
} as const;
export type Koota = keyof typeof KOOTA_LABELS;

export const VERDICT_LABELS = {
  good: { label: "Good", summary: "A strong score by the traditional 36-point method." },
  average: { label: "Average", summary: "Meets the usual minimum of 18 points." },
  notRecommended: {
    label: "Not recommended",
    summary: "Below the usual minimum of 18 points.",
  },
} as const;
export type Verdict = keyof typeof VERDICT_LABELS;

export interface MatchPerson {
  name: string;
  moonSign: number;
  nakshatra: string;
}
export interface MatchResult {
  groom: MatchPerson;
  bride: MatchPerson;
  score: {
    /** True when either chart is NOT calculated from the birth details. */
    isSample: boolean;
    total: number;
    max: number;
    verdict: Verdict;
    kootas: { koota: Koota; points: number; max: number }[];
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any -- the server's answer */
const person = (p: any): MatchPerson => ({
  name: p.name,
  moonSign: p.moon_sign,
  nakshatra: p.nakshatra,
});
export function matchFromJson(raw: any): MatchResult {
  const r = raw.result_json;
  if (typeof r.is_sample !== "boolean") throw new Error("Not a match");
  return {
    groom: person(raw.person_a_json),
    bride: person(raw.person_b_json),
    score: {
      isSample: r.is_sample,
      total: r.total,
      max: r.max,
      verdict: r.verdict === "not_recommended" ? "notRecommended" : r.verdict,
      kootas: r.kootas.map((k: any) => ({
        koota: k.key === "graha_maitri" ? "grahaMaitri" : k.key,
        points: k.points,
        max: k.max,
      })),
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** Works out the match and saves it to the user's account. */
export const fetchMatch = async (groomId: string, brideId: string) =>
  matchFromJson(
    await invoke(supabase(), "match-kundli", { groom_id: groomId, bride_id: brideId }),
  );

/** "26.5", or "18" for whole numbers. */
export const formatPoints = (points: number): string =>
  Number.isInteger(points) ? String(points) : points.toFixed(1);
