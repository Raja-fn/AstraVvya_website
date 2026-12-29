import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { kundliFromJson, moonSignOf, planetIn } from "@/lib/kundli";
import { isShuklaPaksha, tithiKey } from "@/lib/panchang";
import {
  ashtakvarga, atmakaraka, avkahada, bhavas, birthPanchang, chalitChart, chalitHouse,
  chartFor, compoundRelation, favourable, friendships, ghatak, karakamshaSign, kpLords,
  moonChart, NAKSHATRAS, naturalRelation, prastara, SEVEN, temporaryRelation, vargaChart,
  VARGAS, vargaSign,
} from "@/lib/vedic";

// The same cases, on the same charts, as the app's test/vedic_test.dart.
const load = (name: string) =>
  kundliFromJson(JSON.parse(readFileSync(`tests/fixtures/${name}.json`, "utf8")));
const { chart, dasha } = load("kundli_time_known");
const noTime = load("kundli_time_unknown").chart;

describe("divisional charts", () => {
  it("Navamsa", () => {
    expect([0, 132.34, 359.9].map((l) => vargaSign(9, l))).toEqual([1, 4, 12]);
  });
  it("Hora, Drekkana, Trimsamsa, Dasamsa and Shashtiamsa", () => {
    expect([vargaSign(2, 10), vargaSign(2, 40)]).toEqual([5, 4]);
    expect(vargaSign(3, 25)).toBe(9);
    expect([vargaSign(30, 3), vargaSign(30, 33)]).toEqual([1, 2]);
    expect(vargaSign(10, 31)).toBe(10);
    expect(vargaSign(60, 0.6)).toBe(2);
  });
  it("every varga lands on a sign", () => {
    const signs = new Set<number>();
    for (const v of VARGAS) for (let l = 0; l < 360; l += 0.37) signs.add(vargaSign(v, l));
    expect([...signs].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it("needs the birth time", () => {
    expect(vargaChart(chart, 9)).not.toBeNull();
    expect(vargaChart(noTime, 9)).toBeNull();
    expect(chalitChart(noTime)).toBeNull();
    expect(chartFor("karakamsha", noTime)).toBeNull();
  });
  it("sets the houses from the Moon", () => {
    const moon = moonChart(chart)!;
    expect(moon.ascendant!.sign).toBe(moonSignOf(chart));
    expect(planetIn(moon, "moon")!.house).toBe(1);
  });
  it("Atmakaraka is the planet furthest through its sign", () => {
    const degree = planetIn(chart, atmakaraka(chart)!)!.degree!;
    for (const p of SEVEN) expect(planetIn(chart, p)!.degree!).toBeLessThanOrEqual(degree);
    expect(chartFor("swamsa", chart)!.ascendant!.sign).toBe(karakamshaSign(chart));
  });
});

it("equal houses centre on the Lagna", () => {
  expect([100, 114, 116, 84].map((l) => chalitHouse(l, 100))).toEqual([1, 1, 2, 12]);
  expect(bhavas(chart)).toHaveLength(12);
  expect(bhavas(chart)![0]!.middle).toBeCloseTo(187.5);
});

it("KP lords", () => {
  expect(kpLords(0)).toEqual({ sign: "mars", star: "ketu", sub: "ketu" });
  expect(kpLords(0.8).sub).toBe("venus");
  expect(kpLords(359.99).star).toBe("mercury");
});

it("Panchang at birth", () => {
  const p = birthPanchang(chart, "1995-08-15")!;
  expect(p.tithi).toBe(8);
  expect(isShuklaPaksha(p.tithi)).toBe(true);
  expect(tithiKey(p.tithi)).toBe("ashtami");
  expect(p.weekday).toBe(2); // Tuesday
  expect(birthPanchang(noTime, "1995-08-15")).toBeNull();
});

it("Avkahada for a Moon in Anuradha", () => {
  expect(avkahada(chart)).toEqual({
    nakshatra: 16, gana: "deva", nadi: "madhya", yoni: "deer", varna: "brahmin", vashya: "keeta",
    tatva: "water", signLord: "mars", nakshatraLord: "saturn", pada: 1, syllable: "Na", paya: "silver",
  });
});

it("Ghatak and favourable", () => {
  expect(ghatak(1).month).toBe("kartika");
  expect([1, 12].map((s) => NAKSHATRAS[ghatak(s).nakshatra])).toEqual(["Magha", "Ashlesha"]);
  expect(favourable(5).stone).toBe("ruby");
  expect(favourable(10).number).toBe(8);
});

it("friendship", () => {
  expect(naturalRelation("sun", "moon")).toBe("friend");
  expect(naturalRelation("sun", "saturn")).toBe("enemy");
  expect(naturalRelation("moon", "saturn")).toBe("neutral");
  expect([2, 1, 7].map((s) => temporaryRelation(1, s))).toEqual(["friend", "enemy", "enemy"]);
  expect(compoundRelation("friend", "friend")).toBe("greatFriend");
  expect(compoundRelation("enemy", "enemy")).toBe("greatEnemy");
  expect(friendships(chart)!.flatMap((x) => x.others)).toHaveLength(42);
  expect(friendships(noTime)).toBeNull();
});

it("Ashtakvarga totals", () => {
  const { totals, sav } = ashtakvarga(chart)!;
  expect(totals).toEqual({ sun: 48, moon: 49, mars: 39, mercury: 54, jupiter: 56, venus: 52, saturn: 39 });
  expect(sav.reduce((a, b) => a + b)).toBe(337);
  expect(prastara(chart, "sun")).toHaveLength(8);
  expect(ashtakvarga(noTime)).toBeNull();
});

it("reads the dasha, which needs the birth time", () => {
  expect(dasha![0]!.start).toBe("1995-03-21");
  expect(load("kundli_time_unknown").dasha).toBeNull();
});
