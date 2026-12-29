"use client";

import { useUserId } from "@/components/session/session-provider";
import { query } from "@/lib/backend";
import { fetchPremium } from "@/lib/premium";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

/** The signed-in user's Premium. */
export function usePremium() {
  const userId = useUserId();
  return useQuery(userId && `premium:${userId}`, () => fetchPremium(supabase()));
}

/** Whether the signed-in user has Premium now. */
export const useIsPremium = (): boolean => usePremium().data?.active ?? false;

/** Whether something arrived since the user last opened notifications. */
export function useHasUnread(): boolean {
  const userId = useUserId();
  return (
    useQuery(userId && `unread:${userId}`, async () => {
      const [latest, seen] = await Promise.all([
        query(() =>
          supabase()
            .from("notifications")
            .select("created_at")
            .order("created_at", { ascending: false })
            .limit(1),
        ),
        query(() =>
          supabase().from("notification_seen").select("seen_at").maybeSingle(),
        ),
      ]);
      const at = latest?.[0]?.created_at;
      return !!at && (!seen?.seen_at || Date.parse(at) > Date.parse(seen.seen_at));
    }).data ?? false
  );
}
