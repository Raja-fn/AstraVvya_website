"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import { TopBar } from "@/components/layout/top-bar";
import { useAstrologers } from "@/components/pandits/use-astrologers";
import { useUserId } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppTextArea } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { EmptyView, QueryView } from "@/components/ui/states";
import {
  elapsedSeconds,
  endConsultation,
  formatTimer,
  rateConsultation,
  respondConsultation,
  type Consultation,
} from "@/lib/consultations";
import { formatMoney, perMinute } from "@/lib/money";
import { supabase } from "@/lib/supabase/client";
import { useShowError } from "@/lib/use-messages";

import { ActiveChat } from "./active-chat";
import { putConsultation, useConsultation } from "./use-chat";

interface Side {
  c: Consultation;
  isAstrologer: boolean;
  other: { name: string; photo: string | null };
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <TopBar title={title} narrow backTo="/chat" />
      <div className="page-narrow py-5">{children}</div>
    </>
  );
}

function Waiting({ c, isAstrologer, other }: Side) {
  const t = useTranslations();
  const lang = useLocale();
  const showError = useShowError();
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const run = async (which: "yes" | "no", action: () => Promise<Consultation>) => {
    setBusy(which);
    try {
      putConsultation(await action());
    } catch (e) {
      showError(e);
      setBusy(null);
    }
  };
  return (
    <Page title={t("chatRequest")}>
      <div role="status" className="flex flex-col items-center py-12 text-center md:py-16">
        <span className="grid size-[168px] place-items-center rounded-full bg-accent-soft/60">
          <span className="grid size-[124px] place-items-center rounded-full bg-accent-soft">
            <span className="flex rounded-full border-4 border-surface shadow-glow">
              <Avatar src={other.photo} size={84} />
            </span>
          </span>
        </span>
        <h2 className="t-section mt-6 text-text-primary">
          {t(isAstrologer ? "chatWantsToChat" : "chatWaiting", { name: other.name })}
        </h2>
        <p className="t-caption mt-2 text-text-secondary">
          {isAstrologer
            ? t("chatRate", { rate: perMinute(c.ratePaise, lang) }) +
              (c.freeSeconds > 0
                ? t("chatFreeForThem", { minutes: Math.floor(c.freeSeconds / 60) })
                : "")
            : t("chatNotChargedYet")}
        </p>
        <Icon name="hourglass_top_rounded" size={30} className="mt-6 text-accent" />
      </div>
      {isAstrologer ? (
        <div className="space-y-3">
          <PrimaryButton
            label={t("chatAccept")}
            isLoading={busy === "yes"}
            disabled={busy !== null}
            onClick={() => void run("yes", () => respondConsultation(supabase(), c.id, true))}
          />
          <SecondaryButton
            tone="danger"
            label={t("chatDecline")}
            isLoading={busy === "no"}
            disabled={busy !== null}
            onClick={() => void run("no", () => respondConsultation(supabase(), c.id, false))}
          />
        </div>
      ) : (
        <SecondaryButton
          tone="danger"
          label={t("chatCancelRequest")}
          isLoading={busy === "no"}
          onClick={() => void run("no", () => endConsultation(supabase(), c.id))}
        />
      )}
    </Page>
  );
}

function Cancelled({ c, isAstrologer, other: { name } }: Side) {
  const t = useTranslations();
  const message =
    c.endReason === "declined"
      ? isAstrologer
        ? t("chatYouDeclined")
        : t("chatTheyDeclined", { name })
      : c.endReason === "timeout"
        ? isAstrologer
          ? t("chatExpired")
          : t("chatNoAnswer", { name })
        : t(isAstrologer ? "chatUserCancelled" : "chatYouCancelled");
  return (
    <Page title={t("chatRequest")}>
      <EmptyView
        title={t("chatNone")}
        message={`${message} ${t("chatNotCharged")}`}
        actionLabel={t("commonBack")}
        actionHref={isAstrologer ? "/astrologer" : "/chat"}
      />
    </Page>
  );
}

