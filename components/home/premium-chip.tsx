"use client";

import { useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";

import { useIsPremium } from "./use-home";

/** "Premium" for a member, or "Get Premium". Opens the tab. */
export function PremiumChip() {
  const t = useTranslations();
  const active = useIsPremium();
  return (
    <Link
      href="/premium"
      className="t-button-small relative inline-flex h-8 items-center gap-1 rounded-pill bg-gold-gradient px-2.5 text-ink after:absolute after:inset-x-0 after:-inset-y-1.5"
    >
      <Icon name="workspace_premium" size={16} />
      {active ? t("premiumMember") : t("premiumGet")}
    </Link>
  );
}
