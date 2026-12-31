import type { SupabaseClient } from "@supabase/supabase-js";

import {
  astrologerFromRow,
  SERVICE_ICONS,
  type Astrologer,
  type PanditService,
  type ServiceKind,
} from "./astrologers";
import { query } from "./backend";
import { consultationFromRow, type Consultation } from "./consultations";
import { istToday } from "./dates";

/** Specialties a pandit can pick. Stored in English, shown translated. */
export const PANDIT_SKILLS = [
  "Vedic", "Love", "Career", "Marriage", "Health", "Finance", "Tarot",
  "Numerology", "Vastu", "Palmistry", "Kundli", "Puja",
];
export const PANDIT_LANGUAGES = [
  "Hindi", "English", "Bengali", "Marathi", "Gujarati", "Punjabi",
  "Tamil", "Telugu", "Kannada", "Malayalam", "Odia", "Sanskrit",
];
export const MAX_SERVICES = 12;

export type ApplicationStatus = "pending" | "approved" | "rejected";

/** What a pandit fills in to be listed. An admin approves it first. */
export interface PanditApplication {
  id: string;
  status: ApplicationStatus;
  adminNote: string | null;
  form: ApplicationForm;
}

/** The form as typed. */
export interface ApplicationForm {
  photoUrl: string | null;
  name: string;
  phone: string;
  city: string;
  years: string;
  bio: string;
  languages: string[];
  skills: string[];
  services: PanditService[];
}
export const EMPTY_APPLICATION: ApplicationForm = {
  photoUrl: null, name: "", phone: "", city: "", years: "", bio: "",
  languages: [], skills: [], services: [],
};

/** "+919876543210" is shown as "9876543210"; other numbers as stored. */
function localPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : phone;
}

/**
 * A 10-digit number is taken as Indian (+91); 11 to 15 digits must already
 * include the country code. Null for anything else.
 */
export function panditPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? `+${digits}` : null;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
export const applicationFromRow = (r: any): PanditApplication => ({
  id: r.id,
  status: r.status === "approved" || r.status === "rejected" ? r.status : "pending",
  adminNote: r.admin_note || null,
  form: {
    photoUrl: r.photo_url ?? null,
    name: r.display_name ?? "",
    phone: localPhone(r.phone ?? ""),
    city: r.city ?? "",
    years: String(r.experience_years ?? 0),
    bio: r.bio ?? "",
    languages: r.languages ?? [],
    skills: r.skills ?? [],
    services: (r.services ?? [])
      .filter((s: any) => s.kind in SERVICE_ICONS)
      .map((s: any) => ({
        kind: s.kind as ServiceKind,
        title: s.title ?? "",
        description: s.description ?? "",
        durationMinutes: s.duration_minutes ?? null,
        pricePaise: null,
      })),
  },
});
/* eslint-enable @typescript-eslint/no-explicit-any */

/** The columns an applicant may write. Services never carry a price. */
export const applicationRow = (f: ApplicationForm) => ({
  display_name: f.name.trim(),
  phone: panditPhone(f.phone),
  city: f.city.trim(),
  bio: f.bio.trim(),
  photo_url: f.photoUrl,
  skills: PANDIT_SKILLS.filter((s) => f.skills.includes(s)),
  languages: PANDIT_LANGUAGES.filter((s) => f.languages.includes(s)),
  experience_years: Number(f.years.trim()),
  services: f.services.map((s) => ({
    kind: s.kind,
    title: s.title.trim(),
    description: s.description.trim(),
    duration_minutes: s.durationMinutes,
  })),
});

export type ApplicationField =
  | "photo" | "name" | "phone" | "years" | "bio" | "languages" | "skills" | "services";

