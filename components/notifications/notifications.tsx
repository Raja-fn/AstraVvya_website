"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { useUserId } from "@/components/session/session-provider";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { EmptyView, QueryView } from "@/components/ui/states";
import { AppCard } from "@/components/ui/card";
import { formatDayTime } from "@/lib/dates";
import { describeNotification, fetchSeenAt, markSeen, type AppNotification } from "@/lib/notifications";
import { supabase } from "@/lib/supabase/client";
import { refresh } from "@/lib/use-query";

import { useNotifications } from "./use-notifications";

function NotificationCard({ n, isNew }: { n: AppNotification; isNew: boolean }) {
  const t = useTranslations();
  const lang = useLocale();
  const v = describeNotification(n, t as never, lang);
  return (
    <AppCard href={v.href ?? undefined}>
      <span className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <Icon name={v.icon} size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="t-body-strong flex items-start gap-2 text-text-primary">
            <span className="flex-1">{v.title}</span>
            {isNew && (
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-danger">
                <span className="sr-only">{t("webNew")}</span>
              </span>
            )}
          </span>
          {v.body && (
            <span className="t-body mt-0.5 block break-words whitespace-pre-line">{v.body}</span>
          )}
          <time dateTime={n.createdAt} className="t-caption-small mt-1 block text-text-secondary">
            {formatDayTime(n.createdAt, lang)}
          </time>
        </span>
        {v.href && (
          <Icon name="chevron_right_rounded" className="self-center text-text-secondary" />
        )}
      </span>
    </AppCard>
  );
}

export function Notifications() {
  const t = useTranslations();
  const userId = useUserId();
  const list = useNotifications();
  // When the user last looked before opening this page: newer ones are
  // marked as new while it stays open. Undefined until known.
  const [seenBefore, setSeenBefore] = useState<string | null>();
  useEffect(() => {
    if (!userId) return;
    let open = true;
    void (async () => {
      try {
        const at = await fetchSeenAt(supabase());
        if (!open) return;
        setSeenBefore(at);
        await markSeen(supabase());
        refresh("notifications-seen:");
      } catch {
        // The dot stays; nothing else depends on it.
      }
    })();
    return () => {
      open = false;
    };
  }, [userId]);
  return (
    <QueryView query={list}>
      {(items) =>
        items.length ? (
          <ul className="space-y-2.5">
            {items.map((n, i) => (
              <li key={n.id}>
                <Enter index={Math.min(i, 6)}>
                  <NotificationCard
                    n={n}
                    isNew={
                      seenBefore !== undefined &&
                      (seenBefore === null || Date.parse(n.createdAt) > Date.parse(seenBefore))
                    }
                  />
                </Enter>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyView title={t("notificationsEmpty")} message={t("notificationsEmptyBody")} />
        )
      }
    </QueryView>
  );
}
