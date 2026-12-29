/**
 * Extra Vedic calculations from the chart the server returns: divisional
 * charts, Chalit, KP lords, birth Panchang, Avkahada Chakra, Ghatak,
 * favourable things, planet friendship and Ashtakvarga. A copy of the app's
 * lib/features/kundli/domain/vedic.dart, with the same tests.
 */
import {
  planetIn,
  type KundliChart,
  type Planet,
  type PlanetPosition,
} from "./kundli";

const NAKSHATRA_SPAN = 40 / 3; // 13°20'
const norm = (x: number) => ((x % 360) + 360) % 360;
const wrapSign = (s: number) => ((((s - 1) % 12) + 12) % 12) + 1;
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

const longitudeOf = (sign: number, degree: number | null) =>
  degree === null ? null : (sign - 1) * 30 + degree;

/** Absolute sidereal longitude, 0 to 360. Null when the degree isn't known. */
export const planetLongitude = (p: PlanetPosition) => longitudeOf(p.sign, p.degree);
export const ascendantLongitude = ({ ascendant: a }: KundliChart) =>
  a && longitudeOf(a.sign, a.degree);

/** The planets used for friendship, karakas and Ashtakvarga. */
export const SEVEN = [
  "sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn",
] as const;
export type Seven = (typeof SEVEN)[number];

const SIGN_LORDS: Seven[] = [
  "mars", "venus", "mercury", "moon", "sun", "mercury",
  "venus", "mars", "jupiter", "saturn", "saturn", "jupiter",
];
/** Lord of a sign, 1 (Aries) to 12 (Pisces). */
export const signLord = (sign: number): Seven => SIGN_LORDS[sign - 1]!;

/* ---------------------------------------------------------- divisional */

/** The sixteen Shodasavarga charts. */
export const VARGAS = [1, 2, 3, 4, 7, 9, 10, 12, 16, 20, 24, 27, 30, 40, 45, 60] as const;
export type Varga = (typeof VARGAS)[number];

/** The sign a longitude falls in on a divisional chart, by Parashara. */
export function vargaSign(varga: Varga, longitude: number): number {
  const lon = norm(longitude);
  const sign = Math.floor(lon / 30) + 1;
  const deg = lon - (sign - 1) * 30;
  const part = clamp(Math.floor(deg / (30 / varga)), varga - 1);
  const odd = sign % 2 === 1;
  // Movable (Aries, Cancer, Libra, Capricorn), fixed, then dual signs.
  const modality = (sign - 1) % 3;
  switch (varga) {
    case 1:
      return sign;
    case 2:
      // Odd signs: Sun's hora (Leo) then Moon's (Cancer). Even: reversed.
      return deg < 15 === odd ? 5 : 4;
    case 3:
      return wrapSign(sign + 4 * part);
    case 4:
      return wrapSign(sign + 3 * part);
    case 7:
      return wrapSign((odd ? sign : sign + 6) + part);
    case 10:
      return wrapSign((odd ? sign : sign + 8) + part);
    case 12:
      return wrapSign(sign + part);
    case 16:
    case 45:
      return wrapSign([1, 5, 9][modality]! + part);
    case 20:
      return wrapSign([1, 9, 5][modality]! + part);
    case 24:
      return wrapSign((odd ? 5 : 4) + part);
    case 30:
      return odd
        ? deg < 5 ? 1 : deg < 10 ? 11 : deg < 18 ? 9 : deg < 25 ? 3 : 7
        : deg < 5 ? 2 : deg < 12 ? 6 : deg < 20 ? 12 : deg < 25 ? 10 : 8;
    case 40:
      return wrapSign((odd ? 1 : 7) + part);
    case 9:
    case 27:
    case 60:
      // These run straight on through the zodiac.
      return (((sign - 1) * varga + part) % 12) + 1;
  }
}

/** [chart] with [lagnaSign] as house 1 and planets moved to [signOf]. */
function rebased(
  chart: KundliChart,
  lagnaSign: number,
  signOf: (p: PlanetPosition) => number = (p) => p.sign,
): KundliChart {
  return {
    ...chart,
    ascendant: { sign: lagnaSign, degree: null, nakshatra: null, pada: null },
    planets: chart.planets.map((p) => {
      const sign = signOf(p);
      return { ...p, sign, house: ((sign - lagnaSign + 12) % 12) + 1 };
    }),
  };
}

const allDegrees = (chart: KundliChart) =>
  chart.planets.every((p) => p.degree !== null);

