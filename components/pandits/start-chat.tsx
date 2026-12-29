"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";

import { usePay } from "@/components/payments/use-pay";
import { useSession, useUserId } from "@/components/session/session-provider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppChip } from "@/components/ui/chips";
import { InfoBanner } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { QueryView } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import type { Astrologer } from "@/lib/astrologers";
import { formatMoney, perMinute } from "@/lib/money";
import { CHAT_MINUTES, fetchChatTerms, startConsultation } from "@/lib/premium";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh, useQuery } from "@/lib/use-query";

let asked: Astrologer | null = null;
const listeners = new Set<() => void>();
const ask = (pandit: Astrologer | null) => {
  asked = pandit;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/** Asks people to sign in first, then shows how the chat is paid for. */
export function useStartChat() {
  const router = useRouter();
  const { status } = useSession();
  return (pandit: Astrologer) => {
    if (status === "signedIn") ask(pandit);
    else router.push(`/login?next=${encodeURIComponent(`/pandit/${pandit.id}`)}`);
  };
}

type Choice = { passId?: string } | { buy: number };

function Choices({
  pandit: a,
  onChoose,
}: {
  pandit: Astrologer;
  onChoose: (c: Choice) => void;
}) {
  const t = useTranslations();
  const userId = useUserId();
  const [minutes, setMinutes] = useState<number>(CHAT_MINUTES[1]);
  const terms = useQuery(userId && `chat-terms:${userId}:${a.id}`, () =>
    fetchChatTerms(supabase(), a.id),
  );
  // Never act on old terms: a chat paid for elsewhere must show here.
  const query = terms.loading ? { ...terms, data: undefined } : terms;
  const start = (passId?: string) => (
    <PrimaryButton label={t("startChatButton")} onClick={() => onChoose({ passId })} />
  );
  return (
    <QueryView query={query}>
      {(x) =>
        x.kind === "premium" ? (
          <div className="space-y-4">
            <InfoBanner icon="workspace_premium">{t("startChatPremium")}</InfoBanner>
            {start()}
          </div>
        ) : x.kind === "pass" ? (
          <div className="space-y-4">
            <InfoBanner icon="check_circle_outline">
              {t("startChatPaid", { minutes: x.minutes })}
            </InfoBanner>
            {start(x.id)}
          </div>
        ) : (
          <div>
            {x.freeMinutes > 0 && (
              <div className="mb-5 space-y-3">
                <InfoBanner icon="redeem_outlined">
                  {t("startChatFree", { minutes: x.freeMinutes })}
                </InfoBanner>
                {start()}
              </div>
            )}
            <PrimaryButton
              icon="workspace_premium"
              label={t("startChatGetPremium")}
              href="/get-premium"
            />
            <p id="chat-length" className="t-label mt-4 mb-2 text-text-primary">
              {t("startChatOrPay")}
            </p>
            <div role="group" aria-labelledby="chat-length" className="flex flex-wrap gap-2">
              {CHAT_MINUTES.map((m) => (
                <AppChip
                  key={m}
                  label={`${t("poojaMinutes", { count: m })} · ${formatMoney(a.chatRatePaise * m)}`}
                  selected={minutes === m}
                  onClick={() => setMinutes(m)}
                />
              ))}
            </div>
            <SecondaryButton
              className="mt-3"
              label={t("startChatPay", { amount: formatMoney(a.chatRatePaise * minutes) })}
              onClick={() => onChoose({ buy: minutes })}
            />
          </div>
        )
      }
    </QueryView>
  );
}

/** The sheet that [useStartChat] opens. Once on each page with a chat button. */
export function StartChatSheet() {
  const t = useTranslations();
  const lang = useLocale();
  const router = useRouter();
  const showError = useShowError();
  const { pay, ui } = usePay();
  const pandit = useSyncExternalStore(subscribe, () => asked, () => null);

  const choose = async (a: Astrologer, choice: Choice) => {
    // Razorpay's window can't open over a dialog.
    ask(null);
    try {
      let passId: string | undefined;
      if ("buy" in choice) {
        const result = await pay({
          fn: "create-chat-order",
          body: { astrologer_id: a.id, minutes: choice.buy },
          phoneKey: "phone",
          table: "chat_passes",
          idKey: "pass_id",
          prefill: {},
        });
        if (!result) return;
        if (result.outcome === "pending") {
          showToast(t("chatPassPending"), { ms: 10_000 });
          return;
        }
        passId = result.id;
      } else {
        passId = choice.passId;
      }
      const id = await startConsultation(supabase(), a.id, passId);
      router.push(`/chat/session/${id}`);
    } catch (e) {
      showError(e);
    } finally {
      refresh("chat-terms:");
    }
  };

  return (
    <>
      <Sheet
        open={!!pandit}
        onClose={() => ask(null)}
        title={pandit ? t("startChatTitle", { name: pandit.name }) : undefined}
      >
        {pandit && (
          <>
            <p className="t-caption text-text-secondary">
              {t("startChatRate", { rate: perMinute(pandit.chatRatePaise, lang) })}
            </p>
            <p className="t-caption mb-4 text-text-secondary">{t("startChatShared")}</p>
            <Choices pandit={pandit} onChoose={(c) => void choose(pandit, c)} />
          </>
        )}
      </Sheet>
      {ui}
    </>
  );
}
