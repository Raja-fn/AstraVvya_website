"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { ActionBar } from "@/components/layout/action-bar";
import { BackButton } from "@/components/layout/back-button";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/misc";
import { BrandHeader, OrbitRings } from "@/components/ui/night-sky";
import { Sheet } from "@/components/ui/sheet";
import { EmptyView } from "@/components/ui/states";
import {
  SERVICE_ICONS,
  type Astrologer,
  type PanditService,
} from "@/lib/astrologers";
import { formatMoney, perMinute } from "@/lib/money";

import { ChatButton } from "./chat-button";
import { FollowButton, FollowerCount } from "./follow";
import { PanditPhoto } from "./pandit-photo";
import { useAstrologers } from "./use-astrologers";
import { StartChatSheet, useStartChat } from "./start-chat";

function Hero({ p, followers }: { p: Astrologer; followers?: number }) {
  const t = useTranslations();
  const stats = [
    [
      t("panditStatExperience"),
      p.experienceYears ? t("panditYears", { count: p.experienceYears }) : "—",
    ],
    [
      t("panditStatRating"),
      p.ratingCount ? p.ratingAvg.toFixed(1) : t("astroNew"),
    ],
    [t("panditStatChats"), String(p.ordersCount)],
  ];
  return (
    <BrandHeader>
      <div className="page pt-2 pb-7 text-center">
        <BackButton
          backTo="/chat"
          className="-ml-2 bg-white/12 hover:bg-white/20"
        />
        <div className="relative mx-auto -mt-4 grid size-[170px] place-items-center">
          <OrbitRings size={170} opacity={0.45} className="absolute inset-0" />
          <PanditPhoto
            src={p.photoUrl}
            size={108}
            online={p.status === "online"}
            eager
          />
        </div>
        <h1 className="t-display mt-2 text-[26px] text-balance">
          {p.name}{" "}
          <Icon
            name="verified_rounded"
            size={20}
            className="inline text-gold"
            label={t("astroVerified")}
          />
        </h1>
        <div className="mt-2 flex min-h-9 items-center justify-center gap-2.5">
          <FollowerCount
            astrologerId={p.id}
            initial={followers}
            className="text-white/80"
          />
          <FollowButton pandit={p} onDark />
        </div>
        {p.skills.length > 0 && (
          <p className="t-caption mt-2 text-gold">
            {p.skills.map((name) => t("specialty", { name })).join(" • ")}
          </p>
        )}
        {p.languages.length > 0 && (
          <p className="t-caption-small mt-0.5 text-white/75">
            {p.languages.map((name) => t("languageName", { name })).join(", ")}
          </p>
        )}
        <dl className="mx-auto mt-4 flex max-w-xl divide-x divide-gold-soft rounded-control border border-gold-soft bg-white/[0.07] py-3">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-1 flex-col-reverse px-1">
              <dt className="t-caption-small text-white/70">{label}</dt>
              <dd className="t-card-title text-gold">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </BrandHeader>
  );
}

export function ServiceCard({
  s,
  onOpen,
  disabled,
}: {
  s: PanditService;
  onOpen: () => void;
  disabled?: boolean;
}) {
  const t = useTranslations();
  const tag = [
    t("serviceKindName", { kind: s.kind }),
    s.durationMinutes && t("panditMinutes", { minutes: s.durationMinutes }),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={disabled}
      className="pressable flex h-full w-full items-start gap-3.5 rounded-control border border-gold-soft bg-night-card p-4 text-left text-white"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full border border-gold-soft bg-white/[0.06] text-gold">
        <Icon name={SERVICE_ICONS[s.kind]} size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-serif text-[15px] font-semibold tracking-[0.8px] uppercase">
          {s.title}
        </span>
        {s.description && (
          <span className="t-caption-small mt-1 block text-white/75">
            {s.description}
          </span>
        )}
        <span className="mt-3 flex items-center justify-between gap-2.5">
          <span className="t-caption-small truncate rounded-pill border border-gold-deep bg-white/[0.04] px-3 py-1 font-semibold text-gold">
            {tag}
          </span>
          {s.pricePaise !== null && (
            <span className="t-section text-gold">
              {formatMoney(s.pricePaise)}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}

/** A listed pandit: photo, details, and the services they offer. */
export function PanditProfile({
  initial,
  services,
  followers,
}: {
  initial: Astrologer;
  services: PanditService[];
  followers?: number;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const start = useStartChat();
  const [open, setOpen] = useState<PanditService | null>(null);
  const live = useAstrologers().data;
  const p = live ? live.find((a) => a.id === initial.id) : initial;
  if (!p) {
    return (
      <EmptyView title={t("panditNotFound")} message={t("panditNotFoundBody")} />
    );
  }
  const online = p.status === "online";
  const isPuja = open?.kind === "puja";
  return (
    <div className="pb-28 md:pb-16">
      <Hero p={p} followers={followers} />
      <div className="page mt-7 gap-8 lg:grid lg:grid-cols-[1fr_340px] lg:items-start">
        <div>
          {p.bio.trim() && (
            <section className="mb-7">
              <SectionHeader title={t("panditAbout")} />
              <p className="t-body mt-3.5 whitespace-pre-line">{p.bio.trim()}</p>
            </section>
          )}
          <section>
            <SectionHeader
              eyebrow={t("panditServicesEyebrow")}
              title={t("panditServices")}
            />
            <div className="mt-3.5">
              {services.length ? (
                <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {services.map((s, i) => (
                    <li key={i}>
                      <Enter index={i} className="h-full">
                        <ServiceCard s={s} onOpen={() => setOpen(s)} />
                      </Enter>
                    </li>
                  ))}
                </ul>
              ) : (
                <AppCard>
                  <EmptyView
                    title={t("panditNoServices")}
                    message={t("panditNoServicesBody")}
                  />
                </AppCard>
              )}
            </div>
          </section>
        </div>
        <aside className="md:mt-7 lg:sticky lg:top-24 lg:mt-0">
          <ActionBar>
            <div className="flex-1">
              <p className="t-caption-small text-text-secondary">
                {t("panditChatRate")}
              </p>
              <p className="t-price text-accent">
                {perMinute(p.chatRatePaise, lang)}
              </p>
            </div>
            <div className="flex-1">
              <ChatButton pandit={p} />
            </div>
          </ActionBar>
        </aside>
      </div>

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? open.title || t("serviceKindName", { kind: open.kind }) : ""}
      >
        {open?.description && <p className="t-body">{open.description}</p>}
        <p className="t-caption my-4 text-text-secondary">
          {isPuja
            ? t("servicePoojaBody", { name: p.name })
            : online
              ? t("serviceViaChat", { name: p.name })
              : t("serviceOffline", { name: p.name })}
        </p>
        {isPuja ? (
          <PrimaryButton
            icon="temple_hindu_outlined"
            label={t("serviceSeePoojas")}
            href={`/pooja?pandit=${p.id}`}
          />
        ) : (
          <PrimaryButton
            icon="chat_bubble_outline_rounded"
            label={t("serviceChatNow")}
            disabled={!online}
            onClick={() => {
              setOpen(null);
              start(p);
            }}
          />
        )}
      </Sheet>
      <StartChatSheet />
    </div>
  );
}