/** A divisional chart. Null unless the Lagna and all degrees are known. */
export function vargaChart(chart: KundliChart, varga: Varga): KundliChart | null {
  const asc = ascendantLongitude(chart);
  if (asc === null || !allDegrees(chart)) return null;
  return rebased(chart, vargaSign(varga, asc), (p) =>
    vargaSign(varga, planetLongitude(p)!),
  );
}

/** The Moon's sign as house 1. Null if that sign is uncertain. */
export function moonChart(chart: KundliChart): KundliChart | null {
  const moon = planetIn(chart, "moon");
  return moon && !moon.uncertain ? rebased(chart, moon.sign) : null;
}

/** The planet furthest through its sign (seven-karaka scheme). */
export function atmakaraka(chart: KundliChart): Seven | null {
  let best: Seven | null = null;
  let most = -1;
  for (const planet of SEVEN) {
    const degree = planetIn(chart, planet)?.degree ?? null;
    if (degree === null) return null;
    if (degree > most) {
      most = degree;
      best = planet;
    }
  }
  return best;
}

/** Karakamsha: the Atmakaraka's Navamsa sign. */
export function karakamshaSign(chart: KundliChart): number | null {
  const ak = atmakaraka(chart);
  return ak && vargaSign(9, planetLongitude(planetIn(chart, ak)!)!);
}

/** Charts the Charts tab can show, in picker order. */
export const CHART_CHOICES = [
  "d1", "moon", "d9", "chalit", "karakamsha", "swamsa", "d2", "d3", "d4", "d7",
  "d10", "d12", "d16", "d20", "d24", "d27", "d30", "d40", "d45", "d60",
] as const;
export type ChartChoice = (typeof CHART_CHOICES)[number];

/** The chart for a choice, or null when it needs the birth time. */
export function chartFor(choice: ChartChoice, chart: KundliChart): KundliChart | null {
  const from = (base: KundliChart | null) => {
    const sign = karakamshaSign(chart);
    return sign && base && rebased(base, sign);
  };
  switch (choice) {
    case "d1":
      return chart.ascendant && chart;
    case "moon":
      return moonChart(chart);
    case "chalit":
      return chalitChart(chart);
    case "karakamsha":
      return from(chart) || null;
    case "swamsa":
      return from(vargaChart(chart, 9)) || null;
    default:
      return vargaChart(chart, Number(choice.slice(1)) as Varga);
  }
}

/* -------------------------------------------------------------- Chalit */

/** Equal-house bhava of a longitude, with house 1 centred on the Lagna. */
export const chalitHouse = (longitude: number, asc: number) =>
  Math.floor(norm(longitude - asc + 15) / 30) + 1;

/** Middle (Bhav Madhya) and edges (Sandhi) of the twelve equal houses. */
export function bhavas(chart: KundliChart) {
  const asc = ascendantLongitude(chart);
  if (asc === null) return null;
  return Array.from({ length: 12 }, (_, i) => ({
    house: i + 1,
    start: norm(asc + i * 30 - 15),
    middle: norm(asc + i * 30),
    end: norm(asc + i * 30 + 15),
  }));
}

/** Each planet drawn in the house it falls in by bhava. */
export function chalitChart(chart: KundliChart): KundliChart | null {
  const asc = ascendantLongitude(chart);
  if (asc === null || !allDegrees(chart)) return null;
  const lagna = chart.ascendant!.sign;
  return rebased(chart, lagna, (p) =>
    wrapSign(lagna + chalitHouse(planetLongitude(p)!, asc) - 1),
  );
}

/* ------------------------------------------------------------------ KP */

const DASHA: [Planet, number][] = [
  ["ketu", 7], ["venus", 20], ["sun", 6], ["moon", 10], ["mars", 7],
  ["rahu", 18], ["jupiter", 16], ["saturn", 19], ["mercury", 17],
];

/** Index 0 to 26 of the nakshatra a longitude falls in. */
export const nakshatraIndex = (longitude: number) =>
  clamp(Math.floor(norm(longitude) / NAKSHATRA_SPAN), 26);
export const nakshatraLord = (index: number): Planet => DASHA[index % 9]![0];

/** Sign, star (nakshatra) and sub lords of a longitude, as in KP astrology. */
export function kpLords(longitude: number) {
  const lon = norm(longitude);
  const nak = nakshatraIndex(lon);
  let into = lon - nak * NAKSHATRA_SPAN;
  let sub = nakshatraLord(nak);
  for (let i = 0; i < 9; i++) {
    const [lord, years] = DASHA[(nak + i) % 9]!;
    sub = lord;
    const span = (NAKSHATRA_SPAN * years) / 120;
    if (into < span) break;
    into -= span;
  }
  return { sign: signLord(Math.floor(lon / 30) + 1), star: nakshatraLord(nak), sub };
}

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
  "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha",
  "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana",
  "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