/** The fields that need fixing, in form order, with the message for each. */
export function applicationProblems(f: ApplicationForm, hasPhoto: boolean) {
  const years = /^\d{1,2}$/.test(f.years.trim()) ? Number(f.years) : -1;
  const problems = {
    photo: !hasPhoto && "panditErrPhoto",
    name: f.name.trim().length < 2 && "panditErrName",
    phone: !panditPhone(f.phone) && "panditErrPhone",
    years: (years < 0 || years > 80) && "panditErrYears",
    bio: f.bio.trim().length < 30 && "panditErrBio",
    languages: !f.languages.length && "panditErrLanguages",
    skills: !f.skills.length && "panditErrSkills",
    services: !f.services.length && "panditErrServices",
  } as const;
  return Object.fromEntries(
    Object.entries(problems).filter(([, message]) => message),
  ) as Partial<{ [K in ApplicationField]: Exclude<(typeof problems)[K], false> }>;
}

const COLUMNS =
  "id, display_name, phone, city, bio, photo_url, skills, languages, experience_years, services, status, admin_note";

/** The signed-in user's application, or null if they haven't applied. */
export async function fetchApplication(
  client: SupabaseClient,
  userId: string,
): Promise<PanditApplication | null> {
  const row = await query(() =>
    client.from("pandit_applications").select(COLUMNS).eq("user_id", userId).maybeSingle(),
  );
  return row ? applicationFromRow(row) : null;
}

/** Saves the application. A change always goes back to the admin as new. */
export async function sendApplication(
  client: SupabaseClient,
  userId: string,
  id: string | null,
  form: ApplicationForm,
): Promise<PanditApplication> {
  const row = applicationRow(form);
  const table = client.from("pandit_applications");
  return applicationFromRow(
    await query(() =>
      (id
        ? table.update(row).eq("id", id)
        : table.insert({ ...row, user_id: userId })
      ).select(COLUMNS).single(),
    ),
  );
}

// ------------------------------------------------------------ dashboard

/** The signed-in pandit's own listing, verified or not. */
export async function fetchMyListing(
  client: SupabaseClient,
  userId: string,
): Promise<(Astrologer & { canPost: boolean }) | null> {
  const row = await query(() =>
    client.from("astrologers").select().eq("id", userId).maybeSingle(),
  );
  return row ? listingFromRow(row) : null;
}
/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export const listingFromRow = (r: any) => ({
  ...astrologerFromRow(r),
  canPost: r.is_verified === true && r.can_post === true,
});

/** The server refuses while a chat is active. */
export const setOnline = (client: SupabaseClient, online: boolean) =>
  query(() =>
    client.rpc("set_astrologer_status", { p_status: online ? "online" : "offline" }),
  );

/** The pandit's requests and chats, newest first. */
export async function fetchPanditChats(
  client: SupabaseClient,
  userId: string,
): Promise<Consultation[]> {
  const rows = await query(() =>
    client
      .from("consultations")
      .select()
      .eq("astrologer_id", userId)
      .order("requested_at", { ascending: false })
      .limit(1000),
  );
  return (rows ?? []).map(consultationFromRow);
}

/** The pandit's part of a finished pooja. */
export interface PoojaEarning {
  completedAt: string;
  paise: number;
}

export async function fetchPoojaEarnings(
  client: SupabaseClient,
  userId: string,
): Promise<PoojaEarning[]> {
  const rows = await query(() =>
    client
      .from("pooja_bookings")
      .select("completed_at, payout_paise")
      .eq("astrologer_id", userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(1000),
  );
  return (rows ?? [])
    .filter((r) => r.completed_at)
    .map((r) => ({ completedAt: r.completed_at, paise: r.payout_paise ?? 0 }));
}

/** What was earned in this month (India time), and the Premium minutes in it. */
export function monthEarnings(
  chats: Consultation[],
  poojas: PoojaEarning[] = [],
  now = new Date(),
) {
  const month = istToday(now).slice(0, 7);
  const mine = chats.filter(
    (c) => c.startedAt && istToday(new Date(c.startedAt)).startsWith(month),
  );
  return {
    paise:
      mine.reduce((sum, c) => sum + c.payoutPaise, 0) +
      poojas
        .filter((p) => istToday(new Date(p.completedAt)).startsWith(month))
        .reduce((sum, p) => sum + p.paise, 0),
    premiumMinutes: mine
      .filter((c) => c.billing === "premium")
      .reduce((sum, c) => sum + Math.floor(c.billedSeconds / 60), 0),
  };
}
