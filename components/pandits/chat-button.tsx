"use client";

import { useTranslations } from "next-intl";

import {
  GradientPill,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { waitMinutes, type Astrologer } from "@/lib/astrologers";
import { useNow } from "@/lib/use-now";

import { useStartChat } from "./start-chat";

/** "Chat", "Wait 5m" or "Offline". */
export function ChatButton({
  pandit,
  compact = false,
}: {
  pandit: Astrologer;
  compact?: boolean;
}) {
  const t = useTranslations();
  const now = useNow();
  const start = useStartChat();
  if (pandit.status === "online") {
    const props = {
      label: t("homeChat"),
      icon: "chat_bubble_outline_rounded",
      "aria-label": `${t("homeChat")}: ${pandit.name}`,
      onClick: () => start(pandit),
    } as const;
    return compact ? <GradientPill {...props} /> : <PrimaryButton {...props} />;
  }
  return (
    <SecondaryButton
      compact={compact}
      expand={!compact}
      disabled
      label={
        pandit.status === "busy"
          ? t("astroWait", { minutes: waitMinutes(pandit, now) })
          : t("astroOffline")
      }
    />
  );
}
