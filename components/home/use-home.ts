"use client";

import { useUserId } from "@/components/session/session-provider";
import { query } from "@/lib/backend";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

/** Whether the signed-in user has Premium now. */
export function useIsPremium(): boolean {
  const userId = useUserId();
  return (
    useQuery(userId && `premium:${userId}`, async () => {
      const rows = (await query(() => supabase().rpc("my_premium"))) as
        | { active?: boolean }[]
        | null;
      return rows?.[0]?.active === true;
    }).data ?? false
  );
}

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
