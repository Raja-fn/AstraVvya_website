"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AppCard } from "@/components/ui/card";
import { EmptyView } from "@/components/ui/states";
import { signKey } from "@/lib/horoscope";
import { formatDegree, type Planet, type PlanetPosition } from "@/lib/kundli";
import { nakshatraName } from "@/lib/nakshatra";

/** Names of planets, signs and nakshatras in the reader's language. */
export function useNames() {
  const t = useTranslations();
  const lang = useLocale();
  const sign = (n: number) => t(signKey(n));
  return {
    planet: (planet: Planet) => t("planetName", { planet }),
    abbr: (planet: Planet) => t("planetAbbr", { planet }),
    sign,
    /** With a question mark when the sign isn't certain. */
    signOf: (p: PlanetPosition) => sign(p.sign) + (p.uncertain ? "?" : ""),
    nakshatra: (name: string | null) => (name ? nakshatraName(name, lang) : "–"),
    degree: (d: number | null) => (d === null ? "–" : formatDegree(d)),
    /** "Libra 7°30'" */
    signDegree: (longitude: number) => {
      const s = Math.floor(longitude / 30);
      return `${sign(s + 1)} ${formatDegree(longitude - s * 30)}`;
    },
  };
}

/** Explains what's hidden when the birth time is unknown. */
export function TimeNeeded({ what }: { what: string }) {
  const t = useTranslations();
  return (
    <AppCard>
      <EmptyView
        title={t("kundliTimeNeeded")}
        message={t("kundliTimeNeededBody", { what })}
      />
    </AppCard>
  );
}

/** Only for a chart made without a birth time. */
export function UncertainNote({ show }: { show: boolean }) {
  const t = useTranslations();
  if (!show) return null;
  return <p className="t-caption-small text-text-secondary">{t("kundliUncertain")}</p>;
}

/** A card of labels with their values. */
export function Facts({
  title,
  facts,
  note,
}: {
  title: string;
  facts: [string, string][];
  note?: string;
}) {
  return (
    <AppCard>
      <h2 className="t-card-title mb-2 text-text-primary">{title}</h2>
      <dl>
        {facts.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[2fr_3fr] gap-3 py-1">
            <dt className="t-caption text-text-secondary">{label}</dt>
            <dd className="t-body-strong min-w-0 break-words text-text-primary">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="t-caption-small mt-2 text-text-secondary">{note}</p>}
    </AppCard>
  );
}

/** A card holding a simple table. The first column is drawn bold. */
export function KundliTable({
  title,
  note,
  header,
  rows,
  highlight,
  tight = false,
}: {
  title?: string;
  note?: string;
  header: string[];
  rows: ReactNode[][];
  /** Rows to tint, by index. */
  highlight?: (row: number) => boolean;
  /** Many narrow number columns. */
  tight?: boolean;
}) {
  const cell = `t-caption-small py-2.5 align-top ${tight ? "px-1 not-first:text-center first:pl-3 md:px-2" : "px-1.5 first:pl-3.5 md:px-3"}`;
  return (
    <AppCard padded={false}>
      {(title || note) && (
        <div className="px-3.5 pt-3 pb-2.5">
          {title && <h2 className="t-card-title text-text-primary">{title}</h2>}
          {note && <p className="t-caption-small mt-0.5 text-text-secondary">{note}</p>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-table-header">
              {header.map((h, i) => (
                <th key={i} scope="col" className={`${cell} font-semibold! text-text-primary`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((cells, r) => (
              <tr
                key={r}
                className={`border-t border-divider ${highlight?.(r) ? "bg-accent/10" : ""}`}
              >
                {cells.map((c, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className={`${cell} font-semibold! text-text-primary`}>
                      {c}
                    </th>
                  ) : (
                    <td key={i} className={`${cell} text-text-body`}>
                      {c}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppCard>
  );
}
