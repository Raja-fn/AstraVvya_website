"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { IconButton } from "@/components/ui/buttons";
import { useRouter } from "@/i18n/navigation";

/**
 * 56px bar with a round back button, the title and actions. [backTo] is
 * where back goes when the page was opened directly.
 */
export function TopBar({
  title,
  titleNode,
  actions,
  backTo = "/",
  showBack = true,
  narrow = false,
}: {
  title?: string;
  titleNode?: ReactNode;
  actions?: ReactNode;
  backTo?: string;
  showBack?: boolean;
  narrow?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const goBack = () => {
    // Only go back within this site.
    const inside =
      window.history.length > 1 &&
      (document.referrer === "" ||
        new URL(document.referrer).origin === window.location.origin) &&
      window.sessionStorage.getItem("av:moved") === "1";
    if (inside) router.back();
    else router.push(backTo);
  };
  return (
    <div className="sticky top-0 z-30 bg-background/95 backdrop-blur md:static md:bg-transparent md:pt-6 md:backdrop-blur-none">
      <div
        className={`${narrow ? "page-narrow" : "page"} flex h-14 items-center gap-2`}
      >
        {showBack && (
          <IconButton
            icon="arrow_back_ios_new_rounded"
            size={18}
            label={t("commonBack")}
            bordered
            onClick={goBack}
            className="-ml-2 text-text-primary md:ml-0"
          />
        )}
        {titleNode ?? (
          <h1 className="t-app-bar min-w-0 flex-1 truncate text-text-primary md:t-screen-title">
            {title}
          </h1>
        )}
        {actions}
      </div>
    </div>
  );
}
