"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppChip } from "@/components/ui/chips";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { EmptyView } from "@/components/ui/states";
import type { BirthProfile } from "@/lib/birth-profiles";
import { formatDob, formatTob, istToday, weekdayName } from "@/lib/dates";
import { moonSignOf, planetIn, type DashaPeriod, type Kundli, type KundliChart } from "@/lib/kundli";
import { isShuklaPaksha, tithiKey, YOGAS } from "@/lib/panchang";
import {
  ascendantLongitude,
  ashtakvarga,
  atmakaraka,
  avkahada,
  bhavas,
  birthPanchang,
  chalitHouse,
  CHART_CHOICES,
  chartFor,
  CONTRIBUTORS,
  favourable,
  friendships,
  ghatak,
  kpLords,
  NAKSHATRAS,
  planetLongitude,
  prastara,
  RELATIONS,
  SEVEN,
  type ChartChoice,
  type Seven,
} from "@/lib/vedic";

import { KundliChartView, type ChartStyle } from "./chart";
import { Facts, KundliTable, TimeNeeded, UncertainNote, useNames } from "./parts";

const STACK = "space-y-3.5";

export function BasicTab({ profile, chart }: { profile: BirthProfile; chart: KundliChart }) {
  const t = useTranslations();
  const lang = useLocale();
  const n = useNames();
  const [moon, sun] = [planetIn(chart, "moon"), planetIn(chart, "sun")];
  const panchang = birthPanchang(chart, profile.dob);
  const avk = avkahada(chart);
  const moonSign = moonSignOf(chart);
  const lucky = moonSign && favourable(moonSign);
  const avoid = moonSign && ghatak(moonSign);
  const pada = (name: string, p: number | null) =>
    t("kundliNakshatraPada", { nakshatra: n.nakshatra(name), pada: p ?? 0 });
  const tithi = (x: number) => t("tithiName", { tithi: tithiKey(x) });

  const key: [string, string][] = [
    [
      t("kundliLagna"),
      chart.ascendant ? n.sign(chart.ascendant.sign) : t("kundliNeedsTime"),
    ],
  ];
  if (moon) {
    key.push(
      [t("kundliMoonSign"), n.signOf(moon)],
      [
        t("kundliNakshatra"),
        moon.nakshatra ? pada(moon.nakshatra, moon.pada) : t("kundliNeedsTime"),
      ],
    );
  }
  if (sun) key.push([t("kundliSunSign"), n.signOf(sun)]);
  return (
    <div className={STACK}>
      <div className="columns-1 gap-3.5 *:mb-3.5 *:break-inside-avoid lg:columns-2">
        <Facts
          title={t("kundliBirthDetails")}
          facts={[
            [t("kundliName"), profile.name],
            [t("birthGender"), t("genderName", { gender: profile.gender })],
            [t("kundliDate"), formatDob(profile.dob, lang)],
            [t("kundliTime"), formatTob(profile.tob, lang)],
            [t("kundliPlace"), profile.placeName],
            [t("kundliTimeZone"), profile.tz],
          ]}
        />
        <Facts title={t("kundliKeyPoints")} facts={key} />
        {panchang && (
          <Facts
            title={t("kundliPanchang")}
            facts={[
              [
                t("kundliTithi"),
                t("kundliTithiPaksha", {
                  tithi: tithi(panchang.tithi),
                  paksha: t("pakshaName", {
                    paksha: isShuklaPaksha(panchang.tithi) ? "shukla" : "krishna",
                  }),
                }),
              ],
              [t("kundliYoga"), t("yogaName", { yoga: YOGAS[panchang.yoga - 1]! })],
              [t("kundliKarana"), t("karanaName", { karana: panchang.karana })],
              [t("kundliNakshatra"), n.nakshatra(NAKSHATRAS[panchang.nakshatra]!)],
              [t("kundliWeekday"), weekdayName(panchang.weekday, lang)],
            ]}
          />
        )}
        {avk && (
          <Facts
            title={t("kundliAvkahada")}
            facts={[
              [t("kundliVarna"), t("varnaName", { varna: avk.varna })],
              [t("kundliVashya"), t("vashyaName", { vashya: avk.vashya })],
              [t("kundliYoni"), t("yoniName", { yoni: avk.yoni })],
              [t("kundliGana"), t("ganaName", { gana: avk.gana })],
              [t("kundliNadi"), t("nadiName", { nadi: avk.nadi })],
              [t("kundliTatva"), t("tatvaName", { tatva: avk.tatva })],
              ...(avk.paya
                ? [[t("kundliPaya"), t("payaName", { paya: avk.paya })] as [string, string]]
                : []),
              [t("kundliSignLord"), n.planet(avk.signLord)],
              [t("kundliNakshatra"), pada(NAKSHATRAS[avk.nakshatra]!, avk.pada)],
              [t("kundliNakshatraLord"), n.planet(avk.nakshatraLord)],
              [t("kundliNameLetter"), avk.syllable],
            ]}
          />
        )}
        {lucky && (
          <Facts
            title={t("kundliFavourable")}
            facts={[
              [t("kundliLuckyDay"), weekdayName(lucky.weekday, lang)],
              [t("kundliLuckyStone"), t("stoneName", { stone: lucky.stone })],
              [t("kundliLuckyNumber"), String(lucky.number)],
            ]}
            note={t("kundliFavourableNote", { planet: n.planet(lucky.lord) })}
          />
        )}
        {avoid && (
          <Facts
            title={t("kundliGhatak")}
            facts={[
              [t("kundliMonth"), t("monthName", { month: avoid.month })],
              [t("kundliTithis"), avoid.tithis.map(tithi).join(", ")],
              [t("kundliLuckyDay"), weekdayName(avoid.weekday, lang)],
              [t("kundliNakshatra"), n.nakshatra(NAKSHATRAS[avoid.nakshatra]!)],
            ]}
            note={t("kundliGhatakNote")}
          />
        )}
      </div>
      <UncertainNote show={!chart.timeKnown} />
    </div>
  );
}