/* ------------------------------------------------------------ Panchang */

const KARANAS = [
  "bava", "balava", "kaulava", "taitila", "gara", "vanija", "vishti",
  "shakuni", "chatushpada", "naga", "kimstughna",
];

/** Tithi 1 to 30, yoga 1 to 27. Null unless Sun's and Moon's degrees are known. */
export function birthPanchang(chart: KundliChart, dob: string) {
  const lon = (planet: Planet) => {
    const p = planetIn(chart, planet);
    return p ? planetLongitude(p) : null;
  };
  const [su, mo] = [lon("sun"), lon("moon")];
  if (su === null || mo === null) return null;
  const diff = norm(mo - su);
  const half = clamp(Math.floor(diff / 6), 59);
  const karana = { 0: 10, 57: 7, 58: 8, 59: 9 }[half] ?? (half - 1) % 7;
  return {
    tithi: clamp(Math.floor(diff / 12), 29) + 1,
    yoga: clamp(Math.floor(norm(su + mo) / NAKSHATRA_SPAN), 26) + 1,
    karana: KARANAS[karana]!,
    nakshatra: nakshatraIndex(mo),
    /** 0 = Sunday to 6 = Saturday. */
    weekday: new Date(`${dob}T00:00:00Z`).getUTCDay(),
  };
}

/* ------------------------------------------------------------ Avkahada */

const GANA = "dmrmdmddrrmmdrdrdrrmmdrrmmd";
const NADI = "amxxmaamxxmaamxxmaamxxmaamx";
const YONI = [
  "horse", "elephant", "sheep", "serpent", "serpent", "dog", "cat", "sheep",
  "cat", "rat", "rat", "cow", "buffalo", "tiger", "buffalo", "tiger", "deer",
  "deer", "dog", "monkey", "mongoose", "monkey", "lion", "horse", "lion",
  "cow", "elephant",
];
const PAYA = [
  "gold", "silver", "copper", "iron", "silver", "gold",
  "copper", "iron", "silver", "copper", "gold", "iron",
];
/** Traditional name syllables, four per nakshatra (one per pada). */
const SYLLABLES = [
  "Chu Che Cho La", "Li Lu Le Lo", "A I U E", "O Va Vi Vu", "Ve Vo Ka Ki",
  "Ku Gha Na Chha", "Ke Ko Ha Hi", "Hu He Ho Da", "Di Du De Do", "Ma Mi Mu Me",
  "Mo Ta Ti Tu", "Te To Pa Pi", "Pu Sha Na Tha", "Pe Po Ra Ri", "Ru Re Ro Ta",
  "Ti Tu Te To", "Na Ni Nu Ne", "No Ya Yi Yu", "Ye Yo Bha Bhi", "Bhu Dha Pha Dha",
  "Bhe Bho Ja Ji", "Ju Je Jo Gha", "Ga Gi Gu Ge", "Go Sa Si Su", "Se So Da Di",
  "Du Tha Jha Na", "De Do Cha Chi",
].map((s) => s.split(" "));

function vashyaOf(sign: number, deg: number): string {
  if (sign === 1 || sign === 2) return "chatushpada";
  if ([3, 6, 7, 11].includes(sign)) return "manava";
  if (sign === 4 || sign === 12) return "jalachara";
  if (sign === 5) return "vanachara";
  if (sign === 8) return "keeta";
  if (sign === 9) return deg < 15 ? "manava" : "chatushpada";
  return deg < 15 ? "chatushpada" : "jalachara";
}

/** Avkahada Chakra, from the Moon. Null unless its degree is known. */
export function avkahada(chart: KundliChart) {
  const moon = planetIn(chart, "moon");
  if (!moon || moon.degree === null) return null;
  const lon = planetLongitude(moon)!;
  const nak = nakshatraIndex(lon);
  const pada = clamp(
    Math.floor((lon - nak * NAKSHATRA_SPAN) / (NAKSHATRA_SPAN / 4)),
    3,
  );
  const quarter = (moon.sign - 1) % 4;
  return {
    varna: ["kshatriya", "vaishya", "shudra", "brahmin"][quarter]!,
    vashya: vashyaOf(moon.sign, moon.degree),
    yoni: YONI[nak]!,
    gana: { d: "deva", m: "manushya", r: "rakshasa" }[GANA[nak]!]!,
    nadi: { a: "adi", m: "madhya", x: "antya" }[NADI[nak]!]!,
    tatva: ["fire", "earth", "air", "water"][quarter]!,
    paya: moon.house === null ? null : PAYA[moon.house - 1]!,
    signLord: signLord(moon.sign),
    nakshatra: nak,
    nakshatraLord: nakshatraLord(nak),
    pada: pada + 1,
    syllable: SYLLABLES[nak]![pada]!,
  };
}

