"use client";

import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";
import { env } from "./env";
import type { LiveJoin } from "./lives";

/** Starts the pandit's live and returns its id. */
export async function startLive(client: SupabaseClient, title: string): Promise<string> {
  const row = await query(() =>
    client.from("live_sessions").insert({ title: title.trim() }).select("id").single(),
  );
  return (row as { id: string }).id;
}

export const endLive = (client: SupabaseClient, id: string) =>
  query(() =>
    client.from("live_sessions").update({ status: "ended" }).eq("id", id).eq("status", "live"),
  );

/** Ends the live while the tab closes, when ordinary requests are dropped. */
export function endLiveNow(id: string, token: string): void {
  void fetch(`${env.supabaseUrl}/rest/v1/live_sessions?id=eq.${id}&status=eq.live`, {
    method: "PATCH",
    keepalive: true,
    headers: {
      apikey: env.supabaseAnonKey,
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ status: "ended" }),
  }).catch(() => {});
}

/** The camera or microphone was refused, or there is none. */
export class LivePermissionDenied extends Error {}

/** The pandit's own broadcast. */
export interface Broadcast {
  setMic: (on: boolean) => Promise<void>;
  /** Front to back camera, or the other way. */
  flip: () => Promise<void>;
  stop: () => Promise<void>;
}

const REFUSED = ["PERMISSION_DENIED", "DEVICE_NOT_FOUND"];

/** Shows the camera in [box] and sends it to everyone watching. */
export async function broadcast(
  join: LiveJoin,
  box: HTMLElement,
  renew: () => Promise<string>,
): Promise<Broadcast> {
  const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
  AgoraRTC.setLogLevel(3); // Warnings and errors only.
  AgoraRTC.disableLogUpload();
  const tracks = await AgoraRTC.createMicrophoneAndCameraTracks(
    {},
    { facingMode: "user" },
  ).catch((e: { code?: string }) => {
    throw REFUSED.includes(e.code ?? "") ? new LivePermissionDenied() : e;
  });
  const [mic, camera] = tracks;
  const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
  const stop = async () => {
    // First, so the camera's light goes off whatever else happens.
    tracks.forEach((t) => t.close());
    client.removeAllListeners();
    await client.leave();
  };
  try {
    camera.play(box, { fit: "contain" });
    client.on("token-privilege-will-expire", () => {
      void renew().then((token) => client.renewToken(token), () => {});
    });
    await client.setClientRole("host");
    await client.join(join.appId, join.channel, join.token, join.uid);
    await client.publish(tracks);
  } catch (e) {
    await stop().catch(() => {});
    throw e;
  }
  let facing: "user" | "environment" = "user";
  return {
    setMic: (on) => mic.setMuted(!on),
    flip: async () => {
      const next = facing === "user" ? "environment" : "user";
      await camera.setDevice({ facingMode: next });
      facing = next;
      // Only the front camera is shown as in a mirror.
      camera.play(box, { fit: "contain", mirror: next === "user" });
    },
    stop,
  };
}
