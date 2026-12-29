import type { MetadataRoute } from "next";

import { fetchAstrologers } from "@/lib/astrologers";
import { env } from "@/lib/env";
import { fetchPackages, fetchTemples } from "@/lib/pooja";
import { FIXED_PAGES, sitemapEntries } from "@/lib/sitemap";
import { fetchProducts } from "@/lib/store";
import { supabasePublic } from "@/lib/supabase/server";

export const revalidate = 3600;

/** Every page search engines should find. A failed refresh keeps the last one. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = supabasePublic(revalidate);
  const [pandits, temples, packages, products] = await Promise.all([
    fetchAstrologers(db),
    fetchTemples(db),
    fetchPackages(db),
    fetchProducts(db),
  ]);
  return sitemapEntries(env.siteUrl, [
    ...FIXED_PAGES,
    ...pandits.map((p) => `/pandit/${p.id}`),
    ...temples.map((t) => `/pooja/mandir/${t.slug}`),
    ...packages.map((p) => `/pooja/package/${p.id}`),
    ...products.map((p) => `/store/product/${p.id}`),
  ]);
}
