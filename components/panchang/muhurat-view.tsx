"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { useSession } from "@/components/session/session-provider";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppChip } from "@/components/ui/chips";
import { Enter } from "@/components/ui/enter";
import { EmptyView, QueryView } from "@/components/ui/states";
import { monthShort, weekdayName } from "@/lib/dates";
import { nakshatraName } from "@/lib/nakshatra";
import { fetchMuhurat, MUHURAT_EVENTS, type MuhuratDay } from "@/lib/panchang";
import { supabase } from "@/lib/supabase/client";
import { useToday } from "@/lib/use-now";
import { useQuery } from "@/lib/use-query";

import { SignInFirst, usePanchangText } from "./panchang-view";
import { usePanchangPlace } from "./use-place";

function DayCard({ d }: { d: MuhuratDay }) {
  const t = useTranslations();
  const lang = useLocale();
  const { tithi, window } = usePanchangText();
  return (
    <AppCard className="flex h-full items-center gap-3.5">
      <div className="w-[54px] shrink-0 rounded-xl bg-tile-peach py-2 text-center">
        <p className="t-section text-accent">{Number(d.date.slice(8))}</p>
        <p className="t-caption-small text-text-secondary">
          {monthShort(d.date, lang)}
        </p>
      </div>
      <div className="min-w-0">
        <h2 className="t-card-title text-text-primary">
          {weekdayName(d.weekday, lang)}
        </h2>
        <p className="t-caption text-text-secondary">
          {tithi(d.tithi)} · {nakshatraName(d.nakshatra, lang)}
        </p>
        {d.abhijit && (
          <p className="t-caption-small mt-0.5 text-success">
            {t("muhuratBestTime", { time: window(d.abhijit, d.date) })}
          </p>
        )}
      </div>
    </AppCard>
  );
}

/** Good days in the next 90 for one kind of occasion. */
export function MuhuratView({
  initialEvent,
  today: rendered,
}: {
  initialEvent: string;
  today: string;
}) {
  const t = useTranslations();
  const { status } = useSession();
  const today = useToday(rendered);
  const [event, setEvent] = useState(initialEvent);
  const place = usePanchangPlace();
  const days = useQuery(
    place && `muhurat:${event}:${today}:${place.lat}:${place.lng}`,
    () => fetchMuhurat(supabase(), event, today, place!),
  );
  return (
    <div className="page max-w-[840px] space-y-3.5 pt-2 pb-16">
      <p className="t-caption text-text-secondary">{t("muhuratIntro")}</p>
      <div role="group" className="flex flex-wrap gap-2">
        {MUHURAT_EVENTS.map((e) => (
          <AppChip
            key={e.wire}
            label={t("muhuratEvent", { event: e.name })}
            selected={event === e.wire}
            onClick={() => setEvent(e.wire)}
          />
        ))}
      </div>
      {status === "signedOut" ? (
        <SignInFirst path={`/muhurat?event=${event}`} />
      ) : (
        <QueryView query={days}>
          {(list) =>
            list.length ? (
              <div>
                <p className="t-caption-small mb-2 text-text-secondary">
                  {t("muhuratFound", {
                    count: list.length,
                    place: place?.name ?? "",
                  })}
                </p>
                <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {list.map((d, i) => (
                    <li key={`${event} ${d.date}`}>
                      <Enter index={i} className="h-full">
                        <DayCard d={d} />
                      </Enter>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <AppCard>
                <EmptyView
                  title={t("muhuratNone")}
                  message={t("muhuratNoneBody")}
                />
              </AppCard>
            )
          }
        </QueryView>
      )}
      <AppCard>
        <h2 className="t-card-title text-text-primary">{t("muhuratConfirm")}</h2>
        <p className="t-caption mt-1 mb-3.5 text-text-secondary">
          {t("muhuratConfirmBody")}
        </p>
        <PrimaryButton label={t("muhuratTalkToPandit")} href="/chat" />
      </AppCard>
    </div>
  );
}
