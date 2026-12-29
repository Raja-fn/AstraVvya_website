"use client";

import { useEffect, useRef, useState } from "react";

import { supabase } from "@/lib/supabase/client";

export interface LiveComment {
  id: number;
  name: string;
  text: string;
}

/** Comments, hearts and the viewer count. Nothing is stored. */
export function useLiveRoom(liveId: string | null, userId: string, name: string) {
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [hearts, setHearts] = useState(0);
  const [viewers, setViewers] = useState(0);
  const send = useRef<((event: "comment" | "heart", payload: object) => void) | null>(null);
  const last = useRef(0);
  const nextId = useRef(0);

  const add = (from: string, text: string) =>
    setComments((all) => [
      ...all.slice(-49),
      { id: nextId.current++, name: from, text: text.slice(0, 200) },
    ]);

  useEffect(() => {
    if (!liveId) return;
    const channel = supabase().channel(`live:${liveId}`, {
      config: { presence: { key: userId } },
    });
    channel
      .on("broadcast", { event: "comment" }, ({ payload }) => {
        const text = typeof payload?.text === "string" ? payload.text.trim() : "";
        if (text) add(typeof payload.name === "string" ? payload.name : "", text);
      })
      .on("broadcast", { event: "heart" }, () => setHearts((n) => n + 1))
      .on("presence", { event: "sync" }, () =>
        setViewers(Object.keys(channel.presenceState()).length),
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          void channel.track({ at: new Date().toISOString() });
        }
      });
    send.current = (event, payload) =>
      void channel.send({ type: "broadcast", event, payload });
    return () => {
      send.current = null;
      void supabase().removeChannel(channel);
    };
  }, [liveId, userId]);

  return {
    comments,
    hearts,
    viewers,
    /** One a second, at most 200 characters. Returns whether it was sent. */
    comment(text: string): boolean {
      const body = text.trim().slice(0, 200);
      if (!body || Date.now() - last.current < 1000) return false;
      last.current = Date.now();
      // Broadcasts don't come back to the sender, so show it here.
      add(name, body);
      send.current?.("comment", { name, text: body });
      return true;
    },
    heart() {
      setHearts((n) => n + 1);
      send.current?.("heart", {});
    },
  };
}
