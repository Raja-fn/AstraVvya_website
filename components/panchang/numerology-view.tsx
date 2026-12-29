"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { useActiveProfile } from "@/components/session/profiles";
import { SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Enter } from "@/components/ui/enter";
import { AppTextField } from "@/components/ui/fields";
import { EARLIEST_DOB } from "@/lib/birth-profiles";
import { weekdayName } from "@/lib/dates";
import {
  bhagyank,
  moolank,
  naamank,
  numberDay,
  numberPlanet,
} from "@/lib/numerology";
import { useToday } from "@/lib/use-now";

function NumberCard({
  title,
  about,
  number,
}: {
  title: string;
  about: string;
  number: number;
}) {
  const t = useTranslations();
  const lang = useLocale();
  return (
    <AppCard className="flex h-full items-start gap-3.5">
      <span className="t-screen-title grid size-14 shrink-0 place-items-center rounded-2xl bg-header-gradient text-gold">
        {number}
      </span>
      <div>
        <h2 className="t-card-title text-text-primary">{title}</h2>
        <p className="t-caption-small text-text-secondary">{about}</p>
        <p className="t-body mt-1.5">
          {t("numerologyTrait", { n: `n${number}` })}
        </p>
        <p className="t-caption-small mt-1.5 text-accent">
          {t("numerologyRuler", {
            planet: t("planetName", { planet: numberPlanet(number) }),
            day: weekdayName(numberDay(number), lang),
          })}
        </p>
      </div>
    </AppCard>
  );
}

/** Numbers from a birth date and a name, worked out in the browser. */
export function NumerologyView({ today: rendered }: { today: string }) {
  const t = useTranslations();
  const today = useToday(rendered);
  const profile = useActiveProfile();
  // Starts from the active person's details until something is typed.
  const [typedName, setName] = useState<string | null>(null);
  const [typedDob, setDob] = useState<string | null>(null);
  const name = typedName ?? profile?.name ?? "";
  const dob = typedDob ?? profile?.dob ?? "";
  const hasDob =
    /^\d{4}-\d{2}-\d{2}$/.test(dob) && dob >= EARLIEST_DOB && dob <= today;
  const nameNumber = naamank(name);
  return (
    <div className="page max-w-[1000px] pt-2 pb-16">
      <p className="t-caption text-text-secondary">{t("numerologyIntro")}</p>
      <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <AppTextField
          label={t("numerologyName")}
          value={name}
          autoComplete="name"
          onChange={(e) => setName(e.target.value)}
        />
        <AppTextField
          type="date"
          label={t("numerologyPickDob")}
          value={dob}
          min={EARLIEST_DOB}
          max={today}
          onChange={(e) => setDob(e.target.value)}
        />
      </div>
      <div className="mt-5 grid grid-cols-1 gap-3.5 lg:grid-cols-3" aria-live="polite">
        {hasDob && (
          <>
            <Enter>
              <NumberCard
                title={t("numerologyMoolank")}
                about={t("numerologyMoolankAbout")}
                number={moolank(dob)}
              />
            </Enter>
            <Enter index={1}>
              <NumberCard
                title={t("numerologyBhagyank")}
                about={t("numerologyBhagyankAbout")}
                number={bhagyank(dob)}
              />
            </Enter>
          </>
        )}
        {nameNumber !== null && (
          <Enter index={2}>
            <NumberCard
              title={t("numerologyNaamank")}
              about={t("numerologyNaamankAbout")}
              number={nameNumber}
            />
          </Enter>
        )}
      </div>
      <SecondaryButton
        className="mt-5"
        tone="accent"
        label={t("numerologyAskPandit")}
        href="/chat"
      />
    </div>
  );
}