function Rating({ c, name }: { c: Consultation; name: string }) {
  const t = useTranslations();
  const showError = useShowError();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"open" | "sending" | "done">("open");
  const submit = async () => {
    setState("sending");
    try {
      await rateConsultation(supabase(), c.id, stars, comment);
      setState("done");
    } catch (e) {
      showError(e);
      setState("open");
    }
  };
  if (state === "done") {
    return (
      <AppCard>
        <p role="status" className="t-body-strong text-text-primary">
          {t("chatThanks")}
        </p>
      </AppCard>
    );
  }
  return (
    <AppCard>
      <h2 id="rate" className="t-card-title text-text-primary">
        {t("chatHowWas", { name })}
      </h2>
      <div role="group" aria-labelledby="rate" className="mt-2 mb-3 -ml-2.5 flex text-busy">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={t("chatStars", { count: n })}
            aria-pressed={n === stars}
            onClick={() => setStars(n)}
            className="pressable grid size-12 place-items-center rounded-full"
          >
            <Icon name={n <= stars ? "star" : "star_border"} size={28} />
          </button>
        ))}
      </div>
      <AppTextArea
        rows={3}
        maxLength={1000}
        aria-label={t("chatComment")}
        placeholder={t("chatComment")}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <PrimaryButton
        className="mt-3"
        label={t("chatSubmitRating")}
        disabled={stars === 0}
        isLoading={state === "sending"}
        onClick={() => void submit()}
      />
    </AppCard>
  );
}

function Summary({ c, isAstrologer, other: { name } }: Side) {
  const t = useTranslations();
  const reason =
    c.endReason === "insufficient_balance"
      ? t("chatEndedBalance")
      : c.endReason === "time_up"
        ? t("chatEndedTimeUp")
        : (c.endReason === "astrologer_ended") === isAstrologer
          ? t("chatYouEnded")
          : isAstrologer
            ? t("chatUserEnded")
            : t("chatTheyEnded", { name });
  const freeMinutes = Math.floor(Math.min(c.billedSeconds, c.freeSeconds) / 60);
  const rows: [string, string][] = [
    [t("chatDuration"), formatTimer(elapsedSeconds(c, Date.parse(c.endedAt ?? c.startedAt ?? "")))],
    [t("chatMinutesBilled"), String(Math.floor(c.billedSeconds / 60))],
  ];
  if (freeMinutes > 0) rows.push([t("chatFreeMinutes"), String(freeMinutes)]);
  rows.push(
    c.billing === "premium"
      ? [t("chatCharged"), t("chatIncludedPremium")]
      : [t(isAstrologer ? "chatChargedUser" : "chatCharged"), formatMoney(c.billedPaise)],
  );
  if (isAstrologer) rows.push([t("chatYouEarned"), formatMoney(c.payoutPaise)]);
  return (
    <Page title={t("chatSummary")}>
      <div className="space-y-3.5">
        <AppCard>
          <h2 className="t-card-title text-text-primary">{t("startChatTitle", { name })}</h2>
          <p className="t-caption text-text-secondary">{reason}</p>
          <dl className="mt-3 border-t border-divider pt-2">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-1">
                <dt className="t-body">{label}</dt>
                <dd className="t-body-strong text-text-primary">{value}</dd>
              </div>
            ))}
          </dl>
        </AppCard>
        {!isAstrologer && <Rating c={c} name={name} />}
        <SecondaryButton label={t("chatDone")} href={isAstrologer ? "/astrologer" : "/chat"} />
      </div>
    </Page>
  );
}

/** A consultation from request to rating, for either side. */
export function ChatSession({ id }: { id: string }) {
  const t = useTranslations();
  const myId = useUserId();
  const consultation = useConsultation(id);
  const pandits = useAstrologers();
  return (
    <QueryView
      query={consultation}
      loading={
        <Page title={t("navChat")}>
          <QueryView query={{ ...consultation, loading: true }}>{() => null}</QueryView>
        </Page>
      }
    >
      {(c) => {
        if (!c || !myId) {
          return (
            <Page title={t("navChat")}>
              <EmptyView title={t("chatNotFound")} />
            </Page>
          );
        }
        const isAstrologer = c.astrologerId === myId;
        const pandit = pandits.data?.find((a) => a.id === c.astrologerId);
        const side: Side = {
          c,
          isAstrologer,
          other: isAstrologer
            ? { name: c.userName, photo: null }
            : {
                name: pandit?.name ?? t("chatAstrologer"),
                photo: pandit?.photoUrl ?? null,
              },
        };
        switch (c.status) {
          case "requested":
            return <Waiting {...side} />;
          case "active":
            return <ActiveChat {...side} myId={myId} />;
          case "ended":
            return <Summary {...side} />;
          default:
            return <Cancelled {...side} />;
        }
      }}
    </QueryView>
  );
}
