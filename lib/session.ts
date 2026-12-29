import { query } from "./backend";
import { supabase } from "./supabase/client";

export type UserRole = "user" | "astrologer" | "admin";

export interface SessionUser {
  id: string;
  phone?: string;
  email?: string;
}

/** The signed-in user's role. Only an admin can change it. */
export async function fetchRole(userId: string): Promise<UserRole> {
  const row = await query(() =>
    supabase().from("profiles").select("role").eq("id", userId).maybeSingle(),
  );
  const role = (row as { role?: string } | null)?.role;
  return role === "astrologer" || role === "admin" ? role : "user";
}

export async function saveLanguage(userId: string, code: string): Promise<void> {
  await query(() =>
    supabase().from("profiles").update({ language: code }).eq("id", userId),
  );
}

/** The language saved on the profile, if one was picked. */
export async function fetchLanguage(userId: string): Promise<string | null> {
  const row = await query(() =>
    supabase().from("profiles").select("language").eq("id", userId).maybeSingle(),
  );
  return (row as { language?: string | null } | null)?.language ?? null;
}
