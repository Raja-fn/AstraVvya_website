import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { MANDIR_PHOTOS, mandirPhoto, photoCredit } from "@/lib/mandir-photos";
import { packageFromRow, templeFromRow } from "@/lib/pooja";

describe("mandir photos", () => {
  it("has a file and a credit for each", () => {
    for (const [slug, credit] of Object.entries(MANDIR_PHOTOS)) {
      expect(existsSync(`public${mandirPhoto(slug)}`), slug).toBe(true);
      expect(credit!.author && credit!.licence && credit!.url).toMatch(/^https:/);
    }
  });

  it("only fills in when the admin hasn't set a photo", () => {
    expect(templeFromRow({ slug: "somnath" }).imageUrl).toBe("/images/mandirs/somnath.webp");
    expect(templeFromRow({ slug: "somnath", image_url: "https://x/a.jpg" }).imageUrl).toBe("https://x/a.jpg");
    expect(templeFromRow({ slug: "mangalnath" }).imageUrl).toBeNull();
    expect(packageFromRow({ kind: "temple", temple_slug: "kedarnath" }).imageUrl).toBe("/images/mandirs/kedarnath.webp");
    expect(packageFromRow({ kind: "home" }).imageUrl).toBeNull();
    expect(photoCredit("somnath", "https://x/a.jpg")).toBeUndefined();
  });
});