/* -------------------------------------------------- Ghatak, favourable */

/** Month, tithis, weekday (0 = Sunday) and nakshatra to avoid, by Moon sign. */
const GHATAK: [string, number[], number, number][] = [
  ["kartika", [1, 6, 11], 0, 9],
  ["margashirsha", [5, 10, 15], 6, 12],
  ["ashadha", [2, 7, 12], 1, 14],
  ["pausha", [2, 7, 12], 3, 16],
  ["jyeshtha", [3, 8, 13], 6, 18],
  ["bhadrapada", [5, 10, 15], 6, 21],
  ["magha", [4, 9, 14], 4, 23],
  ["ashwin", [1, 6, 11], 5, 26],
  ["shravana", [3, 8, 13], 5, 1],
  ["vaishakha", [4, 9, 14], 2, 3],
  ["chaitra", [3, 8, 13], 4, 5],
  ["phalguna", [5, 10, 15], 5, 8],
];
export function ghatak(moonSign: number) {
  const [month, tithis, weekday, nakshatra] = GHATAK[moonSign - 1]!;
  return { month, tithis, weekday, nakshatra };
}

const FAVOURABLE: Record<Seven, [number, string, number]> = {
  sun: [0, "ruby", 1],
  moon: [1, "pearl", 2],
  mars: [2, "coral", 9],
  mercury: [3, "emerald", 5],
  jupiter: [4, "yellowSapphire", 3],
  venus: [5, "diamond", 6],
  saturn: [6, "blueSapphire", 8],
};
/** Weekday (0 = Sunday), gemstone and number, from the Moon sign's lord. */
export function favourable(moonSign: number) {
  const lord = signLord(moonSign);
  const [weekday, stone, number] = FAVOURABLE[lord];
  return { lord, weekday, stone, number };
}

/* ---------------------------------------------------------- friendship */

export const RELATIONS = [
  "greatFriend", "friend", "neutral", "enemy", "greatEnemy",
] as const;
export type Relation = (typeof RELATIONS)[number];

/** Friends, then enemies. Everyone else is neutral. */
const NATURAL: Record<Seven, [Seven[], Seven[]]> = {
  sun: [["moon", "mars", "jupiter"], ["venus", "saturn"]],
  moon: [["sun", "mercury"], []],
  mars: [["sun", "moon", "jupiter"], ["mercury"]],
  mercury: [["sun", "venus"], ["moon"]],
  jupiter: [["sun", "moon", "mars"], ["mercury", "venus"]],
  venus: [["mercury", "saturn"], ["sun", "moon"]],
  saturn: [["mercury", "venus"], ["sun", "moon", "mars"]],
};
export function naturalRelation(a: Seven, b: Seven): "friend" | "neutral" | "enemy" {
  const [friends, enemies] = NATURAL[a];
  return friends.includes(b) ? "friend" : enemies.includes(b) ? "enemy" : "neutral";
}

/** Temporary relation: friends in the 2nd to 4th and 10th to 12th. */
export const temporaryRelation = (signA: number, signB: number) =>
  [2, 3, 4, 10, 11, 12].includes(((signB - signA + 12) % 12) + 1)
    ? "friend"
    : "enemy";

export function compoundRelation(
  natural: "friend" | "neutral" | "enemy",
  temporary: "friend" | "enemy",
): Relation {
  const friendly = temporary === "friend";
  if (natural === "friend") return friendly ? "greatFriend" : "neutral";
  if (natural === "neutral") return friendly ? "friend" : "enemy";
  return friendly ? "neutral" : "greatEnemy";
}

/** How [a] sees each other planet. Null when a planet's sign is uncertain. */
export function friendships(chart: KundliChart) {
  const signs = new Map<Seven, number>();
  for (const planet of SEVEN) {
    const p = planetIn(chart, planet);
    if (!p || p.uncertain) return null;
    signs.set(planet, p.sign);
  }
  return SEVEN.map((a) => ({
    planet: a,
    others: SEVEN.filter((b) => b !== a).map((b) => ({
      planet: b,
      natural: naturalRelation(a, b),
      compound: compoundRelation(
        naturalRelation(a, b),
        temporaryRelation(signs.get(a)!, signs.get(b)!),
      ),
    })),
  }));
}

