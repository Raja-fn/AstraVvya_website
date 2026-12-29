import { query } from "./backend";
import type { MsgKey } from "./errors";
import { supabase } from "./supabase/client";

export const GENDERS = ["male", "female", "other"] as const;
export type Gender = (typeof GENDERS)[number];

export interface BirthProfile {
  id: string;
  name: string;
  gender: Gender;
  /** "1995-03-21" */
  dob: string;
  /** Local time as HH:mm:ss, or null when unknown. */
  tob: string | null;
  placeName: string;
  lat: number;
  lng: number;
  tz: string;
  isPrimary: boolean;
}

export interface Place {
  /** "Pune, Maharashtra, India" */
  label: string;
  lat: number;
  lng: number;
  tz: string;
}

export interface BirthDetails {
  name: string;
  gender: Gender;
  dob: string;
  /** HH:mm, or null when unknown. */
  tob: string | null;
  place: Place;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
export const birthProfileFromRow = (r: any): BirthProfile => ({
  id: r.id,
  name: r.name,
  gender: r.gender,
  dob: r.dob,
  tob: r.tob,
  placeName: r.place_name,
  lat: Number(r.lat),
  lng: Number(r.lng),
  tz: r.tz,
  isPrimary: r.is_primary ?? false,
});

/** Skips a state with the same name as the town ("Delhi"). */
export const placeFromRow = (r: any): Place => ({
  label: [r.name, r.admin1 !== r.name && r.admin1, r.country]
    .filter(Boolean)
    .join(", "),
  lat: Number(r.lat),
  lng: Number(r.lng),
  tz: r.tz,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

/** The signed-in user's birth profiles, primary first. */
export async function fetchBirthProfiles(): Promise<BirthProfile[]> {
  const rows = await query(() =>
    supabase()
      .from("birth_profiles")
      .select()
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true }),
  );
  return (rows ?? []).map(birthProfileFromRow);
}

/** Saves the user's name and primary birth profile together. */
export async function savePrimaryProfile(d: BirthDetails): Promise<BirthProfile> {
  return birthProfileFromRow(
    await query(() =>
      supabase().rpc("save_primary_birth_profile", {
        p_name: d.name,
        p_gender: d.gender,
        p_dob: d.dob,
        p_tob: d.tob,
        p_place_name: d.place.label,
        p_lat: d.place.lat,
        p_lng: d.place.lng,
        p_tz: d.place.tz,
      }),
    ),
  );
}

const toRow = (d: BirthDetails) => ({
  name: d.name,
  gender: d.gender,
  dob: d.dob,
  tob: d.tob,
  tob_unknown: d.tob === null,
  place_name: d.place.label,
  lat: d.place.lat,
  lng: d.place.lng,
  tz: d.place.tz,
});

export async function addBirthProfile(d: BirthDetails): Promise<BirthProfile> {
  return birthProfileFromRow(
    await query(() =>
      supabase().from("birth_profiles").insert(toRow(d)).select().single(),
    ),
  );
}

/** Changes another person's details, never the primary profile. */
export async function updateBirthProfile(
  id: string,
  d: BirthDetails,
): Promise<BirthProfile> {
  return birthProfileFromRow(
    await query(() =>
      supabase()
        .from("birth_profiles")
        .update(toRow(d))
        .eq("id", id)
        .eq("is_primary", false)
        .select()
        .single(),
    ),
  );
}

export async function deleteBirthProfile(id: string): Promise<void> {
  await query(() =>
    supabase()
      .from("birth_profiles")
      .delete()
      .eq("id", id)
      .eq("is_primary", false),
  );
}

export async function searchPlaces(q: string): Promise<Place[]> {
  const rows = await query(() => supabase().rpc("search_places", { q }));
  return ((rows as unknown[]) ?? []).map(placeFromRow);
}

/** What has been typed so far. */
export interface BirthForm {
  name: string;
  gender: Gender | null;
  dob: string;
  tob: string;
  tobUnknown: boolean;
  place: Place | null;
}

export type BirthFormErrors = Partial<
  Record<"name" | "gender" | "dob" | "tob" | "place", MsgKey>
>;

export const emptyBirthForm: BirthForm = {
  name: "",
  gender: null,
  dob: "",
  tob: "",
  tobUnknown: false,
  place: null,
};

export const birthFormOf = (p: BirthProfile): BirthForm => ({
  name: p.name,
  gender: p.gender,
  dob: p.dob,
  tob: p.tob?.slice(0, 5) ?? "",
  tobUnknown: p.tob === null,
  place: { label: p.placeName, lat: p.lat, lng: p.lng, tz: p.tz },
});

export const EARLIEST_DOB = "1900-01-01";

/** Checks the form: either the details to save, or what is wrong. */
export function checkBirthForm(
  f: BirthForm,
  today: string,
): { details: BirthDetails; errors?: undefined } | { errors: BirthFormErrors } {
  const errors: BirthFormErrors = {};
  const name = f.name.trim();
  if (!name) errors.name = "msgEnterName";
  else if ([...name].length > 80) errors.name = "msgNameTooLong";
  if (!f.gender) errors.gender = "msgChooseOption";
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(f.dob) ||
    f.dob < EARLIEST_DOB ||
    f.dob > today
  ) {
    errors.dob = "msgChooseDob";
  }
  if (!f.tobUnknown && !/^\d{2}:\d{2}$/.test(f.tob)) errors.tob = "msgChooseTob";
  if (!f.place) errors.place = "msgChoosePlace";
  if (Object.keys(errors).length || !f.gender || !f.place) return { errors };
  return {
    details: {
      name,
      gender: f.gender,
      dob: f.dob,
      tob: f.tobUnknown ? null : f.tob,
      place: f.place,
    },
  };
}
