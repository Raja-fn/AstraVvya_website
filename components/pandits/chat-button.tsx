"use client";

import { useTranslations } from "next-intl";

import { useSession } from "@/components/session/session-provider";
import {
  GradientPill,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/buttons";
import { useRouter } from "@/i18n/navigation";
import { waitMinutes, type Astrologer } from "@/lib/astrologers";
import { showToast } from "@/lib/toast";
import { useNow } from "@/lib/use-now";

/** Asks people to sign in first, then opens the chat with this pandit. */
export function useStartChat() {
  const t = useTranslations();
  const router = useRouter();
  const { status } = useSession();
  return (pandit: Astrologer) => {
    if (status !== "signedIn") {
      router.push(`/login?next=${encodeURIComponent(`/pandit/${pandit.id}`)}`);
      return;
    }
    // Paid chats are built in phases 4 and 5.
    showToast(t("homeComingSoon"));
  };
}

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
