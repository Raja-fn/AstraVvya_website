import { routing } from "@/i18n/routing";

import { SIGNS } from "./horoscope";

/** Pages anyone can open that don't depend on what's in the database. */
export const FIXED_PAGES = [
  "/", "/chat", "/poojas", "/store", "/premium", "/horoscope",
  ...SIGNS.map((s) => `/horoscope/${s}`),
  "/panchang", "/muhurat", "/numerology", "/wedding", "/community",
  "/community/pandits", "/live", "/profile/help", "/profile/terms",
  "/profile/privacy",
];

/** One entry per page and language, each naming its other languages. */
export function sitemapEntries(siteUrl: string, paths: string[]) {
  const at = (lang: string, path: string) =>
    `${siteUrl}/${lang}${path === "/" ? "" : path}`;
  return paths.flatMap((path) => {
    const languages = {
      ...Object.fromEntries(routing.locales.map((l) => [l, at(l, path)])),
      "x-default": at(routing.defaultLocale, path),
    };
    return routing.locales.map((l) => ({
      url: at(l, path),
      alternates: { languages },
    }));
  });
}
