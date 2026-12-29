import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { routing, type Lang } from "@/i18n/routing";
import type en from "@/messages/en.json";
import type web from "@/messages/web-en.json";

type Key = keyof typeof en | keyof typeof web;
type Params = { params: Promise<{ locale: string }> };

/** Lets the page render ahead of time in this language. */
export async function pageLocale({ params }: Params): Promise<Lang> {
  const locale = (await params).locale as Lang;
  setRequestLocale(locale);
  return locale;
}

/** Title for a page that search engines shouldn't list. */
export const privateMeta =
  (title: Key) =>
  async ({ params }: Params): Promise<Metadata> => {
    const t = await getTranslations({ locale: (await params).locale as Lang });
    return {
      title: t(title as "appName"),
      robots: { index: false, follow: false },
    };
  };

/**
 * Title, description, picture, canonical address and language versions of a
 * page anyone can open. [path] has no language prefix.
 */
export function publicMeta(
  locale: string,
  path: string,
  o: { title?: string; description?: string; image?: string | null } = {},
): Metadata {
  const at = (l: string) => `/${l}${path === "/" ? "" : path}`;
  const description = o.description?.replace(/\s+/g, " ").trim();
  const short =
    description && description.length > 160
      ? `${description.slice(0, 157).trimEnd()}…`
      : description || undefined;
  return {
    ...(o.title ? { title: o.title } : {}),
    ...(short ? { description: short } : {}),
    alternates: {
      canonical: at(locale),
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, at(l)])),
        "x-default": at(routing.defaultLocale),
      },
    },
    openGraph: {
      siteName: "AstraVvya",
      type: "website",
      locale,
      url: at(locale),
      ...(o.title ? { title: o.title } : {}),
      ...(short ? { description: short } : {}),
      images: [o.image || "/og.png"],
    },
  };
}
