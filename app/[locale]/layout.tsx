import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { DesktopNav } from "@/components/layout/desktop-nav";
import { TrackNavigation } from "@/components/layout/track-navigation";
import { Messages } from "@/components/messages";
import { NotificationsWatch } from "@/components/notifications/use-notifications";
import { PanditWatch } from "@/components/pandit-area/use-pandit";
import { SessionGate } from "@/components/session/session-gate";
import { SessionProvider } from "@/components/session/session-provider";
import { CartOwner } from "@/components/store/cart-bar";
import { Toaster } from "@/components/ui/toaster";
import { routing } from "@/i18n/routing";
import { env } from "@/lib/env";

import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0e1230",
  viewportFit: "cover",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale });
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: t("webTitle"), template: `%s | ${t("appName")}` },
    description: t("webDescription"),
    applicationName: t("appName"),
    openGraph: {
      siteName: t("appName"),
      type: "website",
      images: ["/og.png"],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <html lang={locale} className={`${jakarta.variable} ${fraunces.variable}`}>
      <body>
        <a
          href="#main"
          className="t-button-small sr-only z-50 rounded-control bg-accent px-4 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          {t("webSkip")}
        </a>
        <Messages>
          <SessionProvider>
            <TrackNavigation />
            <SessionGate />
            <CartOwner />
            <NotificationsWatch />
            <PanditWatch />
            <DesktopNav />
            <main id="main">{children as ReactNode}</main>
            <Toaster />
          </SessionProvider>
        </Messages>
      </body>
    </html>
  );
}
