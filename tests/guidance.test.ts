import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { aiError, aiMessageFromRow, answerText, inHindi, initials } from "@/lib/ai";
import type { BirthProfile } from "@/lib/birth-profiles";
import {
  consultationFromRow, elapsedSeconds, formatTimer, isUuid, timeWarning, withMessage,
} from "@/lib/consultations";
import { AppError } from "@/lib/errors";
import { formatDegree } from "@/lib/kundli";
import { formatPoints, matchFromJson, problemWith } from "@/lib/matching";
import { describeNotification, newestFirst, notificationFromRow } from "@/lib/notifications";
import { reportName } from "@/lib/report-name";
import messages from "@/messages/en.json";

describe("chat", () => {
  const chat = (row: object) =>
    consultationFromRow({ id: "1", rate_paise: 1500, status: "active", started_at: "2026-12-29T10:00:00Z", ...row });
  it("runs a timer from the server's start time", () => {
    const c = chat({});
    expect(elapsedSeconds(c, Date.parse("2026-12-29T10:04:07Z"))).toBe(247);
    expect(elapsedSeconds(c, Date.parse("2026-12-29T09:59:00Z"))).toBe(0); // a slow clock
    expect(elapsedSeconds(chat({ ended_at: "2026-12-29T10:01:00Z" }), Date.now())).toBe(60);
    expect([247, 3729].map(formatTimer)).toEqual(["04:07", "1:02:09"]);
  });
  it("warns when two minutes or less are left", () => {
    const pass = { billing: "pass", prepaid_seconds: 1200 };
    expect(timeWarning(chat({ ...pass, billed_seconds: 1020 }), null)).toBeNull();
    expect(timeWarning(chat({ ...pass, billed_seconds: 1080 }), null)).toEqual({ kind: "pass", minutes: 2 });
    const free = { free_seconds: 300, billed_seconds: 240 };
    expect(timeWarning(chat(free), null)).toBeNull(); // balance not known yet
    expect(timeWarning(chat(free), 0)).toEqual({ kind: "free", minutes: 1 });
    expect(timeWarning(chat(free), 9000)).toBeNull();
    expect(timeWarning(chat({ billing: "premium", billed_seconds: 9999 }), 0)).toBeNull();
  });
  it("keeps messages in order, once each", () => {
    const m = (id: string, createdAt: string, body = id) => ({ id, senderId: "a", body, attachmentPath: null, createdAt });
    const [a, b] = [m("a", "2026-12-29T10:00:00Z"), m("b", "2026-12-29T10:00:01.5Z")];
    expect(withMessage([b], a)).toEqual([a, b]);
    expect(withMessage([a, b], { ...b, body: "again" }).map((x) => x.body)).toEqual(["a", "again"]);
  });
  it("knows an id from other text", () => {
    expect(isUuid("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isUuid("1' or 1=1")).toBe(false);
  });
});

describe("AI astrologer", () => {
  it("reads questions and answers", () => {
    expect(aiMessageFromRow({ id: "q", role: "user", content: "When?" })).toMatchObject({ fromUser: true, text: "When?" });
    const a = aiMessageFromRow({
      id: "a", role: "assistant", content: "x", helpful: true,
      answer_json: { summary: "Soon.", points: ["One", 2, "Two"], based_on: "Moon" },
    });
    expect(a).toMatchObject({ text: "Soon.", points: ["One", "Two"], basedOn: "Moon", helpful: true });
    expect(answerText(a)).toBe("Soon.\n• One\n• Two");
  });
  it("keeps the server's own words", () => {
    const e = (cause: object) => aiError(new AppError({ key: "msgGeneric" }, { cause })) as AppError;
    expect(e({ status: 429, code: "daily_limit", message: "Come back tomorrow." })).toMatchObject({
      message: expect.anything(), code: "daily_limit",
    });
    expect(e({ name: "TimeoutError" }).code).toBe("timeout");
  });
  it("shows names", () => {
    expect([initials("Arjun Dev"), initials("Vidya"), initials("")]).toEqual(["AD", "V", ""]);
    expect([inHindi("विद्या", "Vidya", "hi"), inHindi(null, "Vidya", "hi"), inHindi("विद्या", "Vidya", "en")]).toEqual(["विद्या", "Vidya", "Vidya"]);
  });
});

describe("matching", () => {
  const person = (id: string, tob: string | null = "10:30") => ({ id, tob }) as BirthProfile;
  it("needs two people with birth times", () => {
    const form = { groom: person("a") };
    expect(problemWith(form, "bride", person("b"))).toBeNull();
    expect(problemWith(form, "bride", person("a"))).toBe("msgAlreadyPicked");
    expect(problemWith(form, "groom", person("a"))).toBeNull();
    expect(problemWith({}, "groom", person("c", null))).toBe("msgMatchTimeNeeded");
  });
  it("reads the result", () => {
    const m = matchFromJson(JSON.parse(readFileSync("tests/fixtures/match_result.json", "utf8")));
    expect(m.groom).toEqual({ name: "Ravi", moonSign: 8, nakshatra: "Anuradha" });
    expect(m.score).toMatchObject({ isSample: true, total: 18, max: 36, verdict: "average" });
    expect(m.score.kootas).toHaveLength(8);
    expect(m.score.kootas[4]!.koota).toBe("grahaMaitri");
    expect(m.score.kootas.reduce((n, k) => n + k.points, 0)).toBe(18);
    expect([18, 26.5].map(formatPoints)).toEqual(["18", "26.5"]);
    expect(() => matchFromJson({ result_json: {}, person_a_json: {}, person_b_json: {} })).toThrow();
  });
});

describe("notifications", () => {
  const t = vi.fn((key: string, values?: Record<string, string>) => key + (values ? JSON.stringify(values) : ""));
  const view = (kind: string, data: object = {}, row: object = {}) =>
    describeNotification(notificationFromRow({ id: "1", kind, created_at: "2026-12-29T10:00:00Z", data, ...row }), t as never, "en");
  it("says what happened and where it leads", () => {
    expect(view("order_shipped").href).toBe("/store/orders");
    expect(view("pooja_confirmed", { title: "Puja", scheduled_at: "2027-01-10T01:00:00Z" })).toMatchObject({
      title: "notifPoojaConfirmed", href: "/pooja/bookings", body: expect.stringContaining("6:30 AM"),
    });
    expect(view("pooja_declined", { title: "Puja", note: "Away" }).body).toBe('notifPoojaDeclinedBody{"title":"Puja"}\nnotifNote{"note":"Away"}');
    expect(view("live_started", { live_id: "x" }).href).toBe("/live/x");
    expect(view("live_started").href).toBe("/live");
    expect(view("something_new", {}, { title: "Hello", body: "All" })).toMatchObject({ title: "Hello", body: "All", href: null });
  });
  it("only uses words that exist", () => {
    t.mockClear();
    for (const kind of ["order_shipped", "order_delivered", "pooja_confirmed", "pooja_declined", "pooja_completed", "pooja_booked", "package_approved", "package_rejected", "premium_active", "application_approved", "application_rejected", "new_post", "live_started"]) {
      view(kind, { note: "n" });
    }
    for (const [key] of t.mock.calls) expect(messages, key).toHaveProperty(key);
  });
  it("keeps the newest 50", () => {
    const list = Array.from({ length: 60 }, (_, i) =>
      notificationFromRow({ id: String(i), kind: "x", created_at: new Date(i * 1000).toISOString() }));
    expect(newestFirst(list)).toHaveLength(50);
    expect(newestFirst(list)[0]!.id).toBe("59");
  });
});

it("writes degrees and file names", () => {
  expect([12.0999, 29.99999].map(formatDegree)).toEqual(["12°05'", "29°59'"]);
  expect(reportName("Kundli", "Asha  Rao!")).toBe("AstraVvya_Kundli_Asha_Rao");
  expect(reportName("Kundli", "आशा")).toBe("AstraVvya_Kundli_report");
});
