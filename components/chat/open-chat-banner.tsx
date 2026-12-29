"use client";

import { useTranslations } from "next-intl";

import { StatusBanner } from "@/components/ui/misc";
import { useRouter } from "@/i18n/navigation";

import { useOpenConsultation } from "./use-chat";

/** Leads back to a chat the user left open. */
export function OpenChatBanner() {
  const t = useTranslations();
  const router = useRouter();
  const open = useOpenConsultation().data;
  if (!open) return null;
  return (
    <div className="page pt-3">
      <StatusBanner
        icon="chat_bubble_outline"
        message={t(open.status === "active" ? "openChatActive" : "openChatWaiting")}
        actionLabel={t("openChatOpen")}
        onAction={() => router.push(`/chat/session/${open.id}`)}
      />
    </div>
  );
}
