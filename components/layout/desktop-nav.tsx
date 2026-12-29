"use client";

import { useTranslations } from "next-intl";
import { Suspense } from "react";

import { useHasUnread } from "@/components/notifications/use-notifications";
import { useSession } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { BrandLogo } from "@/components/ui/brand-logo";
import { IconButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { Link, usePathname } from "@/i18n/navigation";

import { LanguageButton } from "./language-sheet";
import { activeNav, NAV } from "./nav-items";

/** Top navigation on tablets and desktops. */
export function DesktopNav() {
  const t = useTranslations();
  const path = usePathname();
  const current = activeNav(path);
  const { status } = useSession();
  const unread = useHasUnread();
  return (
    <header className="sticky top-0 z-40 hidden border-b border-border bg-surface/95 backdrop-blur md:block">
      <div className="page flex h-[68px] items-center gap-2 lg:gap-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-control text-text-primary"
        >
          <BrandLogo size={36} />
          <span className="t-app-bar hidden lg:block">{t("appName")}</span>
        </Link>
        <nav aria-label={t("webMainMenu")} className="flex-1">
          <ul className="flex lg:gap-1">
            {NAV.map((item, i) => {
              const selected = i === current;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={path === item.href ? "page" : undefined}
                    className={`flex h-11 items-center gap-2 rounded-pill px-3 text-sm font-semibold transition-colors lg:px-4 ${selected ? "bg-accent-soft text-accent" : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"}`}
                  >
                    <Icon name={selected ? item.active : item.icon} size={20} />
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <Suspense>
          <LanguageButton />
        </Suspense>
        {status === "signedOut" ? (
          <Link
            href="/login"
            className="t-button-small inline-flex h-11 items-center rounded-pill bg-accent-gradient px-5 text-white shadow-soft"
          >
            {t("webSignIn")}
          </Link>
        ) : (
          <>
            <span className="relative">
              <IconButton
                icon="notifications_none"
                label={t(unread ? "homeNotificationsUnread" : "notificationsTitle")}
                href="/notifications"
              />
              {unread && (
                <span className="pointer-events-none absolute top-2.5 right-2.5 size-2 rounded-full bg-danger" />
              )}
            </span>
            <Link
              href="/profile"
              aria-label={t("homeAccount")}
              className="rounded-full bg-gold-gradient p-0.5"
            >
              <Avatar size={38} />
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
