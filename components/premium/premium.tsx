"use client";

import { useLocale, useTranslations } from "next-intl";

import { usePremium } from "@/components/home/use-home";
import { useSession } from "@/components/session/session-provider";
import { GoldButton, SecondaryButton } from "@/components/ui/buttons";
import { Icon, type IconName } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { StarField } from "@/components/ui/night-sky";
import { LoadingView } from "@/components/ui/states";
import { formatDate } from "@/lib/dates";
import { PLAY_STORE_URL } from "@/lib/env";

const MANAGE_URL =
  "https://play.google.com/store/account/subscriptions?sku=premium_monthly&package=com.astravvya.app";

/** What the app shows until Google Play has told it the price. */
const PRICE = "₹299";

/**
 * What Premium gives and whether the user has it. It's bought through
 * Google Play, so this page sends people to the Android app.
 */
export function Premium() {
  const t = useTranslations();
  const lang = useLocale();
  const { status } = useSession();
  const { data, loading } = usePremium();
  const active = data?.active ?? false;
  const benefits: [IconName, string, string][] = [
    ["forum_outlined", t("premiumChatTitle"), t("premiumChatBody")],
    ["auto_awesome_outlined", t("premiumAiTitle"), t("premiumAiBody")],
    ["picture_as_pdf_outlined", t("premiumPdfTitle"), t("premiumPdfBody")],
  ];
  return (
    <div className="page-narrow space-y-6 pt-3 pb-8">
      <section className="relative overflow-hidden rounded-card bg-night-card p-5 text-white shadow-card md:p-8">
        <StarField />
        <div className="relative">
          <Icon name="workspace_premium" size={40} className="text-gold" />
          <h2 className="t-screen-title mt-2.5">
            {active ? t("premiumActive") : t("premiumHeadline")}
          </h2>
          <p className="t-body mt-1.5 text-gold">
            {active && data?.expiresAt
              ? t("premiumUntil", { date: formatDate(data.expiresAt, lang) })
              : active
                ? t("premiumMember")
                : t("premiumPrice", { price: PRICE })}
          </p>
        </div>
      </section>
      <ul className="space-y-3.5">
        {benefits.map(([icon, title, body]) => (
          <li key={title} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <Icon name={icon} />
            </span>
            <div>
              <h3 className="t-card-title text-text-primary">{title}</h3>
              <p className="t-caption mt-0.5 text-text-secondary">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      {status === "signedIn" && loading && !data ? (
        <LoadingView />
      ) : active ? (
        data?.platform === "google_play" && (
          <SecondaryButton
            icon="settings_outlined"
            label={t("premiumManage")}
            href={MANAGE_URL}
          />
        )
      ) : (
        <div className="space-y-3">
          <GoldButton
            label={t("webPremiumInApp")}
            className="px-2! text-[14px]! min-[400px]:text-[16px]!"
            href={PLAY_STORE_URL}
          />
          <StatusBanner message={t("premiumNotOnPlay")} />
        </div>
      )}
    </div>
  );
}
