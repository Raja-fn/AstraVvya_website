"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useRef } from "react";

import { useSession, useUserId } from "@/components/session/session-provider";
import { usePathname, useRouter } from "@/i18n/navigation";
import { consultationFromRow, type Consultation } from "@/lib/consultations";
import { fetchMyListing, fetchPanditChats, listingFromRow } from "@/lib/pandit";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useRowChanges } from "@/lib/use-row-changes";
import { refresh, setLive, setQuery, useQuery } from "@/lib/use-query";

const listingKey = (id: string) => `my-listing:${id}`;
const chatsKey = (id: string) => `pandit-chats:${id}`;

/** The pandit's id, or null for everyone else. */
function usePanditId(): string | null {
  const { user, role } = useSession();
  return role === "astrologer" ? (user?.id ?? null) : null;
}

/** The signed-in pandit's own listing; null if they have none. */
export function useMyListing() {
  const id = usePanditId();
  return useQuery(id && listingKey(id), () => fetchMyListing(supabase(), id!));
}

/** The pandit's requests and chats, newest first. Live with [PanditWatch]. */
export function usePanditChats() {
  const id = usePanditId();
  return useQuery(id && chatsKey(id), () => fetchPanditChats(supabase(), id!));
}

/** Shows what the server just answered, before the live update. */
export const putPanditChat = (c: Consultation) =>
  setLive<Consultation[]>(chatsKey(c.astrologerId), (all) =>
    // The list is in order of asking, and an answer doesn't change that.
    all.some((x) => x.id === c.id) ? all.map((x) => (x.id === c.id ? c : x)) : [c, ...all],
  );

function Watch({ id }: { id: string }) {
  const t = useTranslations();
  const router = useRouter();
  const path = usePathname();
  const chats = usePanditChats().data;
  useRowChanges(
    "consultations",
    `astrologer_id=eq.${id}`,
    (row, type) => {
      if (type !== "DELETE") putPanditChat(consultationFromRow(row));
    },
    () => refresh(chatsKey(id)),
  );
  useRowChanges(
    "astrologers",
    `id=eq.${id}`,
    (row, type) => {
      if (type !== "DELETE") setQuery(listingKey(id), () => listingFromRow(row));
    },
    () => refresh(listingKey(id)),
  );

  // A pandit using the rest of the site still hears about new requests.
  const seen = useRef<Set<string> | null>(null);
  const tell = useEffectEvent((all: Consultation[]) => {
    const known = seen.current;
    seen.current = new Set(all.map((c) => c.id));
    const fresh = known && all.find((c) => c.status === "requested" && !known.has(c.id));
    if (!fresh || path === "/astrologer" || path === `/chat/session/${fresh.id}`) return;
    showToast(t("panditNewRequest", { name: fresh.userName }), {
      ms: 30_000,
      action: { label: t("panditOpenDashboard"), run: () => router.push("/astrologer") },
    });
  });
  useEffect(() => {
    if (chats) tell(chats);
  }, [chats]);
  return null;
}

/** Keeps a pandit's requests and status up to date. Once in the layout. */
export function PanditWatch() {
  const id = usePanditId();
  return id ? <Watch key={id} id={id} /> : null;
}

/** Pages only for pandits: everyone else sees that they have no profile. */
export const useIsPandit = (): boolean | undefined => {
  const userId = useUserId();
  const { role } = useSession();
  return userId && role !== undefined ? role === "astrologer" : undefined;
};
