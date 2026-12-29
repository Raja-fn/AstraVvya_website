"use client";

import { useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { Link, usePathname } from "@/i18n/navigation";

import { activeNav, NAV } from "./nav-items";

/**
 * Floating white bar with the app's five tabs. The middle one (Store) is a
 * raised gradient circle. Phones only.
 */
export function BottomNavBar({ current }: { current: number }) {
  const t = useTranslations();
  return (
    <nav
      aria-label={t("webMainMenu")}
      className="relative mx-4 flex h-[88px] items-end"
    >
      <ul className="flex h-[68px] w-full rounded-sheet border border-border bg-surface shadow-card">
        {NAV.map((item, i) => {
          const selected = i === current;
          const label = t(item.label);
          if (i === 2) {
            return (
              <li key={item.href} className="relative flex-1">
                <Link
                  href={item.href}
                  aria-current={selected ? "page" : undefined}
                  className="t-nav flex h-full items-end justify-center rounded-card pb-3 font-bold text-accent"
                >
                  <span
                    className={`pressable absolute left-1/2 grid -translate-x-1/2 place-items-center rounded-full border-4 border-surface bg-accent-gradient text-white shadow-glow ${selected ? "-top-6 size-[62px]" : "-top-5 size-[58px]"}`}
                  >
                    <Icon name={selected ? item.active : item.icon} size={26} />
                  </span>
                  {label}
                </Link>
              </li>
            );
          }
          return (
            <li key={item.href} className="min-w-0 flex-1">
              <Link
                href={item.href}
                aria-current={selected ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center rounded-card ${selected ? "text-accent" : "text-text-tertiary"}`}
              >
                <span
                  aria-hidden
                  className={`mb-[5px] h-[3px] rounded-full bg-accent-bright transition-[width] duration-200 ${selected ? "w-[18px]" : "w-0"}`}
                />
                <Icon
                  name={selected ? item.active : item.icon}
                  size={23}
                  className={`transition-transform duration-300 ${selected ? "scale-[1.12]" : ""}`}
                />
                <span
                  className={`t-nav mt-[3px] max-w-full truncate px-0.5 ${selected ? "font-bold" : "font-medium"}`}
                >
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden *:pointer-events-auto">
      <BottomNavBar current={activeNav(path)} />
    </div>
  );
}
