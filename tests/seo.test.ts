import { describe, expect, it } from "vitest";

import { isPrivatePath } from "@/lib/private-paths";
import { FIXED_PAGES, sitemapEntries } from "@/lib/sitemap";
import { productFromRow } from "@/lib/store";
import { productData, scriptJson } from "@/lib/structured-data";

describe("sitemap", () => {
  it("lists each page in the four languages, with links between them", () => {
    const entries = sitemapEntries("https://x.in", ["/", "/store"]);
    expect(entries.map((e) => e.url)).toEqual([
      "https://x.in/en", "https://x.in/hi", "https://x.in/mr", "https://x.in/gu",
      "https://x.in/en/store", "https://x.in/hi/store", "https://x.in/mr/store", "https://x.in/gu/store",
    ]);
    expect(entries[5]!.alternates.languages).toMatchObject({ mr: "https://x.in/mr/store", "x-default": "https://x.in/en/store" });
  });
  it("has no private pages", () => {
    expect(FIXED_PAGES.filter(isPrivatePath)).toEqual([]);
    expect(new Set(FIXED_PAGES).size).toBe(FIXED_PAGES.length);
  });
});

describe("structured data", () => {
  const p = productFromRow({ id: "1", name: "Mala", name_hi: "माला", price_paise: 49950, image_urls: [], stock: 0 });
  it("tells the price in rupees and whether it's in stock", () => {
    expect(productData(p, "hi")).toMatchObject({
      name: "माला", offers: { price: "499.50", priceCurrency: "INR", availability: "https://schema.org/OutOfStock" },
    });
    expect(productData({ ...p, stock: null }, "en").offers.availability).toContain("InStock");
  });
  it("can't break out of its script tag", () => {
    expect(scriptJson({ name: "</script><script>alert(1)" })).not.toContain("<");
  });
});
