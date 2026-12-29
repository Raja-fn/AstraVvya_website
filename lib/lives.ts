import type { SupabaseClient } from "@supabase/supabase-js";

import { invoke, query } from "./backend";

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

/**
 * Lives on air now, newest first. Someone signed in also ends lives left
 * running by a closed app or tab, after 4 hours, as in the app.
 */
export async function fetchLives(
  client: SupabaseClient,
  signedIn = false,
): Promise<LiveSession[]> {
  if (signedIn) await query(() => client.rpc("end_stale_lives")).catch(() => {});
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

/** What a browser needs to join a live's video channel. */
export interface LiveJoin {
  appId: string;
  channel: string;
  token: string;
  uid: number;
  hostUid: number;
  /** This user started the live. */
  host: boolean;
}

export async function fetchLive(
  client: SupabaseClient,
  id: string,
): Promise<LiveSession | null> {
  const row = await query(() =>
    client
      .from("live_sessions")
      .select(
        "id, astrologer_id, title, status, started_at, astrologers(display_name, photo_url)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  return row ? liveFromRow(row) : null;
}

/** A token for the video channel: host for the pandit, audience for others. */
export async function fetchLiveJoin(
  client: SupabaseClient,
  id: string,
): Promise<LiveJoin> {
  const r = await invoke<Record<string, string | number>>(client, "live-token", {
    live_id: id,
  });
  return {
    appId: String(r.app_id),
    channel: String(r.channel),
    token: String(r.token),
    uid: Number(r.uid),
    hostUid: Number(r.host_uid),
    host: r.role === "host",
  };
}
