"use client";

import { useEffect } from "react";

import {
  astrologerFromRow,
  fetchAstrologers,
  sortForList,
  type Astrologer,
} from "@/lib/astrologers";
import { supabase } from "@/lib/supabase/client";
import { refresh, setQuery, useQuery } from "@/lib/use-query";

export const ASTROLOGERS = "public:astrologers";

let watchers = 0;
let stop: (() => void) | null = null;

/** One subscription, however many parts of the page show pandits. */
function watch() {
  let joined = false;
  const channel = supabase()
    .channel("astrologers")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "astrologers" },
      (change) => {
        const id = (change.eventType === "DELETE" ? change.old : change.new).id;
        setQuery<Astrologer[]>(ASTROLOGERS, (all) => {
          const others = all?.filter((a) => a.id !== id);
          if (!others || change.eventType === "DELETE") return others;
          const changed = astrologerFromRow(change.new);
          return changed.isVerified ? sortForList([...others, changed]) : others;
        });
      },
    )
    .subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      // Catch up on what was missed while disconnected.
      if (joined) refresh(ASTROLOGERS);
      joined = true;
    });
  return () => void supabase().removeChannel(channel);
}

/** Verified astrologers, updated live as their status changes. */
export function useAstrologers(initial?: Astrologer[]) {
  useEffect(() => {
    if (watchers++ === 0) stop = watch();
    return () => {
      if (--watchers === 0) {
        stop?.();
        stop = null;
      }
    };
  }, []);
  return useQuery(ASTROLOGERS, () => fetchAstrologers(supabase()), initial);
}
