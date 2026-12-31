"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { TopBar } from "@/components/layout/top-bar";
import { useGoLive } from "@/components/live/go-live";
import { useHasUnread } from "@/components/notifications/use-notifications";
import { useLogOut } from "@/components/profile/log-out";
import { Avatar } from "@/components/ui/avatar";
import { IconButton, PrimaryButton, SecondaryButton, TextButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { EmptyView, LoadingView, QueryView } from "@/components/ui/states";
import { Link, useRouter } from "@/i18n/navigation";
import type { Astrologer } from "@/lib/astrologers";
import {
  elapsedSeconds,
  formatTimer,
  respondConsultation,
  type Consultation,
} from "@/lib/consultations";
import { formatMoney, perMinute } from "@/lib/money";
import { fetchPoojaEarnings, monthEarnings, setOnline } from "@/lib/pandit";
import { PANDIT_SHARE } from "@/lib/payout";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { useSeconds } from "@/lib/use-now";
import { refresh, useQuery } from "@/lib/use-query";

import { PayoutCard } from "./payout";
import { putPanditChat, useIsPandit, useMyListing, usePanditChats } from "./use-pandit";

function StatusCard({ me }: { me: Astrologer }) {
  const t = useTranslations();
  const lang = useLocale();
  const showError = useShowError();
  const [saving, setSaving] = useState(false);
  const online = me.status === "online";
  const toggle = async () => {
    setSaving(true);
    try {
      await setOnline(supabase(), !online);
      refresh("my-listing:");
    } catch (e) {
      showError(e);
    }
    setSaving(false);
  };
  return (
    <AppCard>
      <div className="flex items-center gap-3">
        <Avatar src={me.photoUrl} size={48} status={me.status} />
        <div className="min-w-0">
          <h2 className="t-card-title truncate text-text-primary">{me.name}</h2>
          <p className="t-caption-small text-text-secondary">
            {`${perMinute(me.chatRatePaise, lang)} · ${t("dashChats", { count: me.ordersCount })}`}
          </p>
        </div>
      </div>
      <div className="mt-3" aria-live="polite">
        {!me.isVerified ? (
          <StatusBanner message={t("dashUnverified")} />
        ) : me.status === "busy" ? (
          <>
            <p className="t-body-strong text-text-primary">{t("dashBusy")}</p>
            <p className="t-caption-small text-text-secondary">{t("dashBusyNote")}</p>
          </>
        ) : (
          <>
            <p className="t-body-strong flex items-center gap-2 text-text-primary">
              <Icon
                name={online ? "circle" : "circle_outlined"}
                size={14}
                className={online ? "text-success" : "text-text-secondary"}
              />
              {t(online ? "dashOnlineTitle" : "dashOfflineTitle")}
            </p>
            <p className="t-caption-small mt-0.5 mb-3 pl-[22px] text-text-secondary">
              {t(online ? "dashOnlineBody" : "dashOfflineBody")}
            </p>
            {online ? (
              <SecondaryButton
                icon="pause_circle_outline"
                label={t("dashGoOffline")}
                isLoading={saving}
                onClick={() => void toggle()}
              />
            ) : (
              <PrimaryButton
                icon="play_circle_outline"
                label={t("dashGoOnline")}
                isLoading={saving}
                onClick={() => void toggle()}
              />
            )}
          </>
        )}
      </div>
    </AppCard>
  );
}

function EarningsCard({ me, chats }: { me: Astrologer; chats: Consultation[] }) {
  const t = useTranslations();
  const poojas = useQuery(`pooja-earnings:${me.id}`, () => fetchPoojaEarnings(supabase(), me.id));
  const { paise, premiumMinutes } = monthEarnings(chats, poojas.data);
  return (
    <AppCard>
      <div className="flex items-center gap-3">
        <Icon name="savings_outlined" className="text-success" />
        <div>
          <p className="t-caption text-text-secondary">{t("dashEarnedMonth")}</p>
          <p className="t-price text-accent">{formatMoney(paise)}</p>
          <p className="t-caption-small text-text-secondary">
            {t("payoutShare", { pandit: PANDIT_SHARE, company: 100 - PANDIT_SHARE })}
          </p>
          {premiumMinutes > 0 && (
            <p className="t-caption-small text-text-secondary">
              {t("dashPremiumMinutes", { minutes: premiumMinutes })}
            </p>
          )}
        </div>
      </div>
    </AppCard>
  );
}

function Timer({ c }: { c: Consultation }) {
  const now = useSeconds();
  return <span className="tabular-nums">{formatTimer(elapsedSeconds(c, now))}</span>;
}

function OpenCard({ c }: { c: Consultation }) {
  const t = useTranslations();
  const lang = useLocale();
  const router = useRouter();
  const showError = useShowError();
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const active = c.status === "active";
  const respond = async (accept: boolean) => {
    setBusy(accept ? "yes" : "no");
    try {
      const result = await respondConsultation(supabase(), c.id, accept);
      putPanditChat(result);
      if (result.status === "active") router.push(`/chat/session/${c.id}`);
      else if (result.endReason === "timeout") showToast(t("dashExpired"));
    } catch (e) {
      showError(e);
    }
    setBusy(null);
  };
  return (
    <AppCard className={active ? "" : "border-accent!"}>
      <h3 className="t-card-title text-text-primary">{c.userName}</h3>
      <p className={`t-caption-small ${active ? "text-success" : "text-text-secondary"}`}>
        {active ? (
          <>
            {t("chatInProgress")} · <Timer c={c} />
          </>
        ) : (
          `${t("dashWants")} · ${perMinute(c.ratePaise, lang)}${
            c.freeSeconds > 0
              ? t("chatFreeForThem", { minutes: Math.floor(c.freeSeconds / 60) })
              : ""
          }`
        )}
      </p>
      {active ? (
        <PrimaryButton
          className="mt-3"
          label={t("dashOpenChat")}
          href={`/chat/session/${c.id}`}
        />
      ) : (
        <div className="mt-3 flex gap-2">
          <SecondaryButton
            tone="danger"
            label={t("chatDecline")}
            isLoading={busy === "no"}
            disabled={busy !== null}
            onClick={() => void respond(false)}
          />
          <PrimaryButton
            label={t("chatAccept")}
            isLoading={busy === "yes"}
            disabled={busy !== null}
            onClick={() => void respond(true)}
          />
        </div>
      )}
    </AppCard>
  );
}

function Chats({ chats }: { chats: Consultation[] }) {
  const t = useTranslations();
  const open = chats.filter((c) => c.status === "requested" || c.status === "active");
  const past = chats.filter((c) => c.status === "ended").slice(0, 10);
  return (
    <>
      <h2 className="t-section text-text-primary">{t("dashRequests")}</h2>
      <div className="mt-3.5" aria-live="polite">
        {open.length ? (
          <ul className="space-y-3.5">
            {open.map((c) => (
              <li key={c.id}>
                <OpenCard c={c} />
              </li>
            ))}
          </ul>
        ) : (
          <AppCard>
            <EmptyView title={t("dashNoRequests")} message={t("dashNoRequestsBody")} />
          </AppCard>
        )}
      </div>
      <h2 className="t-section mt-7 text-text-primary">{t("dashRecent")}</h2>
      {past.length ? (
        <ul className="mt-1.5 divide-y divide-divider">
          {past.map((c) => (
            <li key={c.id}>
              <Link
                href={`/chat/session/${c.id}`}
                className="flex min-h-14 items-center gap-3 py-2 hover:bg-accent-tint"
              >
                <span className="min-w-0 flex-1">
                  <span className="t-body-strong block truncate text-text-primary">
                    {c.userName}
                  </span>
                  <span className="t-caption-small block text-text-secondary">
                    {`${formatTimer(elapsedSeconds(c, 0))} · ${formatMoney(c.billedPaise)}`}
                  </span>
                </span>
                <Icon name="chevron_right" className="text-text-secondary" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="t-caption mt-2 text-text-secondary">{t("dashNoFinished")}</p>
      )}
    </>
  );
}

/** Go online, accept a chat, reply. */
export function Dashboard() {
  const t = useTranslations();
  const logOut = useLogOut();
  const unread = useHasUnread();
  const isPandit = useIsPandit();
  const listing = useMyListing();
  const chats = usePanditChats();
  const live = useGoLive();
  const noProfile = <EmptyView title={t("dashNoProfile")} message={t("dashNoProfileBody")} />;
  return (
    <>
      <TopBar
        title={t("chatAstrologer")}
        showBack={false}
        actions={
          <>
            {/* Larger screens have the bell in the top bar. */}
            <span className="relative md:hidden">
              <IconButton
                icon="notifications_none"
                label={t(unread ? "homeNotificationsUnread" : "notificationsTitle")}
                href="/notifications"
              />
              {unread && (
                <span className="pointer-events-none absolute top-2.5 right-2.5 size-2 rounded-full bg-danger" />
              )}
            </span>
            <TextButton label={t("profileLogOut")} onClick={() => void logOut()} />
          </>
        }
      />
      <div className="page py-5 pb-16">
        {isPandit === undefined ? (
          <LoadingView />
        ) : !isPandit ? (
          noProfile
        ) : (
          <QueryView query={listing}>
            {(me) =>
              !me ? (
                noProfile
              ) : (
                <div className="grid grid-cols-1 gap-7 lg:grid-cols-[380px_1fr] lg:items-start">
                  <div className="space-y-3">
                    <StatusCard me={me} />
                    <div className="space-y-3">
                      <SecondaryButton
                        compact
                        icon="temple_hindu_outlined"
                        label={t("dashPooja")}
                        href="/astrologer/pooja"
                      />
                      <SecondaryButton
                        compact
                        icon="forum_outlined"
                        label={t("dashCommunity")}
                        href="/community"
                      />
                    </div>
                    <SecondaryButton
                      compact
                      tone="accent"
                      icon="sensors"
                      label={t("liveGoLive")}
                      onClick={live.ask}
                    />
                    <SecondaryButton
                      compact
                      icon="auto_awesome_outlined"
                      label={t("dashOpenApp")}
                      href="/"
                    />
                    <EarningsCard me={me} chats={chats.data ?? []} />
                    <PayoutCard />
                  </div>
                  <div>
                    <QueryView query={chats}>{(all) => <Chats chats={all} />}</QueryView>
                  </div>
                </div>
              )
            }
          </QueryView>
        )}
      </div>
      {live.ui}
    </>
  );
}