/* --------------------------------------------------------- Ashtakvarga */

/** Contributors: the seven planets, then the Lagna (null). */
export const CONTRIBUTORS: (Seven | null)[] = [...SEVEN, null];

/** Benefic houses counted from each contributor, in the order above. */
const BAV: Record<Seven, number[][]> = {
  sun: [
    [1, 2, 4, 7, 8, 9, 10, 11], [3, 6, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11],
    [3, 5, 6, 9, 10, 11, 12], [5, 6, 9, 11], [6, 7, 12],
    [1, 2, 4, 7, 8, 9, 10, 11], [3, 4, 6, 10, 11, 12],
  ],
  moon: [
    [3, 6, 7, 8, 10, 11], [1, 3, 6, 7, 10, 11], [2, 3, 5, 6, 9, 10, 11],
    [1, 3, 4, 5, 7, 8, 10, 11], [1, 4, 7, 8, 10, 11, 12],
    [3, 4, 5, 7, 9, 10, 11], [3, 5, 6, 11], [3, 6, 10, 11],
  ],
  mars: [
    [3, 5, 6, 10, 11], [3, 6, 11], [1, 2, 4, 7, 8, 10, 11], [3, 5, 6, 11],
    [6, 10, 11, 12], [6, 8, 11, 12], [1, 4, 7, 8, 9, 10, 11],
    [1, 3, 6, 10, 11],
  ],
  mercury: [
    [5, 6, 9, 11, 12], [2, 4, 6, 8, 10, 11], [1, 2, 4, 7, 8, 9, 10, 11],
    [1, 3, 5, 6, 9, 10, 11, 12], [6, 8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11],
    [1, 2, 4, 7, 8, 9, 10, 11], [1, 2, 4, 6, 8, 10, 11],
  ],
  jupiter: [
    [1, 2, 3, 4, 7, 8, 9, 10, 11], [2, 5, 7, 9, 11], [1, 2, 4, 7, 8, 10, 11],
    [1, 2, 4, 5, 6, 9, 10, 11], [1, 2, 3, 4, 7, 8, 10, 11],
    [2, 5, 6, 9, 10, 11], [3, 5, 6, 12], [1, 2, 4, 5, 6, 7, 9, 10, 11],
  ],
  venus: [
    [8, 11, 12], [1, 2, 3, 4, 5, 8, 9, 11, 12], [3, 5, 6, 9, 11, 12],
    [3, 5, 6, 9, 11], [5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 10, 11],
    [3, 4, 5, 8, 9, 10, 11], [1, 2, 3, 4, 5, 8, 9, 11],
  ],
  saturn: [
    [1, 2, 4, 7, 8, 10, 11], [3, 6, 11], [3, 5, 6, 10, 11, 12],
    [6, 8, 9, 10, 11, 12], [5, 6, 11, 12], [6, 11, 12], [3, 5, 6, 11],
    [1, 3, 4, 6, 10, 11],
  ],
};

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/**
 * Prastharashtakvarga: rows follow [CONTRIBUTORS], columns are signs 1 to
 * 12, each 0 or 1. Null unless the Lagna is known.
 */
export function prastara(chart: KundliChart, planet: Seven): number[][] | null {
  const lagna = chart.ascendant?.sign;
  if (!lagna) return null;
  const rows: number[][] = [];
  for (const [i, c] of CONTRIBUTORS.entries()) {
    const from = c ? planetIn(chart, c)?.sign : lagna;
    if (!from) return null;
    const row = Array<number>(12).fill(0);
    for (const h of BAV[planet][i]!) row[(from + h - 2) % 12] = 1;
    rows.push(row);
  }
  return rows;
}

/** Points per sign: each planet's (Bhinna) and all together (Sarva). */
export function ashtakvarga(chart: KundliChart) {
  const bav = {} as Record<Seven, number[]>;
  for (const planet of SEVEN) {
    const grid = prastara(chart, planet);
    if (!grid) return null;
    bav[planet] = Array.from({ length: 12 }, (_, s) => sum(grid.map((r) => r[s]!)));
  }
  return {
    bav,
    sav: Array.from({ length: 12 }, (_, s) => sum(SEVEN.map((p) => bav[p][s]!))),
    totals: Object.fromEntries(SEVEN.map((p) => [p, sum(bav[p])])) as Record<Seven, number>,
  };
}
