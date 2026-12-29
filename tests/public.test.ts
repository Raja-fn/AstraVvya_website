import { describe, expect, it } from "vitest";

import { astrologerFromRow, filterAstrologers, sortForList, waitMinutes } from "@/lib/astrologers";
import { parseCart } from "@/lib/cart";
import { formatDayTime, formatLongDate, monthShort, weekdayName } from "@/lib/dates";
import { formatPeriod, horoscopeFromRow, signKey, tabStart } from "@/lib/horoscope";
import { kundliFromJson, kundliSummary } from "@/lib/kundli";
import { nakshatraName } from "@/lib/nakshatra";
import { bhagyank, moolank, naamank, numberDay, numberPlanet, reduceDigits } from "@/lib/numerology";
import { isShuklaPaksha, panchangTime, tithiKey } from "@/lib/panchang";
import { filterPackages, otherTemplePoojas, packageFromRow, packagesAt, templeFromRow } from "@/lib/pooja";
import { homeOffer, searchMatches } from "@/lib/services";
import { discountPercent, filterProducts, inTheBox, maxQuantity, productFromRow, productTitle } from "@/lib/store";

describe("numerology (the app's examples)", () => {
  it("Moolank, Bhagyank and Naamank", () => {
    expect(moolank("1995-03-29")).toBe(2);
    expect(moolank("1995-03-09")).toBe(9);
    expect(bhagyank("1995-03-21")).toBe(3);
    expect(naamank("Asha")).toBe(1);
    expect(naamank("आशा")).toBeNull();
    expect(reduceDigits(99)).toBe(9);
    expect(numberPlanet(4)).toBe("rahu");
    expect(numberDay(9)).toBe(2); // Tuesday
  });
});

describe("dates", () => {
  it("names days without shifting them", () => {
    expect(formatLongDate("2026-12-28", "en")).toBe("Monday, 28 December 2026");
    expect(weekdayName(1, "en")).toBe("Monday");
    expect(weekdayName(7, "en")).toBe("Sunday");
    expect(weekdayName(0, "en")).toBe("Sunday");
    expect(weekdayName(2, "hi")).toBe("मंगलवार");
    expect(monthShort("2026-09-01", "en")).toBe("Sep");
    expect(formatDayTime("2026-03-21T05:00:00Z", "en")).toBe("21 Mar, 10:30 AM");
  });
});

describe("horoscope", () => {
  it("starts weeks on Monday and years on 1 January", () => {
    expect(tabStart("weekly", "2026-12-28")).toBe("2026-12-28"); // a Monday
    expect(tabStart("weekly", "2027-01-03")).toBe("2026-12-28"); // a Sunday
    expect(tabStart("tomorrow", "2026-12-31")).toBe("2027-01-01");
    expect(tabStart("yearly", "2026-12-28")).toBe("2026-01-01");
  });
  it("writes the period", () => {
    expect(formatPeriod("daily", "2026-12-02", "en")).toBe("2 Dec 2026");
    expect(formatPeriod("weekly", "2026-11-30", "en")).toBe("30 Nov – 6 Dec 2026");
    expect(formatPeriod("weekly", "2026-12-28", "en")).toBe("28 Dec 2026 – 3 Jan 2027");
    expect(formatPeriod("yearly", "2026-01-01", "en")).toBe("2026");
  });
  it("names signs, and never passes off a reading as real", () => {
    expect(signKey(1)).toBe("signAries");
    expect(signKey(12)).toBe("signPisces");
    expect(() => horoscopeFromRow({ sign: 1, scores_json: {} })).toThrow();
  });
  it("skips an uncertain Moon sign", () => {
    const chart = (uncertain: boolean) =>
      kundliFromJson({
        chart_json: { is_sample: false, ascendant: { sign: 4 }, planets: [{ key: "Mo", sign: 8, uncertain }] },
      });
    expect(kundliSummary(chart(false))).toEqual({ ascendant: 4, moonSign: 8, isSample: false });
    expect(kundliSummary(chart(true)).moonSign).toBeNull();
    expect(() => kundliFromJson({ chart_json: {} })).toThrow();
  });
});

describe("panchang", () => {
  it("names tithis and nakshatras", () => {
    expect([1, 15, 16, 30].map(tithiKey)).toEqual(["pratipada", "purnima", "pratipada", "amavasya"]);
    expect([isShuklaPaksha(15), isShuklaPaksha(16)]).toEqual([true, false]);
    expect(nakshatraName("Mula", "mr")).toBe("मूळ");
    expect(nakshatraName("Rohini", "mr")).toBe("रोहिणी");
    expect(nakshatraName("Rohini", "gu")).toBe("રોહિણી");
    expect(nakshatraName("Rohini", "en")).toBe("Rohini");
  });
  it("marks times after midnight", () => {
    const next = (time: string) => `${time} (next day)`;
    expect(panchangTime("2026-12-28T06:42", "2026-12-28", next)).toBe("6:42 AM");
    expect(panchangTime("2026-12-29T01:05", "2026-12-28", next)).toBe("1:05 AM (next day)");
    expect(panchangTime(null, "2026-12-28", next)).toBe("–");
  });
});

