import { describe, expect, it } from "vitest";

import { consultationFromRow } from "@/lib/consultations";
import { mediaProblem } from "@/lib/media";
import { myPackageFromRow, NEW_PACKAGE, packageProblem, packageRow } from "@/lib/my-packages";
import {
  applicationFromRow,
  applicationProblems,
  applicationRow,
  EMPTY_APPLICATION,
  listingFromRow,
  monthEarnings,
  panditPhone,
  type ApplicationForm,
} from "@/lib/pandit";

const good: ApplicationForm = {
  photoUrl: "https://x/p.jpg",
  name: " Acharya Dev ",
  phone: "98765 43210",
  city: "Pune",
  years: "12",
  bio: "Trained in Kashi for ten years in Vedic ritual.",
  languages: ["Sanskrit", "Hindi"],
  skills: ["Puja", "Vedic"],
  services: [{ kind: "puja", title: "Puja", description: " Any ", durationMinutes: 60, pricePaise: 999 }],
};

describe("pandit application", () => {
  it("reads phone numbers like the app", () => {
    expect(panditPhone("98765 43210")).toBe("+919876543210");
    expect(panditPhone("+44 7911 123456")).toBe("+447911123456");
    expect(panditPhone("12345")).toBeNull();
    expect(panditPhone("1234567890123456")).toBeNull();
  });

  it("names every field that needs fixing", () => {
    expect(Object.keys(applicationProblems(EMPTY_APPLICATION, false))).toEqual([
      "photo", "name", "phone", "years", "bio", "languages", "skills", "services",
    ]);
    expect(applicationProblems(good, true)).toEqual({});
    expect(applicationProblems({ ...good, years: "81" }, true)).toEqual({ years: "panditErrYears" });
    expect(applicationProblems({ ...good, years: "0" }, true)).toEqual({});
  });

  it("sends choices in the app's order and never a price", () => {
    const row = applicationRow(good);
    expect(row).toMatchObject({
      display_name: "Acharya Dev", phone: "+919876543210", languages: ["Hindi", "Sanskrit"], skills: ["Vedic", "Puja"], experience_years: 12,
    });
    expect(row.services).toEqual([{ kind: "puja", title: "Puja", description: "Any", duration_minutes: 60 }]);
    expect(Object.keys(row)).not.toContain("status");
  });

  it("shows a saved application again", () => {
    const app = applicationFromRow({ id: "a", ...applicationRow(good), status: "odd", admin_note: "" });
    expect(app.status).toBe("pending");
    expect(app.adminNote).toBeNull();
    expect(app.form.phone).toBe("9876543210");
    expect(app.form.services[0]?.durationMinutes).toBe(60);
  });
});

describe("dashboard", () => {
  it("lets only a verified pandit with permission post", () => {
    expect(listingFromRow({ id: "a", is_verified: true, can_post: true }).canPost).toBe(true);
    expect(listingFromRow({ id: "a", is_verified: false, can_post: true }).canPost).toBe(false);
    expect(listingFromRow({ id: "a", is_verified: true }).canPost).toBe(false);
  });

  it("adds up this month in India time", () => {
    const chat = (started_at: string | null, payout_paise: number, billing = "wallet", billed_seconds = 0) =>
      consultationFromRow({ id: "c", status: "ended", started_at, payout_paise, billing, billed_seconds });
    const now = new Date("2026-06-15T06:00:00Z");
    expect(
      monthEarnings(
        [
          // 31 May 20:00 UTC is already 1 June in India.
          chat("2026-05-31T20:00:00Z", 100),
          chat("2026-05-31T10:00:00Z", 1000),
          chat("2026-06-10T10:00:00Z", 200, "premium", 185),
          chat(null, 5000),
        ],
        [
          { completedAt: "2026-05-31T20:00:00Z", paise: 147_000 },
          { completedAt: "2026-05-31T10:00:00Z", paise: 9 },
        ],
        now,
      ),
    ).toEqual({ paise: 147_300, premiumMinutes: 3 });
  });
});

describe("pooja packages", () => {
  const p = { ...NEW_PACKAGE, title: "Satyanarayan Katha", rupees: "2100" };
  it("checks the same limits as the app", () => {
    expect(packageProblem(p)).toBeNull();
    expect(packageProblem({ ...p, title: " ab " })).toBe("packageNeedTitle");
    for (const rupees of ["", "50", "500001", "1e3"]) {
      expect(packageProblem({ ...p, rupees })).toBe("packageNeedPrice");
    }
    expect(packageProblem({ ...p, minutes: "14" })).toBe("packageNeedDuration");
    expect(packageProblem({ ...p, kind: "temple" })).toBe("packageNeedTemple");
    expect(packageProblem({ ...p, kind: "temple", templeSlug: "somnath" })).toBeNull();
  });

  it("sends paise, the lines that aren't empty, and a temple only at a temple", () => {
    const row = packageRow({ ...p, includes: "Samagri\n\n Prasad ", templeName: "X", templeCity: "Y" });
    expect(row).toMatchObject({ price_paise: 210_000, includes: ["Samagri", "Prasad"], temple_name: null, temple_slug: null });
    expect(row).not.toHaveProperty("status");
    expect(packageRow({ ...p, kind: "temple", templeName: "X ", templeCity: "Y" })).toMatchObject({ category: "temple", temple_name: "X" });
  });

  it("opens a saved package for changes", () => {
    const row = { id: "1", ...packageRow({ ...p, includes: "A\nB", isActive: false }), status: "rejected", admin_note: "Add a photo" };
    const mine = myPackageFromRow(row);
    expect(mine).toMatchObject({ status: "rejected", adminNote: "Add a photo", pricePaise: 210_000 });
    expect(mine.form).toMatchObject({ rupees: "2100", includes: "A\nB", isActive: false });
  });
});

it("takes only photos and videos the server accepts", () => {
  expect(mediaProblem({ type: "image/png", size: 1 }, false)).toBeNull();
  expect(mediaProblem({ type: "video/mp4", size: 1 }, false)).toBe("msgGeneric");
  expect(mediaProblem({ type: "video/x-msvideo", size: 1 }, true)).toBe("communityVideoError");
  expect(mediaProblem({ type: "video/mp4", size: 51 * 1024 * 1024 }, true)).toBe("mediaTooBig");
});
