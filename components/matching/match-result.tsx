"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useSearchParams } from "next/navigation";

import { MatchReport, usePrintReport } from "@/components/kundli/report";
import { TopBar } from "@/components/layout/top-bar";
import { useUserId } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { StatusBanner } from "@/components/ui/misc";
import { EmptyView, LoadingView, QueryView } from "@/components/ui/states";
import { isUuid } from "@/lib/consultations";
import { signKey } from "@/lib/horoscope";
import {
  fetchMatch,
  formatPoints,
  type MatchPerson,
  type MatchResult,
  type Verdict,
} from "@/lib/matching";
import { nakshatraName } from "@/lib/nakshatra";
import { reportName } from "@/lib/report-name";
import { useQuery } from "@/lib/use-query";

function Person({ role, person }: { role: "groom" | "bride"; person: MatchPerson }) {
  const t = useTranslations();
  const lang = useLocale();
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center px-1 text-center">
      <span className="flex rounded-full border-[3px] border-surface shadow-soft">
        <Avatar size={52} />
      </span>
      <p className="t-eyebrow mt-2 text-text-secondary">{t("matchRole", { role })}</p>
      <h2 className="line-clamp-2 max-w-full font-serif text-[17px] leading-tight font-semibold break-words text-text-primary">
        {person.name}
      </h2>
      <p className="t-caption-small mt-1 text-text-secondary">
        {`${t(signKey(person.moonSign))} · ${nakshatraName(person.nakshatra, lang)}`}
      </p>
    </div>
  );
}

function ScoreRing({ total, max }: { total: number; max: number }) {
  const t = useTranslations();
  const points = formatPoints(total);
  const around = 2 * Math.PI * 40;
  return (
    <div
      role="img"
      aria-label={t("matchScoreLabel", { points, max })}
      className="relative size-24 shrink-0"
    >
      <svg viewBox="0 0 96 96" className="-rotate-90" aria-hidden>
        <circle cx="48" cy="48" r="40" fill="none" strokeWidth="9" className="stroke-surface-muted" />
        <circle
          cx="48"
          cy="48"
          r="40"
          fill="none"
          strokeWidth="9"
          strokeLinecap={total > 0 ? "round" : "butt"}
          strokeDasharray={`${(total / max) * around} ${around}`}
          className="stroke-accent-bright"
        />
      </svg>
      <div aria-hidden className="absolute inset-0 grid place-content-center text-center">
        <span className="font-serif text-[24px] leading-none font-semibold text-text-primary">
          {points}
        </span>
        <span className="t-caption-small text-text-secondary">/ {max}</span>
      </div>
    </div>
  );
}

const LOOK: Record<Verdict, string> = {
  good: "border-success/30 bg-success-soft text-success",
  average: "border-warning-text/30 bg-warning-bg text-warning-text",
  notRecommended: "border-danger/30 bg-danger/8 text-danger",
};

function Result({ result }: { result: MatchResult }) {
  const t = useTranslations();
  const { print, ready, ui } = usePrintReport();
  const { groom, bride, score } = result;
  return (
    <div className="space-y-3.5">
      {score.isSample && <StatusBanner message={t("matchSample")} />}
      <div className="rounded-card border border-border bg-gradient-to-b from-tile-pink to-surface px-2 py-[18px] text-center shadow-soft">
        <Image
          src="/images/ic_matching.png"
          alt=""
          width={44}
          height={44}
          className="mx-auto mb-2"
        />
        <div className="flex items-start">
          <Person role="groom" person={groom} />
          <ScoreRing total={score.total} max={score.max} />
          <Person role="bride" person={bride} />
        </div>
        <p
          className={`t-body-strong mx-auto mt-3.5 w-fit rounded-pill border px-3.5 py-1.5 ${LOOK[score.verdict]}`}
        >
          {t("matchVerdict", { verdict: score.verdict })}
        </p>
        <p className="t-body mt-2 px-3">
          {t("matchVerdictSummary", { verdict: score.verdict })}
        </p>
      </div>
      <AppCard padded={false}>
        <table className="t-body w-full text-left [&_:is(td,th)]:px-3 [&_:is(td,th)]:py-2.5">
          <thead>
            <tr className="t-label bg-table-header text-text-primary">
              <th scope="col">{t("matchKoota")}</th>
              <th scope="col">{t("matchArea")}</th>
              <th scope="col" className="text-right">
                {t("matchPoints")}
              </th>
            </tr>
          </thead>
          <tbody>
            {score.kootas.map((k) => (
              <tr
                key={k.koota}
                className={`border-t border-divider ${k.points === 0 ? "text-danger" : ""}`}
              >
                <th scope="row" className="font-normal">
                  {t("kootaName", { koota: k.koota })}
                </th>
                <td>{t("kootaArea", { koota: k.koota })}</td>
                <td className="text-right whitespace-nowrap">
                  {`${formatPoints(k.points)} / ${k.max}`}
                </td>
              </tr>
            ))}
            <tr className="t-body-strong border-t border-divider text-text-primary">
              <th scope="row">{t("matchTotal")}</th>
              <td />
              <td className="text-right whitespace-nowrap">
                {`${formatPoints(score.total)} / ${score.max}`}
              </td>
            </tr>
          </tbody>
        </table>
      </AppCard>
      <p className="t-caption-small text-text-secondary">{t("matchDisclaimer")}</p>
      <SecondaryButton
        icon="download_outlined"
        label={t("pdfDownload")}
        disabled={!ready}
        onClick={() =>
          print(
            reportName("Matching", `${groom.name} ${bride.name}`),
            <MatchReport result={result} />,
          )
        }
      />
      <PrimaryButton
        label={t("matchAskAstrologer")}
        trailingIcon="arrow_forward_rounded"
        href="/chat"
      />
      {ui}
    </div>
  );
}

/** Compares the two people in the address: ?groom=<id>&bride=<id>. */
export function MatchResultPage() {
  const t = useTranslations();
  const userId = useUserId();
  const params = useSearchParams();
  const [groom, bride] = [params.get("groom") ?? "", params.get("bride") ?? ""];
  const valid = isUuid(groom) && isUuid(bride);
  // Every run saves a match, so it isn't repeated while the tab is open.
  const match = useQuery(
    userId && valid ? `match:${groom}:${bride}` : null,
    () => fetchMatch(groom, bride),
    undefined,
    Infinity,
  );
  return (
    <>
      <TopBar title={t("matchResultTitle")} narrow backTo="/matching" />
      <div className="page-narrow pt-2 pb-12">
        {valid ? (
          <QueryView query={match} loading={<LoadingView message={t("matchComparing")} />}>
            {(r) => <Result result={r} />}
          </QueryView>
        ) : (
          <EmptyView
            title={t("matchHeading")}
            actionLabel={t("matchTitle")}
            actionHref="/matching"
          />
        )}
      </div>
    </>
  );
}
