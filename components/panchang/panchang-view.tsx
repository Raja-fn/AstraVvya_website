"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { useSession } from "@/components/session/session-provider";
import { IconButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { EmptyView, QueryView } from "@/components/ui/states";
import { addDays, formatLongDate, weekdayName } from "@/lib/dates";
import { signKey } from "@/lib/horoscope";
import { nakshatraName } from "@/lib/nakshatra";
import {
  DELHI,
  fetchPanchang,
  isShuklaPaksha,
  panchangTime,
  tithiKey,
  YOGAS,
  type DayPanchang,
  type TimeWindow,
} from "@/lib/panchang";
import { supabase } from "@/lib/supabase/client";
import { useToday } from "@/lib/use-now";
import { useQuery } from "@/lib/use-query";

import { usePanchangPlace } from "./use-place";

/** Names and times as the app writes them. */
export function usePanchangText() {
  const t = useTranslations();
  const time = (local: string | null, date: string) =>
    panchangTime(local, date, (time) => t("panchangNextDay", { time }));
  return {
    time,
    window: (w: TimeWindow | null, date: string) =>
      w ? `${time(w.start, date)} – ${time(w.end, date)}` : "–",
    tithi: (n: number) =>
      t("kundliTithiPaksha", {
        tithi: t("tithiName", { tithi: tithiKey(n) }),
        paksha: t("pakshaName", {
          paksha: isShuklaPaksha(n) ? "shukla" : "krishna",
        }),
      }),
  };
}

export function SignInFirst({ path }: { path: string }) {
  const t = useTranslations();
  return (
    <AppCard>
      <EmptyView
        title={t("webSignInPanchang")}
        actionLabel={t("webSignIn")}
        actionHref={`/login?next=${encodeURIComponent(path)}`}
      />
    </AppCard>
  );
}

function Facts({
  title,
  facts,
  tone = "text-text-primary",
}: {
  title: string;
  facts: [label: string, value: string, note?: string | null][];
  tone?: string;
}) {
  return (
    <AppCard className="h-full">
      <h2 className={`t-card-title mb-2 ${tone}`}>{title}</h2>
      <dl>
        {facts.map(([label, value, note]) => (
          <div key={label} className="grid grid-cols-[2fr_3fr] gap-2 py-1">
            <dt className="t-caption text-text-secondary">{label}</dt>
            <dd className="t-body-strong text-text-primary">
              {value}
              {note && <span className="block">{note}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </AppCard>
  );
}

function Details({ p }: { p: DayPanchang }) {
  const t = useTranslations();
  const lang = useLocale();
  const { time, window, tithi } = usePanchangText();
  const until = (ends: string | null) =>
    ends && t("panchangUntil", { time: time(ends, p.date) });
  const sun: [IconName, string, string | null][] = [
    ["wb_twilight", t("panchangSunrise"), p.sunrise],
    ["nights_stay_outlined", t("panchangSunset"), p.sunset],
  ];
  return (
    <div className="grid grid-cols-1 animate-fade-slide gap-3.5 md:grid-cols-2">
      <dl className="flex rounded-card bg-header-gradient p-4 text-center text-white shadow-card md:col-span-2">
        {sun.map(([icon, label, at]) => (
          <div key={label} className="flex flex-1 flex-col items-center">
            <Icon name={icon} className="text-gold" />
            <dt className="t-caption-small mt-1.5 text-white/80">{label}</dt>
            <dd className="t-card-title">{time(at, p.date)}</dd>
          </div>
        ))}
      </dl>
      <div className="md:row-span-3">
        <Facts
          title={t("panchangFiveLimbs")}
          facts={[
            [t("kundliTithi"), tithi(p.tithi.number), until(p.tithi.ends)],
            [
              t("kundliNakshatra"),
              nakshatraName(p.nakshatra.name, lang),
              until(p.nakshatra.ends),
            ],
            [
              t("kundliYoga"),
              t("yogaName", { yoga: YOGAS[p.yoga.number - 1] ?? "" }),
              until(p.yoga.ends),
            ],
            [
              t("kundliKarana"),
              t("karanaName", { karana: p.karana.key }),
              until(p.karana.ends),
            ],
            [t("kundliWeekday"), weekdayName(p.weekday, lang)],
          ]}
        />
      </div>
      <Facts
        title={t("panchangGoodTime")}
        tone="text-success"
        facts={[[t("panchangAbhijit"), window(p.abhijit, p.date)]]}
      />
      <Facts
        title={t("panchangAvoid")}
        tone="text-warning-text"
        facts={[
          [t("panchangRahuKaal"), window(p.rahu_kaal, p.date)],
          [t("panchangYamaganda"), window(p.yamaganda, p.date)],
          [t("panchangGulika"), window(p.gulika, p.date)],
        ]}
      />
      <Facts
        title={t("panchangSky")}
        facts={[
          [t("kundliSunSign"), t(signKey(p.sun_sign))],
          [t("kundliMoonSign"), t(signKey(p.moon_sign))],
        ]}
      />
    </div>
  );
}

export function PanchangView({ today: rendered }: { today: string }) {
  const t = useTranslations();
  const lang = useLocale();
  const { status } = useSession();
  const today = useToday(rendered);
  const [picked, setPicked] = useState<string | null>(null);
  const day = picked ?? today;
  const place = usePanchangPlace();
  const panchang = useQuery(
    place && `panchang:${day}:${place.lat}:${place.lng}`,
    () => fetchPanchang(supabase(), day, place!),
  );
  return (
    <div className="page max-w-[840px] space-y-3.5 pt-2 pb-16">
      <div className="flex items-center rounded-card border border-border bg-surface px-1 py-1.5 shadow-soft">
        <IconButton
          icon="chevron_left"
          label={t("panchangPrevDay")}
          onClick={() => setPicked(addDays(day, -1))}
        />
        <div className="relative flex-1 rounded-control py-1 text-center has-focus-visible:outline-2 has-focus-visible:outline-accent-bright">
          <p className="t-card-title text-text-primary" aria-live="polite">
            {formatLongDate(day, lang)}
          </p>
          <p className="t-caption-small truncate text-text-secondary">
            {(place ?? DELHI).name}
          </p>
          <input
            type="date"
            aria-label={t("webChooseDate")}
            value={day}
            min="1950-01-01"
            max="2100-12-31"
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              if (e.target.value && e.target.validity.valid) {
                setPicked(e.target.value);
              }
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
        <IconButton
          icon="chevron_right"
          label={t("panchangNextDayButton")}
          onClick={() => setPicked(addDays(day, 1))}
        />
      </div>
      {status === "signedOut" ? (
        <SignInFirst path="/panchang" />
      ) : (
        <QueryView query={panchang}>{(p) => <Details p={p} />}</QueryView>
      )}
      <SecondaryButton
        tone="accent"
        icon="event_available_outlined"
        label={t("panchangFindMuhurat")}
        href="/muhurat"
      />
    </div>
  );
}
