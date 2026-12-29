"use client";

import { useUserId } from "@/components/session/session-provider";
import {
  fetchNotifications,
  fetchSeenAt,
  newestFirst,
  notificationFromRow,
  type AppNotification,
} from "@/lib/notifications";
import { supabase } from "@/lib/supabase/client";
import { useRowChanges } from "@/lib/use-row-changes";
import { refresh, setLive, useQuery } from "@/lib/use-query";

const listKey = (userId: string) => `notifications:${userId}`;

/** The newest 50, live once [NotificationsWatch] is on the page. */
export function useNotifications() {
  const userId = useUserId();
  return useQuery(userId && listKey(userId), () => fetchNotifications(supabase()));
}

export function useSeenAt() {
  const userId = useUserId();
  return useQuery(userId && `notifications-seen:${userId}`, () => fetchSeenAt(supabase()));
}

/** Whether something arrived since the user last opened notifications. */
export function useHasUnread(): boolean {
  const latest = useNotifications().data?.[0];
  const seen = useSeenAt();
  if (!latest || seen.data === undefined) return false;
  return seen.data === null || Date.parse(latest.createdAt) > Date.parse(seen.data);
}

/** Keeps the bell up to date. Once in the layout. */
export function NotificationsWatch() {
  const userId = useUserId();
  useRowChanges(
    "notifications",
    userId && "",
    (row, type) => {
      setLive<AppNotification[]>(listKey(userId!), (list) => {
        const others = list.filter((n) => n.id !== row.id);
        return type !== "DELETE"
          ? newestFirst([...others, notificationFromRow(row)])
          : others;
      });
    },
    () => refresh(listKey(userId!)),
  );
  return null;
}
