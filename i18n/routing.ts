import { defineRouting } from "next-intl/routing";

export const locales = ["en", "hi", "mr", "gu"] as const;
export type Lang = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
  // hreflang links are written per page (lib/seo.ts), with full URLs.
  alternateLinks: false,
});
