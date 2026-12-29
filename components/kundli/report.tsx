"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { usePremium } from "@/components/home/use-home";
import { BrandLogo } from "@/components/ui/brand-logo";
import { ConfirmSheet } from "@/components/ui/sheet";
import { useRouter } from "@/i18n/navigation";
import type { BirthProfile } from "@/lib/birth-profiles";
import { formatDob, formatTob, istToday } from "@/lib/dates";
import { signKey } from "@/lib/horoscope";
import { formatDegree, PLANETS, type Kundli, type Planet } from "@/lib/kundli";
import {
  formatPoints,
  KOOTA_LABELS,
  VERDICT_LABELS,
  type MatchPerson,
  type MatchResult,
} from "@/lib/matching";

import { ChartDrawing } from "./chart";

/**
 * Opens the browser's print window, where a report can be saved as a PDF.
 * Reports are part of Premium; others are offered it instead.
 */
export function usePrintReport() {
  const t = useTranslations();
  const router = useRouter();
  const premium = usePremium();
  const [offer, setOffer] = useState(false);
  const [report, setReport] = useState<{ name: string; page: ReactNode } | null>(null);

  useEffect(() => {
    if (!report) return;
    const title = document.title;
    // Browsers suggest the page's title as the file name.
    document.title = report.name;
    let timer: ReturnType<typeof setTimeout>;
    const printed = () => {
      document.title = title;
      // Some phones take the picture of the page after this event.
      timer = setTimeout(() => setReport(null), 1000);
    };
    window.addEventListener("afterprint", printed, { once: true });
    window.print();
    return () => {
      clearTimeout(timer);
      window.removeEventListener("afterprint", printed);
      document.title = title;
    };
  }, [report]);

  const active = premium.data?.active;
  const print = useCallback(
    (name: string, page: ReactNode) => (active ? setReport({ name, page }) : setOffer(true)),
    [active],
  );
  return {
    print,
    ready: premium.data !== undefined || !!premium.error,
    ui: (
      <>
        <ConfirmSheet
          open={offer}
          title={t("premiumPdfTitle")}
          body={t("pdfNeedsPremium")}
          confirmLabel={t("premiumGet")}
          onConfirm={() => router.push("/get-premium")}
          onClose={() => setOffer(false)}
        />
        {report &&
          createPortal(
            <div className="print-report" lang="en">
              {report.page}
            </div>,
            document.body,
          )}
      </>
    ),
  };
}

/* Reports are in English for now, as in the app. */

const signName = (sign: number) => signKey(sign).slice(4);
const ENGLISH = Object.fromEntries(
  Object.values(PLANETS).map((p) => [p, p[0]!.toUpperCase() + p.slice(1)]),
) as Record<Planet, string>;
const ABBR = {
  asc: "Asc",
  ...Object.fromEntries(Object.entries(PLANETS).map(([short, p]) => [p, short])),
} as Record<"asc" | Planet, string>;

function ReportPage({
  kind,
  title,
  lines,
  isSample,
  children,
}: {
  kind: string;
  title: string;
  lines: string[];
  isSample: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <header>
        <BrandLogo size={26} />
        <b>AstraVvya</b>
        <span>{kind}</span>
      </header>
      <h1>{title}</h1>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
      {isSample && (
        <p className="notice">
          Sample data for testing. This report is not calculated from these birth details.
        </p>
      )}
      {children}
      <footer>Made with AstraVvya. Astrology offers guidance, not certainty.</footer>
    </>
  );
}

