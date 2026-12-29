import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import type { Lang } from "@/i18n/routing";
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
