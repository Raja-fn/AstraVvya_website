"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { BookingCard } from "@/components/orders/bookings";
import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppTextArea } from "@/components/ui/fields";
import { Pill } from "@/components/ui/misc";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { UnderlineTabs } from "@/components/ui/tabs";
import { uploadPublic, type PickedMedia } from "@/lib/media";
import { formatMoney } from "@/lib/money";
import {
  completeBooking,
  deletePackage,
  fetchMyPackages,
  fetchPanditBookings,
  respondBooking,
  type MyPackage,
  type PanditBooking,
} from "@/lib/my-packages";
import { KIND_ICONS, KIND_LABELS } from "@/lib/pooja";
import { supabase } from "@/lib/supabase/client";
import { useShowError } from "@/lib/use-messages";
import { refresh, useQuery } from "@/lib/use-query";

import { MediaInput } from "./media-input";

const GRID = "grid grid-cols-1 gap-3 md:grid-cols-2";

function DeclineSheet({
  open,
  busy,
  onClose,
  onSend,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSend: (note: string) => void;
}) {
  const t = useTranslations();
  const [note, setNote] = useState("");
  return (
    <Sheet open={open} locked={busy} onClose={onClose} title={t("bookingDeclineReason")}>
      <AppTextArea
        autoFocus
        aria-label={t("bookingDeclineReason")}
        maxLength={500}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <div className="mt-5 flex gap-3">
        <SecondaryButton label={t("commonCancel")} disabled={busy} onClick={onClose} />
        <SecondaryButton
          tone="danger"
          label={t("chatDecline")}
          disabled={note.trim().length < 3}
          isLoading={busy}
          onClick={() => onSend(note.trim())}
        />
      </div>
    </Sheet>
  );
}

function DoneSheet({
  open,
  busy,
  onClose,
  onSend,
}: {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSend: (media: PickedMedia | null, note: string) => void;
}) {
  const t = useTranslations();
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [note, setNote] = useState("");
  return (
    <Sheet open={open} locked={busy} onClose={onClose} title={t("bookingDoneTitle")}>
      <div className="space-y-3.5">
        <p className="t-caption text-text-secondary">{t("bookingAddProof")}</p>
        <MediaInput value={media} onChange={setMedia} disabled={busy} />
        <p className="t-caption-small text-text-secondary">{t("mediaTooBig")}</p>
        <AppTextArea
          label={t("bookingDoneNote")}
          maxLength={500}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <PrimaryButton
          label={t("bookingMarkDone")}
          isLoading={busy}
          onClick={() => onSend(media, note)}
        />
        {busy && media && (
          <p role="status" className="t-caption text-center text-text-secondary">
            {t("communityUploading")}
          </p>
        )}
      </div>
    </Sheet>
  );
}

/** Accept or decline a paid booking; mark a confirmed one done. */
function BookingActions({ b }: { b: PanditBooking }) {
  const t = useTranslations();
  const showError = useShowError();
  const userId = useUserId();
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      setAsking(false);
      refresh("pandit-bookings:");
    } catch (e) {
      showError(e);
    }
    setBusy(false);
  };
  if (b.status === "paid") {
    return (
      <div className="mt-3.5 flex gap-2.5">
        <SecondaryButton
          tone="danger"
          label={t("chatDecline")}
          disabled={busy}
          onClick={() => setAsking(true)}
        />
        <PrimaryButton
          label={t("chatAccept")}
          isLoading={busy && !asking}
          disabled={busy}
          onClick={() => void run(() => respondBooking(supabase(), b.id, true))}
        />
        <DeclineSheet
          open={asking}
          busy={busy}
          onClose={() => setAsking(false)}
          onSend={(note) => void run(() => respondBooking(supabase(), b.id, false, note))}
        />
      </div>
    );
  }
  if (b.status !== "confirmed") return null;
  return (
    <>
      <PrimaryButton
        className="mt-3.5"
        icon="check_circle_outline"
        label={t("bookingMarkDone")}
        onClick={() => setAsking(true)}
      />
      <DoneSheet
        open={asking}
        busy={busy}
        onClose={() => setAsking(false)}
        onSend={(media, note) =>
          void run(async () => {
            const url = media && (await uploadPublic("community-media", userId!, media.file));
            await completeBooking(supabase(), b.id, url, note);
          })
        }
      />
    </>
  );
}