function ReportTable({
  headers,
  rows,
  look,
}: {
  headers: string[];
  rows: string[][];
  look?: (row: number) => string | undefined;
}) {
  return (
    <table>
      <thead>
        <tr>
          {headers.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, r) => (
          <tr key={r} className={look?.(r)}>
            {cells.map((c, i) => (
              <td key={i}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function KundliReport({ profile, kundli }: { profile: BirthProfile; kundli: Kundli }) {
  const { chart, dasha } = kundli;
  const asc = chart.ascendant;
  const today = istToday();
  const now = dasha?.findIndex((d) => d.start <= today && today < d.end) ?? -1;
  const legend = [
    chart.planets.some((p) => p.retrograde) && "(R) retrograde.",
    chart.planets.some((p) => p.uncertain) &&
      "? the sign may differ because the birth time is not known.",
  ].filter(Boolean);
  return (
    <ReportPage
      kind="Kundli report"
      title={profile.name}
      lines={[
        `Born ${formatDob(profile.dob, "en")}, ${formatTob(profile.tob, "en")}`,
        profile.placeName,
      ]}
      isSample={chart.isSample}
    >
      <h2>Lagna chart (North Indian)</h2>
      {asc ? (
        <>
          <ChartDrawing chart={chart} style="north" names={ABBR} label="Lagna chart" />
          <p>
            Ascendant (Lagna):{" "}
            {[
              signName(asc.sign),
              asc.degree !== null && formatDegree(asc.degree),
              asc.nakshatra && asc.nakshatra + (asc.pada === null ? "" : ` pada ${asc.pada}`),
            ]
              .filter(Boolean)
              .join(", ")}
          </p>
        </>
      ) : (
        <p>The Lagna chart, houses and dasha need an exact birth time.</p>
      )}
      <h2>Planets</h2>
      <ReportTable
        headers={["Planet", "Sign", "Degree", "Nakshatra", "House"]}
        rows={chart.planets.map((p) => [
          ENGLISH[p.planet] + (p.retrograde ? " (R)" : ""),
          signName(p.sign) + (p.uncertain ? "?" : ""),
          p.degree === null ? "-" : formatDegree(p.degree),
          p.nakshatra ? p.nakshatra + (p.pada === null ? "" : ` (${p.pada})`) : "-",
          String(p.house ?? "-"),
        ])}
      />
      {legend.length > 0 && <small>{legend.join("  ")}</small>}
      <h2>Vimshottari dasha</h2>
      {dasha ? (
        <ReportTable
          headers={["Mahadasha", "From", "To"]}
          rows={dasha.map((d, i) => [
            ENGLISH[d.lord] + (i === now ? "  (current)" : ""),
            formatDob(d.start, "en"),
            formatDob(d.end, "en"),
          ])}
          look={(i) => (i === now ? "lit" : undefined)}
        />
      ) : (
        <p>The dasha needs an exact birth time.</p>
      )}
      <h2>Doshas</h2>
      <ReportTable
        headers={["Dosha", "Result"]}
        rows={chart.doshas.map((d) => [
          d.type === "mangal" ? "Mangal dosha" : "Kaal Sarp dosha",
          { present: "Present", absent: "Not present", unknown: "Needs the birth time" }[d.status],
        ])}
      />
    </ReportPage>
  );
}

export function MatchReport({ result: { groom, bride, score } }: { result: MatchResult }) {
  const person = (role: string, p: MatchPerson) => (
    <div>
      <small>{role}</small>
      <b>{p.name}</b>
      <span>{`${signName(p.moonSign)} Moon · ${p.nakshatra}`}</span>
    </div>
  );
  const verdict = VERDICT_LABELS[score.verdict];
  return (
    <ReportPage
      kind="Kundli matching report"
      title={`${groom.name} and ${bride.name}`}
      lines={["Ashtakoota (36-point) matching"]}
      isSample={score.isSample}
    >
      <section>
        {person("Groom", groom)}
        <div>
          <strong>{formatPoints(score.total)}</strong>
          <small>out of {score.max}</small>
          <b>{verdict.label}</b>
        </div>
        {person("Bride", bride)}
      </section>
      <p>{verdict.summary}</p>
      <h2>Ashtakoota</h2>
      <ReportTable
        headers={["Koota", "Area of life", "Points"]}
        rows={[
          ...score.kootas.map((k) => [
            ...KOOTA_LABELS[k.koota],
            `${formatPoints(k.points)} / ${k.max}`,
          ]),
          ["Total", "", `${formatPoints(score.total)} / ${score.max}`],
        ]}
        look={(i) =>
          i === score.kootas.length ? "total" : score.kootas[i]!.points === 0 ? "zero" : undefined
        }
      />
      <p>
        Traditions differ on some points, and this score doesn&apos;t apply any exceptions.
        It&apos;s for guidance only. Prepared on {formatDob(istToday(), "en")}.
      </p>
    </ReportPage>
  );
}

