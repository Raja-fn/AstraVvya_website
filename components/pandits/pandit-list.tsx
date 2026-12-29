"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { AppChip, FilterChipRow } from "@/components/ui/chips";
import { Enter } from "@/components/ui/enter";
import { AppTextField } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { EmptyView } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import {
  filterAstrologers,
  SPECIALTIES,
  type Astrologer,
} from "@/lib/astrologers";
import { perMinute } from "@/lib/money";

import { ChatButton } from "./chat-button";
import { useAstrologers } from "./use-astrologers";
import { StartChatSheet } from "./start-chat";

function AstrologerCard({ a }: { a: Astrologer }) {
  const t = useTranslations();
  const lang = useLocale();
  const rating = a.ratingAvg.toFixed(1);
  const details = [
    a.skills.map((name) => t("specialty", { name })).join(", "),
    a.languages.map((name) => t("languageName", { name })).join(", "),
    t("astroExperience", { years: a.experienceYears }),
  ].filter(Boolean);
  return (
    <article className="relative flex h-full items-start gap-3 rounded-card border border-border bg-surface p-4 shadow-soft transition-shadow hover:shadow-card">
      <div className="flex w-[72px] shrink-0 flex-col items-center">
        <div
          className={`rounded-full border-2 p-0.5 ${a.status === "online" ? "border-online" : "border-border"}`}
        >
          <Avatar src={a.photoUrl} size={62} status={a.status} />
        </div>
        {a.ratingCount === 0 ? (
          <p className="t-caption-small mt-1.5 text-text-secondary">
            <span className="sr-only">{t("astroNoRatings")}</span>
            <span aria-hidden>{t("astroNew")}</span>
          </p>
        ) : (
          <p className="t-caption-small mt-1.5 text-text-secondary">
            <span className="sr-only">
              {t("astroRated", { count: a.ordersCount, rating })}
            </span>
            <span aria-hidden className="flex items-center gap-0.5">
              <Icon name="star" size={14} className="text-busy" />
              {rating} · {a.ordersCount}
            </span>
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="t-card-title flex items-center gap-1 text-text-primary">
          <Link
            href={`/pandit/${a.id}`}
            className="truncate after:absolute after:inset-0 after:rounded-card"
          >
            {a.name}
          </Link>
          <Icon
            name="verified"
            size={16}
            className="text-verified"
            label={t("astroVerified")}
          />
        </h2>
        {details.map((line, i) => (
          <p key={i} className="t-caption-small truncate text-text-secondary">
            {line}
          </p>
        ))}
        <p className="t-price mt-1.5 text-[16px] text-accent">
          {perMinute(a.chatRatePaise, lang)}
        </p>
      </div>
      <div className="relative z-10 mt-5">
        <ChatButton pandit={a} compact />
      </div>
    </article>
  );
}

/** Search, specialty chips and every listed astrologer. */
export function PanditList({ initial }: { initial: Astrologer[] }) {
  const t = useTranslations();
  const [query, setQuery] = useState("");
  const [specialty, setSpecialty] = useState(0);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const all = useAstrologers(initial).data ?? initial;
  const shown = filterAstrologers(all, { query, specialty, onlineOnly });
  return (
    <div className="page">
      <div className="md:max-w-md">
        <AppTextField
          type="search"
          aria-label={t("astroSearch")}
          placeholder={t("astroSearch")}
          prefixIcon="search_rounded"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <FilterChipRow
        className="-mx-5 px-5 py-2.5 md:mx-0 md:px-0"
        labels={SPECIALTIES.map((name) => t("specialty", { name }))}
        selectedIndex={specialty}
        onSelected={setSpecialty}
        leading={
          <AppChip
            label={t("astroOnline")}
            icon="tune"
            selected={onlineOnly}
            onClick={() => setOnlineOnly(!onlineOnly)}
          />
        }
      />
      {shown.length ? (
        <ul className="grid grid-cols-1 gap-3.5 py-2.5 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((a, i) => (
            <li key={`${a.id} ${specialty} ${onlineOnly}`}>
              <Enter index={i} className="h-full">
                <AstrologerCard a={a} />
              </Enter>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyView
          title={all.length ? t("astroNoMatch") : t("astroNone")}
          message={all.length ? t("astroNoMatchBody") : t("homeAstrologersSoon")}
        />
      )}
      <StartChatSheet />
    </div>
  );
}
