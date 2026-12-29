import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";

/** A pandit or astrologer broadcasting live. */
export interface LiveSession {
  id: string;
  astrologerId: string;
  title: string;
  startedAt: string;
  live: boolean;
  panditName: string;
  panditPhotoUrl: string | null;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export const liveFromRow = (r: any): LiveSession => ({
  id: r.id,
  astrologerId: r.astrologer_id,
  title: r.title ?? "",
  startedAt: r.started_at,
  live: r.status !== "ended",
  panditName: r.astrologers?.display_name ?? "",
  panditPhotoUrl: r.astrologers?.photo_url ?? null,
});

/** Lives on air now, newest first. */
export async function fetchLives(client: SupabaseClient): Promise<LiveSession[]> {
  const rows = await query(() =>
    client
      .from("live_sessions")
      .select(
        "id, astrologer_id, title, status, started_at, astrologers(display_name, photo_url)",
      )
      .eq("status", "live")
      .order("started_at", { ascending: false })
      .limit(30),
  );
  return (rows ?? []).map(liveFromRow);
}
