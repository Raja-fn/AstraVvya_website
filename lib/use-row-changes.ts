"use client";

import { useEffect, useEffectEvent } from "react";

import { supabase } from "./supabase/client";

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export type AnyRow = Record<string, any>;

const POLL_MS = 8_000;
let count = 0;

/**
 * Follows rows of [table] live. The database only sends rows the user may
 * read. [filter] is like "id=eq.123", "" for every row, null to wait.
 *
 * [reload] fetches everything again: once the connection is up (something
 * may have changed before that), when the page is looked at again, and every
 * few seconds while there is no connection.
 */
export function useRowChanges(
  table: string,
  filter: string | null,
  onChange: (row: AnyRow, type: "INSERT" | "UPDATE" | "DELETE") => void,
  reload: () => void,
) {
  const change = useEffectEvent(onChange);
  const again = useEffectEvent(reload);
  useEffect(() => {
    if (filter === null) return;
    let joined = false;
    const channel = supabase()
      .channel(`rows:${table}:${++count}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table, ...(filter ? { filter } : {}) },
        (c) =>
          change(c.eventType === "DELETE" ? c.old : c.new, c.eventType),
      )
      // The server says when it has really started watching the table.
      .on("system", {}, (m: { extension?: string; status?: string }) => {
        if (m.extension === "postgres_changes" && m.status === "ok") again();
      })
      .subscribe((status) => {
        joined = status === "SUBSCRIBED";
        if (joined) again();
      });
    const timer = setInterval(() => {
      if (!joined && !document.hidden) again();
    }, POLL_MS);
    const onVisible = () => {
      if (!document.hidden) again();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase().removeChannel(channel);
    };
  }, [table, filter]);
}
