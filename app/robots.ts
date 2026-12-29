import type { MetadataRoute } from "next";

import { env } from "@/lib/env";

/**
 * Private pages say "noindex" themselves. They aren't blocked here, because
 * a search engine must open a page to see that.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/auth/" },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