describe("pandits", () => {
  const a = (display_name: string, status: string, rating_avg = 0, skills = ["Vedic"]) =>
    astrologerFromRow({ id: display_name, display_name, status, rating_avg, skills, chat_rate_paise: 1500 });
  it("lists online first, then by rating and name", () => {
    const list = sortForList([a("D", "offline", 5), a("C", "busy"), a("B", "online"), a("A", "online"), a("E", "online", 4)]);
    expect(list.map((x) => x.name).join("")).toBe("EABCD");
  });
  it("filters by name, skill and status", () => {
    const all = [a("Raj", "online", 0, ["Love"]), a("Asha", "offline", 0, ["Tarot"])];
    const f = { query: "", specialty: 0, onlineOnly: false };
    expect(filterAstrologers(all, { ...f, query: "tar" })).toEqual([all[1]]);
    expect(filterAstrologers(all, { ...f, specialty: 1 })).toEqual([all[0]]);
    expect(filterAstrologers(all, { ...f, onlineOnly: true })).toEqual([all[0]]);
  });
  it("estimates the wait", () => {
    const busy = { ...a("A", "busy"), busyUntil: "2026-12-28T10:10:30Z" };
    expect(waitMinutes(busy, Date.parse("2026-12-28T10:00:00Z"))).toBe(11);
    expect(waitMinutes(busy, Date.parse("2026-12-28T11:00:00Z"))).toBe(1);
    expect(waitMinutes(a("A", "busy"), 0)).toBe(5);
  });
});

describe("poojas", () => {
  const p = (id: string, o: object) => packageFromRow({ id, title: id, price_paise: 100, ...o });
  const all = [
    p("a", { kind: "temple", category: "other", temple_slug: "somnath", temple_name: "Somnath", temple_city: "Veraval", price_paise: 500 }),
    p("b", { kind: "temple", category: "temple", temple_slug: "somnath", price_paise: 300 }),
    p("c", { kind: "temple", category: "temple" }),
    p("d", { kind: "home", category: "wedding", temple_name: "ignored" }),
  ];
  const ids = (list: { id: string }[]) => list.map((x) => x.id).join("");
  it("groups temple poojas by mandir, cheapest first", () => {
    expect(ids(packagesAt("somnath", all))).toBe("ba");
    expect(ids(otherTemplePoojas(all, [templeFromRow({ slug: "somnath", name: "Somnath", city: "Veraval", state: "" })]))).toBe("c");
    expect(all.map((x) => x.place)).toEqual(["Somnath, Veraval", null, null, null]);
  });
  it("filters by category and kind", () => {
    expect(ids(filterPackages(all, "temple", null))).toBe("abc");
    expect(ids(filterPackages(all, "wedding", null))).toBe("d");
    expect(ids(filterPackages(all, null, "home"))).toBe("d");
  });
});

describe("store", () => {
  const p = productFromRow({
    id: "1", name: "Navratri Kit", name_hi: "नवरात्रि किट", category_id: "k", price_paise: 99900,
    mrp_paise: 124900, includes: ["Diya"], includes_hi: ["दीया"], stock: 3,
  });
  it("shows Hindi text to Hindi and Marathi readers", () => {
    expect(["en", "hi", "mr", "gu"].map((l) => productTitle(p, l))).toEqual(["Navratri Kit", "नवरात्रि किट", "नवरात्रि किट", "Navratri Kit"]);
    expect(productTitle({ ...p, nameHi: " " }, "hi")).toBe("Navratri Kit");
    expect(inTheBox({ ...p, includesHi: [] }, "hi")).toEqual(["Diya"]);
  });
  it("rounds discounts down and caps quantities", () => {
    expect(discountPercent(p)).toBe(20);
    expect(discountPercent({ ...p, mrpPaise: 99900 })).toBe(0);
    expect([3, 0, -1, 50, null].map((stock) => maxQuantity({ ...p, stock }))).toEqual([3, 0, 0, 20, 20]);
  });
  it("finds products in either language", () => {
    expect(filterProducts([p], "navr", null, "gu")).toHaveLength(1);
    expect(filterProducts([p], "नवर", null, "en")).toHaveLength(1);
    expect(filterProducts([p], "", "other", "en")).toHaveLength(0);
  });
  it("reads a saved cart, ignoring anything odd", () => {
    expect(parseCart('{"owner":"u","items":{"a":2,"b":0,"c":99,"d":"x"}}')).toEqual({ owner: "u", items: { a: 2 } });
    for (const bad of [null, "", "null", "{", '{"items":null}']) {
      expect(parseCart(bad)).toEqual({ owner: null, items: {} });
    }
  });
});

describe("Home", () => {
  it("matches every word of a search", () => {
    expect(searchMatches("ganesh puja", ["Puja for Ganesh", null])).toBe(true);
    expect(searchMatches("ganesh home", ["Puja for Ganesh"])).toBe(false);
  });
  it("shows the offer only when it can be filled in", () => {
    const home_offer = { enabled: true, label: "New", title: "{minutes} minutes free", button: "Chat" };
    expect(homeOffer({ home_offer, free_chat_minutes: 5 })?.title).toBe("5 minutes free");
    expect(homeOffer({ home_offer })).toBeNull();
    expect(homeOffer({ home_offer: { ...home_offer, enabled: false }, free_chat_minutes: 5 })).toBeNull();
    expect(homeOffer({})).toBeNull();
  });
});
