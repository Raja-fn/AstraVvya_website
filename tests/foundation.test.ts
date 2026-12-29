import { IntlMessageFormat } from "intl-messageformat";
import { describe, expect, it } from "vitest";

import { arbToMessages, escapeApostrophes } from "@/lib/arb";
import { formatDate, formatDob, formatTime, formatTob, istToday } from "@/lib/dates";
import { AppError, mapError, mapFunctionFailure } from "@/lib/errors";
import { formatMoney, perMinute } from "@/lib/money";
import { pickMessages } from "@/lib/pick-messages";
import { isPrivatePath, safeNext } from "@/lib/private-paths";

const files = import.meta.glob<Record<string, string>>("../messages/*.json", {
  eager: true,
  import: "default",
});

describe("messages", () => {
  const en = files["../messages/en.json"]!;
  const webEn = files["../messages/web-en.json"]!;

  it.each(["hi", "mr", "gu"])("%s has every string", (lang) => {
    expect(Object.keys(files[`../messages/${lang}.json`]!)).toEqual(
      expect.arrayContaining(Object.keys(en)),
    );
    expect(Object.keys(files[`../messages/web-${lang}.json`]!).sort()).toEqual(
      Object.keys(webEn).sort(),
    );
  });

  it("web strings never replace the app's", () => {
    expect(Object.keys(webEn).filter((k) => k in en)).toEqual([]);
  });

  it("every message is valid ICU", () => {
    for (const messages of Object.values(files)) {
      for (const [key, text] of Object.entries(messages)) {
        expect(() => new IntlMessageFormat(text, "en"), key).not.toThrow();
      }
    }
  });

  it("drops metadata and escapes only risky apostrophes", () => {
    expect(arbToMessages({ "@@locale": "en", a: "It's", "@a": {} })).toEqual({
      a: "It's",
    });
    const text = "'{name}' can't";
    expect(
      new IntlMessageFormat(escapeApostrophes(text), "en").format({ name: "X" }),
    ).toBe("'X' can't");
  });

  it("picks whole words only", () => {
    const all = { aiTitle: "1", airTitle: "2", webX: "3", ai: "4" };
    expect(pickMessages(all, ["ai"])).toEqual({ aiTitle: "1", ai: "4" });
  });
});

describe("money", () => {
  it("formats like the app", () => {
    expect(formatMoney(125000)).toBe("₹1,250");
    expect(formatMoney(12550)).toBe("₹125.50");
    expect(formatMoney(12500000)).toBe("₹1,25,000");
    expect(perMinute(1500, "en")).toBe("₹15/min");
    expect(perMinute(1500, "hi")).toBe("₹15/मिनट");
  });
});

describe("dates", () => {
  it("uses India time", () => {
    expect(istToday(new Date("2026-12-28T19:00:00Z"))).toBe("2026-12-29");
    expect(formatDate("2026-12-28T19:00:00Z", "en")).toBe("29 Dec 2026");
    expect(formatTime("2026-12-28T03:35:00Z")).toBe("9:05 AM");
  });
  it("shows birth details as entered", () => {
    expect(formatDob("1995-03-21", "en")).toBe("21 Mar 1995");
    expect(formatDob("2026-09-01", "en")).toBe("1 Sep 2026");
    expect(formatTob("10:30:00", "en")).toBe("10:30 AM");
    expect(formatTob("00:05", "en")).toBe("12:05 AM");
    expect(formatTob(null, "en")).toBe("Time not known");
  });
});

describe("errors", () => {
  it("maps like the app", () => {
    expect(mapError({ code: "P0001", hint: "busy" }).key).toBe("msgBusy");
    expect(mapError({ code: "23514" }).key).toBe("msgBadBirthDetails");
    expect(mapError(new TypeError("Failed to fetch")).key).toBe("msgOffline");
    expect(mapError({ __isAuthError: true, code: "otp_expired" }).key).toBe(
      "msgOtpExpired",
    );
    expect(mapError(null).key).toBe("msgGeneric");
    const e = new AppError({ text: "Hello" });
    expect(mapError(e)).toBe(e);
  });
  it("maps server functions", () => {
    expect(mapFunctionFailure({ status: 400, code: "phone_needed" }).key).toBe("msgPhoneNeeded");
    expect(mapFunctionFailure({ status: 503, code: "payments_not_configured" }).key).toBe("msgPaymentsOff");
    expect(mapFunctionFailure({ status: 400, code: "x", message: "Say it" }).message).toBe("Say it");
    expect(mapFunctionFailure({ status: 422 }).key).toBe("msgMatchNeedsTime");
    expect(mapFunctionFailure({ status: 500, message: "secret" }).key).toBe("msgGeneric");
  });
});

describe("paths", () => {
  it("knows private pages", () => {
    expect(isPrivatePath("/store/checkout")).toBe(true);
    expect(isPrivatePath("/store")).toBe(false);
    expect(isPrivatePath("/profile/terms")).toBe(false);
    expect(isPrivatePath("/astrologer/pooja")).toBe(true);
  });
  it("only returns to this site", () => {
    expect(safeNext("/store/cart?x=1")).toBe("/store/cart?x=1");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "", null]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
});
