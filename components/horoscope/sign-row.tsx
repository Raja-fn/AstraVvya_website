"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";

import { ZodiacIcon } from "@/components/ui/zodiac-icon";
import { Link } from "@/i18n/navigation";
import { signKey, SIGNS } from "@/lib/horoscope";

/** The twelve signs, each a link to its horoscope. */
export function SignRow({ selected }: { selected: number | null }) {
  const t = useTranslations();
  const rail = useRef<HTMLUListElement>(null);
  // Brings the selected sign into view without moving the page.
  useEffect(() => {
    const el = rail.current;
    const item = selected ? el?.children[selected - 1] : null;
    if (!el || !(item instanceof HTMLElement)) return;
    el.scrollLeft =
      item.offsetLeft - el.offsetLeft - (el.clientWidth - item.clientWidth) / 2;
  }, [selected]);
  return (
    <nav aria-label={t("webAllSigns")}>
      <ul ref={rail} className="rail relative snap-none px-2 py-1 xl:justify-between xl:px-0">
        {SIGNS.map((slug, i) => {
          const sign = i + 1;
          const on = sign === selected;
          return (
            <li key={slug}>
              <Link
                href={`/horoscope/${slug}`}
                scroll={false}
                aria-current={on ? "page" : undefined}
                className="flex min-w-[76px] flex-col items-center gap-1.5 rounded-chip px-1 py-2"
              >
                <span
                  className={`grid size-14 place-items-center rounded-full transition-colors ${on ? "border-[3px] border-surface bg-accent-gradient text-white shadow-glow" : "border border-border bg-surface text-accent shadow-soft hover:border-accent-light"}`}
                >
                  <ZodiacIcon sign={sign} />
                </span>
                <span
                  className={`t-caption-small ${on ? "font-bold text-accent" : "font-medium text-text-secondary"}`}
                >
                  {t(signKey(sign))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
