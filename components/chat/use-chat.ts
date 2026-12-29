"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useUserId } from "@/components/session/session-provider";
import {
  consultationFromRow,
  fetchConsultation,
  fetchMessages,
  fetchOpenConsultation,
  isUuid,
  messageFromRow,
  withMessage,
  type ChatMessage,
  type Consultation,
} from "@/lib/consultations";
import { fetchWalletBalance } from "@/lib/profile";
import { supabase } from "@/lib/supabase/client";
import { useRowChanges } from "@/lib/use-row-changes";
import { refresh, setLive, setQuery, useQuery } from "@/lib/use-query";

const consultationKey = (id: string) => `consultation:${id}`;
const messagesKey = (id: string) => `messages:${id}`;

/** Shows what the server just answered without waiting for the live update. */
export function putConsultation(c: Consultation): void {
  setQuery<Consultation>(consultationKey(c.id), () => c);
  if (c.status === "ended" || c.status === "cancelled") {
    // A free first chat or a paid one may have been used up.
    refresh("chat-terms:");
    refresh("open-chat:");
  }
}
export function putMessage(consultationId: string, m: ChatMessage): void {
  setLive<ChatMessage[]>(messagesKey(consultationId), (all) => withMessage(all, m));
}

/** One consultation, live. */
export function useConsultation(id: string) {
  const userId = useUserId();
  const key = userId && consultationKey(id);
  useRowChanges(
    "consultations",
    userId && isUuid(id) ? `id=eq.${id}` : null,
    (row, type) => {
      if (type !== "DELETE") putConsultation(consultationFromRow(row));
    },
    () => refresh(consultationKey(id)),
  );
  return useQuery(key, () => fetchConsultation(supabase(), id));
}

/** A chat's messages, live, oldest first. */
export function useMessages(id: string) {
  useRowChanges(
    "messages",
    `consultation_id=eq.${id}`,
    (row, type) => {
      if (type !== "DELETE") putMessage(id, messageFromRow(row));
    },
    () => refresh(messagesKey(id)),
  );
  return useQuery(messagesKey(id), () => fetchMessages(supabase(), id));
}

/** The user's open request or chat, if any, live. */
export function useOpenConsultation() {
  const userId = useUserId();
  const again = () => refresh("open-chat:");
  useRowChanges("consultations", userId && `user_id=eq.${userId}`, again, again);
  return useQuery(userId && `open-chat:${userId}`, () =>
    fetchOpenConsultation(supabase(), userId!),
  );
}

/** The wallet, live: chats are paid from it by the minute. */
export function useWalletBalance(active: boolean): number | null {
  const id = useUserId();
  const userId = active ? id : null;
  const again = () => refresh("wallet:");
  useRowChanges("wallets", userId && `user_id=eq.${userId}`, again, again);
  return (
    useQuery(userId && `wallet:${userId}`, () => fetchWalletBalance(userId!)).data ??
    null
  );
}

/** Whether the other person is typing, and a way to say that we are. */
export function useTyping(consultationId: string, myId: string) {
  const [otherTyping, setOtherTyping] = useState(false);
  const send = useRef<(() => void) | null>(null);
  useEffect(() => {
    let quiet: ReturnType<typeof setTimeout>;
    let last = 0;
    const channel = supabase()
      .channel(`typing:${consultationId}`)
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload?.user === myId) return;
        setOtherTyping(true);
        clearTimeout(quiet);
        quiet = setTimeout(() => setOtherTyping(false), 3000);
      })
      .subscribe((status) => {
        send.current =
          status !== "SUBSCRIBED"
            ? null
            : () => {
                if (Date.now() - last < 2000) return;
                last = Date.now();
                void channel.send({
                  type: "broadcast",
                  event: "typing",
                  payload: { user: myId },
                });
              };
      });
    return () => {
      clearTimeout(quiet);
      send.current = null;
      void supabase().removeChannel(channel);
    };
  }, [consultationId, myId]);
  return { otherTyping, typed: useCallback(() => send.current?.(), []) };
}
