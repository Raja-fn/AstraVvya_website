"use client";

import type { IAgoraRTCRemoteUser } from "agora-rtc-sdk-ng";

import type { LiveJoin } from "./lives";

/** Watching a live: the host's picture plays inside [box]. */
export interface LiveView {
  /** Turns the sound on after the browser refused to play it by itself. */
  unmute: () => void;
  leave: () => Promise<void>;
}

/** Joins as a viewer. Agora's code is only loaded here, on live pages. */
export async function watchLive(
  join: LiveJoin,
  box: HTMLElement,
  on: {
    /** Whether the host's video is coming in. */
    onAir: (onAir: boolean) => void;
    /** The browser wants a tap before it plays sound. */
    soundBlocked: () => void;
    /** A new token, before the old one runs out. */
    renew: () => Promise<string>;
  },
): Promise<LiveView> {
  const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
  AgoraRTC.setLogLevel(3); // Warnings and errors only.
  AgoraRTC.disableLogUpload();
  AgoraRTC.onAutoplayFailed = on.soundBlocked;
  const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
  let host: IAgoraRTCRemoteUser | null = null;
  const isHost = (user: IAgoraRTCRemoteUser) => user.uid === join.hostUid;

  client.on("user-published", (user, media) => {
    if (!isHost(user) || media === "datachannel") return;
    host = user;
    void client.subscribe(user, media).then(() => {
      if (media === "video") {
        user.videoTrack?.play(box, { fit: "contain" });
        on.onAir(true);
      } else {
        user.audioTrack?.play();
      }
    }, () => {});
  });
  client.on("user-unpublished", (user, media) => {
    if (isHost(user) && media === "video") on.onAir(false);
  });
  client.on("user-left", (user) => {
    if (isHost(user)) on.onAir(false);
  });
  client.on("token-privilege-will-expire", () => {
    void on.renew().then((token) => client.renewToken(token), () => {});
  });

  await client.setClientRole("audience");
  await client.join(join.appId, join.channel, join.token, join.uid);
  return {
    unmute: () => host?.audioTrack?.play(),
    leave: async () => {
      client.removeAllListeners();
      await client.leave();
    },
  };
}
