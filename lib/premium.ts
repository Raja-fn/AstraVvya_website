import type { SupabaseClient } from "@supabase/supabase-js";

import { fetchAppConfig } from "./app-config";
import { query } from "./backend";

export interface PremiumStatus {
  active: boolean;
  expiresAt: string | null;
  /** google_play, or manual when an admin gave it. */
  platform: string | null;
}
export const NO_PREMIUM: PremiumStatus = {
  active: false,
  expiresAt: null,
  platform: null,
};

export async function fetchPremium(client: SupabaseClient): Promise<PremiumStatus> {
  const rows = (await query(() => client.rpc("my_premium"))) as
    | { active?: boolean; expires_at?: string; platform?: string }[]
    | null;
  const r = rows?.[0];
  return r
    ? {
        active: r.active === true,
        expiresAt: r.expires_at ?? null,
        platform: r.platform ?? null,
      }
    : NO_PREMIUM;
}

/** The chat lengths a user can pay for, as create-chat-order allows. */
export const CHAT_MINUTES = [10, 20, 30] as const;

/** How this person can start a chat with this pandit. */
export type ChatTerms =
  | { kind: "premium" }
  | { kind: "pass"; id: string; minutes: number }
  | { kind: "pay"; freeMinutes: number };

/**
 * Premium first, then a chat that's already paid for, then a free first chat
 * or paying. Any failure throws, so nobody pays twice for a chat they have.
 */
export async function fetchChatTerms(
  client: SupabaseClient,
  astrologerId: string,
): Promise<ChatTerms> {
  const [premium, pass, started, config] = await Promise.all([
    fetchPremium(client),
    query(() =>
      client
        .from("chat_passes")
        .select("id, minutes")
        .eq("astrologer_id", astrologerId)
        .eq("status", "paid")
        .order("paid_at")
        .limit(1)
        .maybeSingle(),
    ),
    query(() =>
      client.from("consultations").select("id").not("started_at", "is", null).limit(1),
    ),
    fetchAppConfig(client, ["free_chat_minutes"]),
  ]);
  if (premium.active) return { kind: "premium" };
  if (pass) return { kind: "pass", id: pass.id, minutes: pass.minutes };
  const free = config.free_chat_minutes;
  return {
    kind: "pay",
    freeMinutes:
      !started?.length && typeof free === "number" && free > 0 ? free : 0,
  };
}

/** Asks the pandit for a chat and returns its id. */
export async function startConsultation(
  client: SupabaseClient,
  astrologerId: string,
  passId?: string,
): Promise<string> {
  const row = await query(() =>
    client.rpc("start_consultation", {
      p_astrologer_id: astrologerId,
      ...(passId ? { p_pass_id: passId } : {}),
    }),
  );
  return (row as { id: string }).id;
}
