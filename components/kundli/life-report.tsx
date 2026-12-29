"use client";

import { useLocale, useTranslations } from "next-intl";

import { TopBar } from "@/components/layout/top-bar";
import { useActiveProfile, useBirthProfiles } from "@/components/session/profiles";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { EmptyView, QueryView } from "@/components/ui/states";
import { fetchLifeReport, LIFE_TOPICS, type LifeTopic } from "@/lib/kundli";
import { useQuery } from "@/lib/use-query";

import { WheelLoading } from "./kundli-page";

/** A reading about one part of life, for the person picked on the Kundli. */
export function LifeReportPage({ topic }: { topic: LifeTopic }) {
  const t = useTranslations();
  const lang = useLocale();
  const profiles = useBirthProfiles();
  const profile = useActiveProfile();
  const report = useQuery(
    profile ? `life:${profile.id}:${topic}:${lang}` : null,
    () => fetchLifeReport(profile!.id, topic, lang),
    undefined,
    Infinity,
  );
  const icon = LIFE_TOPICS.find((x) => x.name === topic)!.icon;
  return (
    <>
      <TopBar narrow title={t("lifeTopicTitle", { topic })} backTo="/kundli" />
      <div className="page-narrow pt-2 pb-12">
        <QueryView query={profiles}>
          {() =>
            !profile ? (
              <EmptyView title={t("kundliNoProfile")} />
            ) : (
              <QueryView
                query={report}
                loading={<WheelLoading message={t("lifeReportWriting", { name: profile.name })} />}
              >
                {(r) => (
                  <div className="space-y-3.5">
                    {r.isSample && <StatusBanner message={t("kundliSample")} />}
                    <Enter className="flex gap-3 rounded-card bg-header-gradient p-[18px] text-white shadow-card">
                      <Icon name={icon} size={32} className="text-gold" />
                      <p className="t-body">{r.summary}</p>
                    </Enter>
                    {r.sections.map((s, i) => (
                      <Enter key={i} index={i + 1}>
                        <AppCard>
                          <h2 className="t-card-title text-text-primary">{s.heading}</h2>
                          <p className="t-body mt-1.5 whitespace-pre-line">{s.body}</p>
                        </AppCard>
                      </Enter>
                    ))}
                    {r.remedies.length > 0 && (
                      <Enter index={r.sections.length + 1}>
                        <AppCard>
                          <h2 className="t-card-title text-text-primary">{t("lifeRemedies")}</h2>
                          <ul className="mt-1.5 list-disc space-y-1 pl-5">
                            {r.remedies.map((x, i) => (
                              <li key={i} className="t-body">
                                {x}
                              </li>
                            ))}
                          </ul>
                        </AppCard>
                      </Enter>
                    )}
                    <p className="t-caption-small text-text-secondary">{t("lifeDisclaimer")}</p>
                    <PrimaryButton label={t("lifeTalkToPandit")} href="/chat" />
                    <SecondaryButton tone="accent" label={t("lifeAskAi")} href="/ai-astrologer" />
                  </div>
                )}
              </QueryView>
            )
          }
        </QueryView>
      </div>
    </>
  );
}
