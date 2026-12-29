"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";

import { useSession } from "@/components/session/session-provider";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { Lang } from "@/i18n/routing";
import { saveLanguage } from "@/lib/session";

const OPTIONS: { code: Lang; glyph: string; name: string }[] = [
  { code: "hi", glyph: "अ", name: "हिन्दी" },
  { code: "mr", glyph: "म", name: "मराठी" },
  { code: "gu", glyph: "ગ", name: "ગુજરાતી" },
  { code: "en", glyph: "A", name: "English" },
];

export const languageName = (code: string) =>
  OPTIONS.find((o) => o.code === code)?.name ?? "English";

/** Changes the language in the address and saves it on the profile. */
export function LanguageSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const { user } = useSession();
  const [, startTransition] = useTransition();

  const pick = (code: Lang) => {
    onClose();
    if (user) {
      // The switch still applies here if saving fails.
      saveLanguage(user.id, code).catch(() => {});
    }
    const search = params.toString();
    startTransition(() => {
      router.replace(path + (search ? `?${search}` : ""), { locale: code });
    });
  };

  return (
    <Sheet open={open} onClose={onClose} title={t("languageTitle")}>
      <ul className="space-y-2.5">
        {OPTIONS.map(({ code, glyph, name }) => {
          const selected = code === locale;
          return (
            <li key={code}>
              <button
                type="button"
                lang={code}
                aria-current={selected ? "true" : undefined}
                onClick={() => pick(code)}
                className={`pressable flex w-full items-center gap-3 rounded-card border px-3.5 py-3 text-left ${selected ? "border-accent-light bg-accent-tint ring-1 ring-accent-light" : "border-border bg-surface"}`}
              >
                <span
                  aria-hidden
                  className={`t-card-title grid size-[38px] place-items-center rounded-full ${selected ? "bg-accent text-white" : "bg-surface-muted text-text-primary"}`}
                >
                  {glyph}
                </span>
                <span className="t-card-title flex-1 text-text-primary">
                  {name}
                </span>
                {selected && (
                  <Icon name="check_circle_rounded" className="text-accent" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/** Button that opens the language sheet. [dark] is for night headers. */
export function LanguageButton({ dark = false }: { dark?: boolean }) {
  const t = useTranslations();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${t("languageTitle")}: ${languageName(locale)}`}
        className={`inline-flex h-11 items-center gap-1.5 rounded-pill border px-3 text-xs font-bold ${dark ? "border-white/35 bg-white/20 text-white" : "border-border bg-surface text-text-primary hover:bg-surface-muted"}`}
      >
        <Icon name="translate_rounded" size={16} />
        {languageName(locale)}
      </button>
      <LanguageSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