export function ChartsTab({ chart, askHref }: { chart: KundliChart; askHref: string }) {
  const t = useTranslations();
  const n = useNames();
  const [style, setStyle] = useState<ChartStyle>("north");
  const [choice, setChoice] = useState<ChartChoice>("d1");
  const shown = chartFor(choice, chart);
  const ak = atmakaraka(chart);
  return (
    <div className={STACK}>
      <div
        role="group"
        aria-label={t("kundliTabCharts")}
        className="rail -mx-5 gap-2 px-5 md:mx-0 md:flex-wrap md:px-0"
      >
        {CHART_CHOICES.map((c) => (
          <AppChip
            key={c}
            label={t("chartName", { chart: c })}
            selected={choice === c}
            onClick={() => setChoice(c)}
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 lg:items-start">
        {shown ? (
          <AppCard>
            <h2 className="t-card-title text-text-primary">
              {choice === "d1" ? t("kundliLagnaChart") : t("chartName", { chart: choice })}
            </h2>
            <p className="t-caption mt-0.5 text-text-secondary">
              {t("chartAbout", { chart: choice })}
            </p>
            {ak && (choice === "karakamsha" || choice === "swamsa") && (
              <p className="t-caption-small mt-0.5 text-accent">
                {t("kundliAtmakaraka", { planet: n.planet(ak) })}
              </p>
            )}
            <div className="my-3 flex flex-wrap gap-2">
              {(["north", "south"] as const).map((s) => (
                <AppChip
                  key={s}
                  label={t(s === "north" ? "kundliNorth" : "kundliSouth")}
                  selected={style === s}
                  onClick={() => setStyle(s)}
                />
              ))}
            </div>
            <KundliChartView chart={shown} style={style} className="block w-full" />
          </AppCard>
        ) : (
          <TimeNeeded
            what={t(
              choice === "moon"
                ? "kundliWhatMoonChart"
                : choice === "d1"
                  ? "kundliWhatLagna"
                  : "kundliWhatCharts",
            )}
          />
        )}
        <div className={STACK}>
          {choice === "d1" || !shown ? (
            <KundliTable
              header={[t("kundliPlanet"), t("kundliSign"), t("kundliDegree"), t("kundliNakshatra")]}
              rows={chart.planets.map((p) => [
                n.planet(p.planet),
                n.signOf(p),
                n.degree(p.degree),
                n.nakshatra(p.nakshatra),
              ])}
            />
          ) : (
            <KundliTable
              title={t("kundliChartPlanets")}
              header={[t("kundliPlanet"), t("kundliSign"), t("kundliHouseShort")]}
              rows={shown.planets.map((p) => [n.planet(p.planet), n.signOf(p), p.house ?? "–"])}
            />
          )}
          <UncertainNote show={!chart.timeKnown} />
          <SecondaryButton tone="accent" label={t("kundliAsk")} href={askHref} />
        </div>
      </div>
    </div>
  );
}

export function PlanetsTab({ chart }: { chart: KundliChart }) {
  const t = useTranslations();
  const n = useNames();
  const asc = ascendantLongitude(chart);
  const kp = (name: string, lon: number | null) => {
    if (lon === null) return [name, "–", "–", "–"];
    const l = kpLords(lon);
    return [name, n.planet(l.sign), n.planet(l.star), n.planet(l.sub)];
  };
  return (
    <div className={STACK}>
      <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {chart.planets.map((p) => (
          <li key={p.planet}>
            <AppCard className="h-full">
              <h2 className="t-card-title text-text-primary">
                {p.retrograde
                  ? t("kundliRetrograde", { planet: n.planet(p.planet) })
                  : n.planet(p.planet)}
              </h2>
              <p className="t-body mt-1">
                {[
                  n.signOf(p),
                  p.degree !== null && n.degree(p.degree),
                  p.house !== null && t("kundliHouse", { house: p.house }),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {p.nakshatra && (
                <p className="t-caption text-text-secondary">
                  {t("kundliNakshatraPada", {
                    nakshatra: n.nakshatra(p.nakshatra),
                    pada: p.pada ?? 0,
                  })}
                </p>
              )}
            </AppCard>
          </li>
        ))}
      </ul>
      <KundliTable
        title={t("kundliKp")}
        header={[t("kundliPlanet"), t("kundliSignLord"), t("kundliStarLord"), t("kundliSubLord")]}
        rows={[
          ...(asc === null ? [] : [kp(t("kundliLagna"), asc)]),
          ...chart.planets.map((p) => kp(n.planet(p.planet), planetLongitude(p))),
        ]}
      />
      <UncertainNote show={!chart.timeKnown} />
    </div>
  );
}

export function DashaTab({ dasha }: { dasha: DashaPeriod[] | null }) {
  const t = useTranslations();
  const lang = useLocale();
  const n = useNames();
  if (!dasha) return <TimeNeeded what={t("kundliWhatDasha")} />;
  const today = istToday();
  const now = (p: DashaPeriod) => p.start <= today && today < p.end;
  const range = (p: DashaPeriod) => `${formatDob(p.start, lang)} – ${formatDob(p.end, lang)}`;
  const named = (name: string, p: DashaPeriod) => (now(p) ? t("kundliCurrent", { name }) : name);
  return (
    <div className={STACK}>
      <h2 className="t-section text-text-primary">{t("kundliVimshottari")}</h2>
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 lg:items-start">
        {dasha.map((p) => (
          <details
            key={`${p.lord} ${p.start}`}
            open={now(p)}
            className={`group rounded-card border bg-surface ${now(p) ? "border-accent shadow-glow ring-1 ring-accent" : "border-border shadow-soft"}`}
          >
            <summary className="flex list-none items-center gap-3 rounded-card px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span className="flex-1">
                <span className="t-card-title block text-text-primary">
                  {named(n.planet(p.lord), p)}
                </span>
                <span className="t-caption block text-text-secondary">{range(p)}</span>
              </span>
              <Icon
                name="expand_more"
                className="text-text-secondary transition-transform group-open:rotate-180"
              />
            </summary>
            <ul className="px-4 pb-3">
              {p.subPeriods.map((s) => (
                <li
                  key={s.start}
                  className={now(s) ? "t-body-strong py-1 text-accent" : "t-body py-1"}
                >
                  {named(`${n.planet(p.lord)} – ${n.planet(s.lord)}`, s)}
                  <br />
                  {range(s)}
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  );
}

export function DoshaTab({ chart }: { chart: KundliChart }) {
  const t = useTranslations();
  const looks = {
    present: ["kundliPresent", "text-warning-text"],
    absent: ["kundliAbsent", "text-success"],
    unknown: ["kundliNeedsTime", "text-text-secondary"],
  } as const;
  return (
    <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
      {chart.doshas.map((d) => (
        <AppCard key={d.type}>
          <h2 className="t-card-title text-text-primary">{t("doshaName", { dosha: d.type })}</h2>
          <p className={`t-body-strong mt-1 ${looks[d.status][1]}`}>{t(looks[d.status][0])}</p>
          <p className="t-caption mt-1 text-text-secondary">
            {t(d.type === "mangal" ? "kundliMangalNote" : "kundliKaalSarpNote")}
          </p>
        </AppCard>
      ))}
    </div>
  );
}

export function BhavaTab({ chart }: { chart: KundliChart }) {
  const t = useTranslations();
  const n = useNames();
  const houses = bhavas(chart);
  const asc = ascendantLongitude(chart);
  if (!houses || asc === null) return <TimeNeeded what={t("kundliWhatBhava")} />;
  const byBhava = chart.planets.map((p) => {
    const lon = planetLongitude(p);
    return lon === null ? null : chalitHouse(lon, asc);
  });
  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 lg:items-start">
      <KundliTable
        title={t("kundliBhavMadhya")}
        note={t("kundliBhavNote")}
        header={[
          t("kundliHouseShort"),
          t("kundliBhavStart"),
          t("kundliBhavMiddle"),
          t("kundliBhavEnd"),
        ]}
        rows={houses.map((b) => [
          b.house,
          n.signDegree(b.start),
          n.signDegree(b.middle),
          n.signDegree(b.end),
        ])}
      />
      <KundliTable
        title={t("kundliChalitTable")}
        header={[t("kundliPlanet"), t("kundliSignHouse"), t("kundliBhavaHouse")]}
        // Planets that change house between the two systems stand out.
        highlight={(i) => byBhava[i] !== null && byBhava[i] !== chart.planets[i]!.house}
        rows={chart.planets.map((p, i) => [
          n.planet(p.planet),
          p.house ?? "–",
          byBhava[i] ?? "–",
        ])}
      />
    </div>
  );
}

export function AshtakvargaTab({ chart }: { chart: KundliChart }) {
  const t = useTranslations();
  const n = useNames();
  const [planet, setPlanet] = useState<Seven>("sun");
  const points = ashtakvarga(chart);
  const grid = prastara(chart, planet);
  if (!points || !grid) return <TimeNeeded what={t("kundliWhatAshtak")} />;
  const signs = Array.from({ length: 12 }, (_, s) => s);
  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2 lg:items-start">
      <KundliTable
        tight
        title={t("kundliSav")}
        note={t("kundliSavNote")}
        header={[t("kundliSign"), ...SEVEN.map(n.abbr), t("kundliTotal")]}
        highlight={(i) => i + 1 === chart.ascendant!.sign}
        rows={[
          ...signs.map((s) => [
            n.sign(s + 1),
            ...SEVEN.map((p) => points.bav[p][s]),
            points.sav[s],
          ]),
          [
            t("kundliTotal"),
            ...SEVEN.map((p) => points.totals[p]),
            points.sav.reduce((a, b) => a + b, 0),
          ],
        ]}
      />
      <div className={STACK}>
        <h2 className="t-section text-text-primary">{t("kundliPrastara")}</h2>
        <div role="group" aria-label={t("kundliPrastara")} className="flex flex-wrap gap-2">
          {SEVEN.map((p) => (
            <AppChip
              key={p}
              label={n.planet(p)}
              selected={planet === p}
              onClick={() => setPlanet(p)}
            />
          ))}
        </div>
        <KundliTable
          tight
          note={t("kundliPrastaraNote", { planet: n.planet(planet) })}
          header={[
            t("kundliSign"),
            ...CONTRIBUTORS.map((c) => (c ? n.abbr(c) : t("chartAsc"))),
            t("kundliTotal"),
          ]}
          rows={signs.map((s) => [
            n.sign(s + 1),
            ...grid.map((row) => (row[s] ? "•" : "")),
            points.bav[planet][s],
          ])}
        />
      </div>
    </div>
  );
}

export function FriendshipTab({ chart }: { chart: KundliChart }) {
  const t = useTranslations();
  const n = useNames();
  const all = friendships(chart);
  if (!all) return <TimeNeeded what={t("kundliWhatFriendship")} />;
  return (
    <div className={STACK}>
      <p className="t-caption text-text-secondary">{t("kundliFriendshipNote")}</p>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        {all.map(({ planet, others }) => {
          const lines = (by: "compound" | "natural", look: string) =>
            RELATIONS.map((r) => {
              const names = others.filter((o) => o[by] === r).map((o) => n.planet(o.planet));
              return (
                names.length > 0 && (
                  <p key={r} className={look}>
                    {t("relationName", { relation: r })}: {names.join(", ")}
                  </p>
                )
              );
            });
          return (
            <AppCard key={planet}>
              <h2 className="t-card-title text-text-primary">{n.planet(planet)}</h2>
              <h3 className="t-caption-small mt-1.5 text-accent">{t("kundliFiveFold")}</h3>
              {lines("compound", "t-body mt-0.5")}
              <h3 className="t-caption-small mt-1.5 text-accent">{t("kundliNatural")}</h3>
              {lines("natural", "t-caption text-text-secondary")}
            </AppCard>
          );
        })}
      </div>
    </div>
  );
}

export function TransitTab({ kundli: { chart, transit } }: { kundli: Kundli }) {
  const t = useTranslations();
  const n = useNames();
  if (!transit.length) {
    return (
      <AppCard>
        <EmptyView title={t("kundliTransitTitle")} message={t("kundliTransitNone")} />
      </AppCard>
    );
  }
  const moonSign = moonSignOf(chart);
  const fromMoon = (sign: number) =>
    moonSign === null ? null : ((sign - moonSign + 12) % 12) + 1;
  const saturn = transit.find((p) => p.planet === "saturn");
  const saturnHouse = saturn ? fromMoon(saturn.sign) : null;
  return (
    <div className={STACK}>
      <KundliTable
        title={t("kundliTransitTitle")}
        note={moonSign === null ? undefined : t("kundliTransitNote")}
        header={[
          t("kundliPlanet"),
          t("kundliSign"),
          t("kundliDegree"),
          t("kundliNakshatra"),
          t("kundliFromMoon"),
        ]}
        rows={transit.map((p) => [
          // Rahu and Ketu always move backwards, so it isn't news.
          p.retrograde && p.planet !== "rahu" && p.planet !== "ketu"
            ? t("kundliRetrograde", { planet: n.planet(p.planet) })
            : n.planet(p.planet),
          n.sign(p.sign),
          n.degree(p.degree),
          n.nakshatra(p.nakshatra),
          fromMoon(p.sign) ?? "–",
        ])}
      />
      {saturnHouse !== null && (
        <StatusBanner
          message={t(
            [12, 1, 2].includes(saturnHouse) ? "kundliSadeSatiOn" : "kundliSadeSatiOff",
          )}
        />
      )}
    </div>
  );
}
