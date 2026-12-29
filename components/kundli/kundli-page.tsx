"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { TopBar } from "@/components/layout/top-bar";
import { pickProfile, useActiveProfile, useBirthProfiles } from "@/components/session/profiles";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/buttons";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { EmptyView, QueryView } from "@/components/ui/states";
import { UnderlineTabs } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { expectPerson } from "@/lib/added-person";
import type { BirthProfile } from "@/lib/birth-profiles";
import { formatDob, formatTob } from "@/lib/dates";
import { LIFE_TOPICS } from "@/lib/kundli";
import { reportName } from "@/lib/report-name";

import { PersonList } from "./person-list";
import { KundliReport, usePrintReport } from "./report";
import {
  AshtakvargaTab,
  BasicTab,
  BhavaTab,
  ChartsTab,
  DashaTab,
  DoshaTab,
  FriendshipTab,
  PlanetsTab,
  TransitTab,
} from "./tabs";
import { useKundli } from "./use-kundli";

/** The zodiac wheel turning while something is worked out. */
export function WheelLoading({ message }: { message: string }) {
  return (
    <div role="status" className="flex flex-col items-center px-5 py-16 text-center">
      <Image
        src="/images/zodiac_wheel.webp"
        alt=""
        width={150}
        height={150}
        className="animate-spin-slow"
      />
      <p className="t-caption mt-4 text-text-secondary">{message}</p>
    </div>
  );
}

function ProfileStrip({ profile, people }: { profile: BirthProfile; people: BirthProfile[] }) {
  const t = useTranslations();
  const lang = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative flex items-center gap-3 overflow-hidden rounded-card border border-border py-3 pr-2 pl-3.5 shadow-soft md:py-5 md:pr-5 md:pl-6">
      <Image
        src="/images/horoscope_hero.webp"
        alt=""
        fill
        priority
        sizes="(min-width: 1200px) 1160px, 100vw"
        className="object-cover object-right"
      />
      <span className="relative flex rounded-full border-2 border-surface shadow-soft">
        <Avatar size={48} />
      </span>
      <div className="relative min-w-0 flex-1">
        <h2 className="t-section truncate text-text-primary">{profile.name}</h2>
        <p className="t-caption-small line-clamp-2 text-text-secondary">
          {`${formatDob(profile.dob, lang)} · ${formatTob(profile.tob, lang)} · ${profile.placeName}`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="t-button-small relative min-h-11 shrink-0 rounded-pill bg-surface px-3.5 text-accent shadow-soft hover:bg-accent-tint"
      >
        {t("kundliChange")}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("matchChoose")}>
        <PersonList
          people={people}
          selectedId={profile.id}
          onPick={(p) => {
            pickProfile(p.id);
            setOpen(false);
          }}
          addLabel={t("birthAddTitle")}
          addNext="/kundli"
          onAdd={() => expectPerson("/kundli", (p) => pickProfile(p.id))}
        />
      </Sheet>
    </div>
  );
}

/** Readings about parts of life. */
function LifeTopics() {
  const t = useTranslations();
  return (
    <ul className="rail -mx-5 gap-2.5 px-5 py-1 md:mx-0 md:px-0">
      {LIFE_TOPICS.map(({ name, icon }) => (
        <li key={name} className="md:flex-1">
          <Link
            href={`/kundli/reading/${name}`}
            className="pressable flex h-[72px] w-[92px] flex-col items-center justify-center rounded-2xl border border-gold-soft bg-surface px-1.5 shadow-soft md:w-full"
          >
            <Icon name={icon} className="text-accent" />
            <span className="t-caption-small mt-1 max-w-full truncate font-semibold text-text-primary">
              {t("lifeTopic", { topic: name })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const TABS = [
  "kundliTabBasic", "kundliTabCharts", "kundliTabPlanets", "kundliTabDasha",
  "kundliTabDosha", "kundliTabBhava", "kundliTabAshtak", "kundliTabFriendship",
  "kundliTabTransit",
] as const;

export function KundliPage() {
  const t = useTranslations();
  const [tab, setTab] = useState(1);
  const profiles = useBirthProfiles();
  const profile = useActiveProfile();
  const kundli = useKundli(profile?.id);
  const { print, ready, ui } = usePrintReport();
  return (
    <>
      <TopBar
        title={t("navKundli")}
        actions={
          <IconButton
            icon="download_outlined"
            label={t("kundliDownloadPdf")}
            disabled={!ready || !profile || !kundli.data}
            onClick={() =>
              profile &&
              kundli.data &&
              print(
                reportName("Kundli", profile.name),
                <KundliReport profile={profile} kundli={kundli.data} />,
              )
            }
          />
        }
      />
      <div className="page pt-1 pb-12">
        <QueryView query={profiles}>
          {(people) =>
            !profile ? (
              <EmptyView
                title={t("kundliNoProfile")}
                actionLabel={t("birthAddTitle")}
                actionHref="/birth-profiles/new?next=/kundli"
              />
            ) : (
              <>
                <ProfileStrip profile={profile} people={people} />
                <div className="mt-2.5">
                  <LifeTopics />
                </div>
                <div className="-mx-5 mt-1.5 md:mx-0">
                  <UnderlineTabs
                    scrollable
                    label={t("navKundli")}
                    panelId="kundli-panel"
                    labels={TABS.map((k) => t(k))}
                    selectedIndex={tab}
                    onChange={setTab}
                  />
                </div>
                <div id="kundli-panel" role="tabpanel" aria-label={t(TABS[tab]!)} className="pt-5">
                  <QueryView
                    query={kundli}
                    loading={<WheelLoading message={t("preparingHeading")} />}
                  >
                    {(k) => (
                      <div key={`${profile.id} ${tab}`} className="space-y-3.5">
                        {k.chart.isSample && <StatusBanner message={t("kundliSample")} />}
                        <Enter>
                          {
                            [
                              <BasicTab key={0} profile={profile} chart={k.chart} />,
                              <ChartsTab
                                key={1}
                                chart={k.chart}
                                askHref={`/ai-astrologer?profile=${profile.id}`}
                              />,
                              <PlanetsTab key={2} chart={k.chart} />,
                              <DashaTab key={3} dasha={k.dasha} />,
                              <DoshaTab key={4} chart={k.chart} />,
                              <BhavaTab key={5} chart={k.chart} />,
                              <AshtakvargaTab key={6} chart={k.chart} />,
                              <FriendshipTab key={7} chart={k.chart} />,
                              <TransitTab key={8} kundli={k} />,
                            ][tab]
                          }
                        </Enter>
                      </div>
                    )}
                  </QueryView>
                </div>
              </>
            )
          }
        </QueryView>
      </div>
      {ui}
    </>
  );
}
