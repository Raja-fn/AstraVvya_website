"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import { useMyKundli } from "@/components/horoscope/use-my-kundli";
import { useHasUnread } from "@/components/notifications/use-notifications";
import { useSession } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { OrbitRings, StarField } from "@/components/ui/night-sky";
import { RotatingHint } from "@/components/ui/rotating-hint";
import { Link } from "@/i18n/navigation";
import { signKey } from "@/lib/horoscope";

import { PremiumChip } from "./premium-chip";
import { HomeSearchResults } from "./search-results";

/** Account, Premium and notifications. Larger screens have the top bar. */
function AccountRow() {
  const t = useTranslations();
  const { status } = useSession();
  const unread = useHasUnread();
  return (
    <div className="mb-3 flex items-center gap-2 md:hidden">
      <Link
        href="/profile"
        aria-label={t("homeAccount")}
        className="rounded-full bg-gold-gradient p-0.5"
      >
        <Avatar size={40} />
      </Link>
      <span className="flex-1" />
      <PremiumChip />
      {status === "signedOut" ? (
        <Link
          href="/login"
          className="t-button-small inline-flex h-11 items-center rounded-pill border border-white/30 bg-white/15 px-4"
        >
          {t("webSignIn")}
        </Link>
      ) : (
        <Link
          href="/notifications"
          aria-label={unread ? t("homeNotificationsUnread") : t("homeNotifications")}
          className="relative grid size-11 place-items-center rounded-full border border-white/30 bg-white/15"
        >
          <Icon name="notifications_none_rounded" />
          {unread && (
            <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-white" />
          )}
        </Link>
      )}
    </div>
  );
}

/** The night header with search. Searching hides [children], as in the app. */
export function HomeShell({
  title,
  children,
}: {
  /** What the page is, for people who haven't signed in. */
  title: string;
  children: ReactNode;
}) {
  const t = useTranslations();
  const [text, setText] = useState("");
  const { data: kundli, me } = useMyKundli();
  const query = text.trim();
  const sky =
    kundli &&
    (kundli.ascendant || kundli.moonSign
      ? [
          kundli.isSample && t("homeSample"),
          kundli.ascendant &&
            t("homeLagna", { sign: t(signKey(kundli.ascendant)) }),
          kundli.moonSign &&
            t("homeMoon", { sign: t(signKey(kundli.moonSign)) }),
        ]
          .filter(Boolean)
          .join(" · ")
      : t("homeLagnaNeedsTime"));
  return (
    <>
      <header className="relative overflow-hidden rounded-b-[36px] bg-header-gradient text-white">
        <StarField />
        <OrbitRings
          size={250}
          opacity={0.4}
          className="absolute -top-1 -right-20 md:top-0 md:right-[4%] md:size-80"
        />
        <div className="page relative pt-2.5 pb-6 md:py-12">
          <AccountRow />
          <p className="t-eyebrow flex items-center gap-1.5 tracking-[2.4px] text-gold">
            {t("homeNamaste")}
            <Icon name="front_hand_rounded" size={13} />
          </p>
          <h1 className="t-display mt-1 truncate text-[32px]">
            <span className="sr-only">{title}: </span>
            {me?.name.trim().split(/\s+/)[0] ?? t("homeWelcome")}
          </h1>
          <p className="t-caption-small mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-pill border border-gold-soft bg-white/[0.08] py-[5px] pr-3 pl-2 font-semibold text-white/90">
            <Icon name="nightlight_round" size={14} className="text-gold" />
            <span className="line-clamp-2">{sky || t("homeTagline")}</span>
          </p>
          <div className="mt-5 flex h-[52px] items-center gap-2.5 rounded-control bg-surface px-2 shadow-[0_10px_24px_rgb(7_10_32/0.25)] focus-within:ring-2 focus-within:ring-gold md:max-w-xl">
            <span className="grid size-9 shrink-0 place-items-center rounded-chip bg-gold-gradient text-ink">
              <Icon name="search_rounded" size={19} />
            </span>
            <div className="relative h-full flex-1">
              {!text && (
                <RotatingHint
                  hints={[
                    t("homeSearchHint1"),
                    t("homeSearchHint2"),
                    t("homeSearchHint3"),
                    t("homeSearchHint4"),
                  ]}
                />
              )}
              <input
                type="search"
                enterKeyHint="search"
                aria-label={t("homeSearchLabel")}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="t-body relative size-full bg-transparent text-text-primary outline-none"
              />
            </div>
          </div>
        </div>
      </header>
      <div className="page pt-5 pb-8 md:pt-8">
        {query ? <HomeSearchResults query={query} /> : children}
      </div>
    </>
  );
}
