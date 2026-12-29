"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState, type ReactNode } from "react";

import { useSession } from "@/components/session/session-provider";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { EmptyView, LoadingView, QueryView } from "@/components/ui/states";
import { UnderlineTabs } from "@/components/ui/tabs";
import { ZodiacIcon } from "@/components/ui/zodiac-icon";
import {
  formatPeriod,
  HOROSCOPE_TABS,
  signKey,
  SIGNS,
  tabStart,
  type Horoscope,
} from "@/lib/horoscope";
import { useToday } from "@/lib/use-now";

import { SignRow } from "./sign-row";
import { useHoroscope } from "./use-horoscope";
import { useMyKundli } from "./use-my-kundli";

function ScoreBar({
  label,
  score,
  icon,
  tint,
}: {
  label: string;
  score: number;
  icon: IconName;
  tint: string;
}) {
  const t = useTranslations();
  const value = Math.min(100, Math.max(0, score));
  return (
    <li className="flex items-center gap-2.5">
      <span className="sr-only">{t("horoscopeScore", { label, score })}</span>
      <span
        aria-hidden
        className={`grid size-[34px] shrink-0 place-items-center rounded-chip ${tint}`}
      >
        <Icon name={icon} size={18} />
      </span>
      <span aria-hidden className="t-body-strong w-20 text-text-primary">
        {label}
      </span>
      <span
        aria-hidden
        className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted"
      >
        <span
          className="block h-full rounded-full bg-accent-bright"
          style={{ width: `${value}%` }}
        />
      </span>
      <span aria-hidden className="t-body-strong w-8 text-right text-text-primary">
        {score}
      </span>
    </li>
  );
}

function LuckyCell({
  label,
  value,
  icon,
}: {
  label: string;
  value: ReactNode;
  icon: IconName;
}) {
  return (
    <div className="flex flex-1 flex-col items-center rounded-card border border-border bg-surface px-1.5 py-3 text-center shadow-soft">
      <Icon name={icon} size={20} className="text-accent" />
      <dt className="t-caption-small mt-1.5 text-text-secondary">{label}</dt>
      <dd className="t-body-strong mt-0.5 text-text-primary">{value}</dd>
    </div>
  );
}

function Reading({ h }: { h: Horoscope }) {
  const t = useTranslations();
  const lang = useLocale();
  const s = h.scores;
  return (
    <div
      key={`${h.sign} ${h.period} ${h.start}`}
      className="animate-fade-slide space-y-3.5"
    >
      {h.isSample && <StatusBanner message={t("horoscopeSample")} />}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.2fr_1fr] lg:items-start">
        <AppCard padded={false}>
          <div className="relative flex h-[132px] items-center gap-3.5 p-4">
            <Image
              src="/images/horoscope_hero.webp"
              alt=""
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1024px) 640px, 100vw"
              className="object-cover object-right"
            />
            <span className="relative grid size-16 place-items-center rounded-full border-[3px] border-surface bg-accent-gradient text-white shadow-glow">
              <ZodiacIcon sign={h.sign} size={30} />
            </span>
            <div className="relative">
              <p className="t-eyebrow text-text-secondary">
                {formatPeriod(h.period, h.start, lang)}
              </p>
              <h2 className="t-screen-title text-text-primary">
                {t(signKey(h.sign))}
              </h2>
            </div>
          </div>
          <p className="t-body p-4 whitespace-pre-line">{h.text}</p>
        </AppCard>
        <div className="space-y-3.5">
          <AppCard>
            <ul className="space-y-3.5">
              <ScoreBar label={t("horoscopeLove")} score={s.love} icon="favorite_rounded" tint="bg-tile-pink text-icon-rose" />
              <ScoreBar label={t("horoscopeCareer")} score={s.career} icon="work_rounded" tint="bg-tile-blue text-icon-blue" />
              <ScoreBar label={t("horoscopeHealth")} score={s.health} icon="spa_rounded" tint="bg-tile-green text-icon-green" />
              <ScoreBar label={t("horoscopeMoney")} score={s.money} icon="savings_rounded" tint="bg-tile-butter text-icon-gold" />
            </ul>
          </AppCard>
          <dl className="flex gap-2.5">
            <LuckyCell label={t("horoscopeLuckyNumber")} value={s.luckyNumber} icon="tag_rounded" />
            <LuckyCell label={t("horoscopeLuckyColour")} value={s.luckyColour} icon="palette_outlined" />
            <LuckyCell label={t("horoscopeGoodTime")} value={s.goodTime} icon="schedule_rounded" />
          </dl>
          <PrimaryButton
            label={t("horoscopePersonal")}
            trailingIcon="arrow_forward_rounded"
            href="/chat"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * A sign's reading for today, tomorrow, the week or the year. Without a
 * [sign] it shows the user's Moon sign, or Aries when that isn't known.
 */
export function HoroscopeView({
  sign,
  rendered,
  today: renderedOn,
}: {
  sign: number | null;
  rendered: Horoscope[];
  today: string;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const { status } = useSession();
  const kundli = useMyKundli();
  const today = useToday(renderedOn);
  const [tab, setTab] = useState(0);
  const waiting = sign === null && status === "signedIn" && kundli.loading;
  const shown = waiting ? null : (sign ?? kundli.data?.moonSign ?? 1);
  const { name, period } = HOROSCOPE_TABS[tab]!;
  const start = tabStart(name, today);
  const reading = useHoroscope(
    shown ? { sign: shown, period, start, lang } : null,
    rendered,
  );
  const path = shown ? `/horoscope/${SIGNS[shown - 1]}` : "/horoscope";
  return (
    <div className="mx-auto w-full max-w-[1200px] pb-16 xl:px-5">
      <SignRow selected={shown} />
      <UnderlineTabs
        labels={HOROSCOPE_TABS.map((x) => t("horoscopeTab", { tab: x.name }))}
        selectedIndex={tab}
        onChange={setTab}
        panelId="reading"
      />
      <div id="reading" role="tabpanel" className="p-5 xl:px-0">
        {shown === null ? (
          <LoadingView />
        ) : (
          <QueryView query={reading}>
            {(h) =>
              h ? (
                <Reading h={h} />
              ) : (
                <EmptyView
                  title={t("horoscopeNone")}
                  message={
                    status === "signedOut"
                      ? t("webSignInReading")
                      : t("horoscopeNoneBody", {
                          sign: t(signKey(shown)),
                          period: formatPeriod(period, start, lang),
                        })
                  }
                  actionLabel={
                    status === "signedOut" ? t("webSignIn") : undefined
                  }
                  actionHref={`/login?next=${encodeURIComponent(path)}`}
                />
              )
            }
          </QueryView>
        )}
      </div>
    </div>
  );
}