function PanditBookings() {
  const t = useTranslations();
  const userId = useUserId();
  const query = useQuery(userId && `pandit-bookings:${userId}`, () =>
    fetchPanditBookings(supabase(), userId!),
  );
  return (
    <QueryView query={query} loading={<SkeletonList count={2} />}>
      {(list) =>
        list.length ? (
          <ul className={GRID}>
            {list.map((b) => (
              <li key={b.id}>
                <BookingCard
                  b={b}
                  details={[
                    ["person_outline", t("bookingFor", { name: b.devoteeName })],
                    ["phone_outlined", b.phone],
                    ["spa_outlined", b.gotra && t("bookingGotra", { gotra: b.gotra })],
                    ["notes", b.notes],
                  ]}
                  actions={<BookingActions b={b} />}
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyView title={t("poojaNoBookings")} message={t("panditPoojaNoBookingsBody")} />
        )
      }
    </QueryView>
  );
}

const STATUS = {
  pending: ["packageStatusPending", "warning"],
  approved: ["packageStatusApproved", "success"],
  rejected: ["packageStatusRejected", "danger"],
} as const;

function PackageCard({ p, onDelete }: { p: MyPackage; onDelete: () => void }) {
  const t = useTranslations();
  const [label, tone] = STATUS[p.status];
  return (
    <AppCard className="h-full">
      <div className="flex items-start justify-between gap-2">
        <h2 className="t-card-title min-w-0 text-text-primary">{p.form.title}</h2>
        <span className="t-price text-accent">{formatMoney(p.pricePaise)}</span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <Pill tone={tone}>{t(label)}</Pill>
        {!p.form.isActive && <Pill tone="muted">{t("packagePaused")}</Pill>}
        <Pill icon={KIND_ICONS[p.form.kind]}>{t(KIND_LABELS[p.form.kind])}</Pill>
      </div>
      {p.adminNote && (
        <p className="t-caption mt-2 wrap-break-word text-text-secondary">{p.adminNote}</p>
      )}
      <div className="mt-3.5 flex gap-2.5">
        <SecondaryButton
          compact
          icon="edit_outlined"
          label={t("packageEdit")}
          href={`/astrologer/pooja/package?id=${p.id}`}
        />
        <SecondaryButton
          compact
          tone="danger"
          icon="delete_outline"
          label={t("packageDelete")}
          onClick={onDelete}
        />
      </div>
    </AppCard>
  );
}

function MyPackages() {
  const t = useTranslations();
  const showError = useShowError();
  const userId = useUserId();
  const [deleting, setDeleting] = useState<MyPackage | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery(userId && `my-packages:${userId}`, () =>
    fetchMyPackages(supabase(), userId!),
  );
  const remove = async () => {
    setBusy(true);
    try {
      await deletePackage(supabase(), deleting!.id);
      refresh("my-packages:");
    } catch (e) {
      showError(e);
    }
    setBusy(false);
    setDeleting(null);
  };
  return (
    <>
      <PrimaryButton
        className="mb-4 md:w-auto"
        icon="add"
        label={t("panditPoojaAdd")}
        href="/astrologer/pooja/package"
      />
      <QueryView query={query} loading={<SkeletonList count={2} />}>
        {(list) =>
          list.length ? (
            <ul className={GRID}>
              {list.map((p) => (
                <li key={p.id}>
                  <PackageCard p={p} onDelete={() => setDeleting(p)} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyView
              title={t("panditPoojaNoPackages")}
              message={t("panditPoojaNoPackagesBody")}
            />
          )
        }
      </QueryView>
      <ConfirmSheet
        danger
        open={!!deleting}
        busy={busy}
        title={t("packageDeleteConfirm")}
        body={deleting?.form.title}
        confirmLabel={t("packageDelete")}
        onConfirm={() => void remove()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

/** A pandit's bookings and the packages they offer. */
export function PanditPooja() {
  const t = useTranslations();
  const [tab, setTab] = useState(0);
  return (
    <div className="page pb-16">
      <UnderlineTabs
        label={t("panditPoojaTitle")}
        labels={[t("panditPoojaBookings"), t("panditPoojaPackages")]}
        selectedIndex={tab}
        onChange={setTab}
        panelId="pandit-pooja"
      />
      <div id="pandit-pooja" role="tabpanel" className="pt-5">
        {tab === 0 ? <PanditBookings /> : <MyPackages />}
      </div>
    </div>
  );
}
