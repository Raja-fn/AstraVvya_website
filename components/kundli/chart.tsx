import { useTranslations } from "next-intl";

import { signKey } from "@/lib/horoscope";
import { PLANETS, type KundliChart, type Planet } from "@/lib/kundli";

export type ChartStyle = "north" | "south";

type Point = readonly [number, number];
/** What to draw for one sign. Positions are fractions of the chart's size. */
interface Cell {
  sign: number;
  /** "asc" first where it applies, then the planets. */
  labels: ("asc" | Planet)[];
  labelAt: Point;
  signAt: Point;
  perLine: number;
}

// North Indian layout. Houses are fixed: house 1 is the top diamond and the
// rest run anticlockwise. Each is (labels, sign number, labels per line).
const NORTH: [Point, Point, number][] = [
  [[0.5, 0.23], [0.5, 0.43], 3], // 1, top diamond
  [[0.25, 0.08], [0.25, 0.2], 4],
  [[0.085, 0.25], [0.2, 0.25], 2],
  [[0.23, 0.5], [0.43, 0.5], 3], // 4, left diamond
  [[0.085, 0.75], [0.2, 0.75], 2],
  [[0.25, 0.92], [0.25, 0.8], 4],
  [[0.5, 0.77], [0.5, 0.57], 3], // 7, bottom diamond
  [[0.75, 0.92], [0.75, 0.8], 4],
  [[0.915, 0.75], [0.8, 0.75], 2],
  [[0.77, 0.5], [0.57, 0.5], 3], // 10, right diamond
  [[0.915, 0.25], [0.8, 0.25], 2],
  [[0.75, 0.08], [0.75, 0.2], 4],
];
// South Indian layout. Signs are fixed, running clockwise from Aries: the
// (column, row) of each sign's box.
const SOUTH: Point[] = [
  [1, 0], [2, 0], [3, 0], [3, 1], [3, 2], [3, 3],
  [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0],
];

export function chartCells(chart: KundliChart, style: ChartStyle): Cell[] {
  const lagna = chart.ascendant!.sign;
  return Array.from({ length: 12 }, (_, i) => {
    const sign = ((lagna - 1 + i) % 12) + 1;
    const labels: Cell["labels"] = chart.planets
      .filter((p) => p.sign === sign)
      .map((p) => p.planet);
    if (i === 0) labels.unshift("asc");
    if (style === "north") {
      const [labelAt, signAt, perLine] = NORTH[i]!;
      return { sign, labels, labelAt, signAt, perLine };
    }
    const [col, row] = SOUTH[sign - 1]!;
    return {
      sign,
      labels,
      labelAt: [(col + 0.5) / 4, (row + 0.56) / 4],
      signAt: [(col + 0.14) / 4, (row + 0.14) / 4],
      perLine: 3,
    };
  });
}

const LINES: Record<ChartStyle, string> = {
  // Both diagonals and the inner diamond.
  north: "M0 0 1000 1000M1000 0 0 1000M500 0 1000 500 500 1000 0 500Z",
  // A 4x4 grid with the middle four boxes left open.
  south:
    "M0 250H1000M0 750H1000M250 0V1000M750 0V1000M0 500H250M750 500H1000M500 0V250M500 750V1000",
};

/** Square Lagna chart. Only for charts with an ascendant. */
export function ChartDrawing({
  chart,
  style,
  names,
  label,
  className = "",
}: {
  chart: KundliChart;
  style: ChartStyle;
  /** What to write for each label, e.g. sun → "Su". */
  names: Record<"asc" | Planet, string>;
  label: string;
  className?: string;
}) {
  const LINE = 45;
  return (
    <svg viewBox="0 0 1000 1000" role="img" aria-label={label} className={className}>
      <rect width="1000" height="1000" className="fill-accent-tint" />
      <path
        d={`M0 0H1000V1000H0Z${LINES[style]}`}
        fill="none"
        className="stroke-chart-line"
        strokeWidth="1.4"
        vectorEffect="non-scaling-stroke"
      />
      {chartCells(chart, style).map((c) => {
        const lines: (typeof c.labels)[] = [];
        c.labels.forEach((l, i) => {
          if (i % c.perLine === 0) lines.push([]);
          lines.at(-1)!.push(l);
        });
        const top = c.labelAt[1] * 1000 - ((lines.length - 1) * LINE) / 2;
        return (
          <g key={c.sign} textAnchor="middle" dominantBaseline="central">
            <text
              x={c.signAt[0] * 1000}
              y={c.signAt[1] * 1000}
              fontSize="30"
              className="fill-text-tertiary"
            >
              {c.sign}
            </text>
            {lines.map((line, i) => (
              <text
                key={i}
                x={c.labelAt[0] * 1000}
                y={top + i * LINE}
                fontSize="37"
                fontWeight="600"
                className="fill-text-primary"
              >
                {line.map((l, n) => (
                  <tspan key={l} className={l === "asc" ? "fill-accent" : undefined}>
                    {(n ? " " : "") + names[l]}
                  </tspan>
                ))}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart in the reader's language, with its contents in words. */
export function KundliChartView(props: {
  chart: KundliChart;
  style: ChartStyle;
  className?: string;
}) {
  const t = useTranslations();
  const { chart } = props;
  const names = { asc: t("chartAsc") } as Record<"asc" | Planet, string>;
  for (const p of Object.values(PLANETS)) names[p] = t("planetAbbr", { planet: p });
  const placed = chart.planets.map((p) => {
    const planet = t("planetName", { planet: p.planet });
    const sign = t(signKey(p.sign));
    return p.house === null
      ? t("chartPlanetIn", { planet, sign })
      : t("chartPlanetInHouse", { planet, sign, house: p.house });
  });
  const lagna = `${t("kundliLagna")} ${t(signKey(chart.ascendant!.sign))}`;
  return (
    <ChartDrawing
      {...props}
      names={names}
      label={`${chart.isSample ? `${t("chartSample")} ` : ""}${lagna}. ${placed.join(". ")}.`}
    />
  );
}
