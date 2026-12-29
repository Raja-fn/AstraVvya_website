"use client";

import { useLocale, useTranslations } from "next-intl";

import { SignRow } from "@/components/horoscope/sign-row";
import { useHoroscope } from "@/components/horoscope/use-horoscope";
import { useMyKundli } from "@/components/horoscope/use-my-kundli";
import { PanditPhoto } from "@/components/pandits/pandit-photo";
import { useAstrologers } from "@/components/pandits/use-astrologers";
import { useSession } from "@/components/session/session-provider";
import { AppCard } from "@/components/ui/card";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { StarField } from "@/components/ui/night-sky";
import { EmptyView, ErrorView, LoadingView } from "@/components/ui/states";
import { ZodiacIcon } from "@/components/ui/zodiac-icon";
import { Link } from "@/i18n/navigation";
import type { Astrologer } from "@/lib/astrologers";
import { formatPeriod, signKey, SIGNS } from "@/lib/horoscope";
import { perMinute } from "@/lib/money";
import { useToday } from "@/lib/use-now";

/** Today's reading for the user's Moon sign; visitors choose a sign. */
export function TodayHoroscope({ today: rendered }: { today: string }) {
  const t = useTranslations();
  const lang = useLocale();
  const today = useToday(rendered);
  const { status } = useSession();
  const kundli = useMyKundli();
  const sign = kundli.data?.moonSign ?? null;
  const reading = useHoroscope(
    sign ? { sign, period: "daily", start: today, lang } : null,
  );
  if (status !== "signedIn") {
    return (
      <div className="-mx-5 lg:mx-0">
        <SignRow selected={null} />
      </div>
    );
  }
  const waiting = kundli.loading || (sign && reading.loading);
  if (waiting && !reading.data) {
    return (
      <AppCard>
        <LoadingView />
      </AppCard>
    );
  }
  const failed = kundli.data ? reading.error : kundli.error;
  if (failed) {
    return (
      <AppCard>
        <ErrorView
          error={failed}
          onRetry={kundli.data ? reading.retry : kundli.retry}
        />
      </AppCard>
    );
  }
  if (!sign) {
    return (
      <AppCard>
        <EmptyView
          title={t("homeTodaysHoroscope")}
          message={t("homeHoroscopeNeedsTime")}
          actionLabel={t("homeChooseSign")}
          actionHref="/horoscope"
        />
      </AppCard>
    );
  }
  return (
    <Link
      href={`/horoscope/${SIGNS[sign - 1]}`}
      className="pressable relative block overflow-hidden rounded-card border border-gold-soft bg-night-card p-4 text-white shadow-card"
    >
      <StarField />
      <ZodiacIcon
        sign={sign}
        size={120}
        className="absolute -right-4 -bottom-5 text-gold opacity-12"
      />
      <span className="relative flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full border border-gold bg-white/[0.06] text-gold">
          <ZodiacIcon sign={sign} />
        </span>
        <span className="flex-1">
          <span className="t-eyebrow block text-gold">{t(signKey(sign))}</span>
          <span className="t-caption-small block text-white/70">
            {formatPeriod("daily", today, lang)}
          </span>
        </span>
        <Icon name="arrow_outward_rounded" className="text-white/70" />
      </span>
      <span className="t-body relative mt-3.5 line-clamp-3 text-white/90">
        {reading.data?.text ?? t("homeNoReading")}
      </span>
      {(kundli.data?.isSample || reading.data?.isSample) && (
        <span className="t-caption-small relative mt-2 block text-gold">
          {t("homeSampleReading")}
        </span>
      )}
    </Link>
  );
}

function PanditCard({ a }: { a: Astrologer }) {
  const t = useTranslations();
  const lang = useLocale();
  const details = [
    a.experienceYears > 0 && t("panditYears", { count: a.experienceYears }),
    a.languages
      .slice(0, 2)
      .map((name) => t("languageName", { name }))
      .join(", "),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Link
      href={`/pandit/${a.id}`}
      className="pressable flex h-full items-center gap-3.5 rounded-card border border-gold-soft bg-night-card p-3.5 text-white shadow-card"
    >
      <PanditPhoto src={a.photoUrl} online={a.status === "online"} />
      <span className="min-w-0 flex-1">
        <span className="t-card-title flex items-center gap-1 text-[16px]">
          <span className="truncate">{a.name}</span>
          <Icon
            name="verified_rounded"
            size={15}
            className="text-gold"
            label={t("astroVerified")}
          />
        </span>
        <span className="t-caption-small block truncate text-gold">
          {a.skills
            .slice(0, 3)
            .map((name) => t("specialty", { name }))
            .join(" • ")}
        </span>
        <span className="t-caption-small block truncate text-white/70">
          {details}
        </span>
        <span className="mt-2 flex items-center justify-between gap-2">
          <span className="font-serif text-[17px] font-semibold text-gold">
            {perMinute(a.chatRatePaise, lang)}
          </span>
          <span className="t-caption-small inline-flex h-9 items-center gap-1.5 rounded-pill bg-gold-gradient px-3.5 font-extrabold text-ink">
            <Icon name="chat_bubble_outline_rounded" size={15} />
            {t("homeChat")}
          </span>
        </span>
      </span>
    </Link>
  );
}

/** The first three pandits; the rest are a tap on "See all" away. */
export function TopAstrologers({ initial }: { initial?: Astrologer[] }) {
  const t = useTranslations();
  const { data, error, loading, retry } = useAstrologers(initial);
  if (!data) {
    return (
      <AppCard>
        {error && !loading ? (
          <ErrorView error={error} onRetry={retry} />
        ) : (
          <LoadingView />
        )}
      </AppCard>
    );
  }
  return data.length ? (
    <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
      {data.slice(0, 3).map((a, i) => (
        <li key={a.id} className="md:last:max-lg:odd:col-span-2">
          <Enter index={i} className="h-full">
            <PanditCard a={a} />
          </Enter>
        </li>
      ))}
    </ul>
  ) : (
    <AppCard>
      <EmptyView title={t("homeComingSoon")} message={t("homeAstrologersSoon")} />
    </AppCard>
  );
}
