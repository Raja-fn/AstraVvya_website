"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { useUserId } from "@/components/session/session-provider";
import { SecondaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { Pill } from "@/components/ui/misc";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { formatBookingTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { fetchBookings, type PoojaBooking } from "@/lib/orders";
import { KIND_ICONS, KIND_LABELS } from "@/lib/pooja";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

const STATUS = {
  paid: ["poojaStatusPaid", "warning"],
  confirmed: ["poojaStatusConfirmed", "success"],
  declined: ["poojaStatusDeclined", "danger"],
  completed: ["poojaStatusCompleted", "success"],
  refunded: ["poojaStatusRefunded", "muted"],
  cancelled: ["poojaStatusCancelled", "danger"],
} as const;
const OTHER = ["poojaStatusOther", "muted"] as const;

function Detail({ icon, text }: { icon: IconName; text: string }) {
  return (
    <p className="t-caption mt-1.5 flex items-start gap-2 text-text-secondary">
      <Icon name={icon} size={16} className="mt-0.5" />
      <span className="min-w-0 wrap-break-word">{text}</span>
    </p>
  );
}

export function BookingCard({
  b,
  details = [],
  actions,
}: {
  b: PoojaBooking;
  /** More lines, for the pandit. Empty ones are left out. */
  details?: [IconName, string | null][];
  actions?: ReactNode;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const [label, tone] = STATUS[b.status as keyof typeof STATUS] ?? OTHER;
  return (
    <AppCard className="h-full">
      <div className="flex items-start justify-between gap-2">
        <h2 className="t-card-title min-w-0 text-text-primary">{b.title}</h2>
        <span className="t-price text-accent">{formatMoney(b.pricePaise)}</span>
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        <Pill tone={tone}>{t(label)}</Pill>
        <Pill icon={KIND_ICONS[b.kind]}>{t(KIND_LABELS[b.kind])}</Pill>
      </div>
      <Detail icon="event_outlined" text={formatBookingTime(b.scheduledAt, lang)} />
      {b.place && <Detail icon="place_outlined" text={b.place} />}
      {b.address && <Detail icon="home_outlined" text={b.address} />}
      {b.panditName && (
        <Detail icon="person_outline" text={t("poojaBy", { name: b.panditName })} />
      )}
      {b.advancePaise < b.pricePaise && ["paid", "confirmed", "completed"].includes(b.status) && (
        <Detail
          icon="account_balance_wallet_rounded"
          text={t("webAdvancePaid", {
            paid: formatMoney(b.advancePaise),
            rest: formatMoney(b.pricePaise - b.advancePaise),
          })}
        />
      )}
      {details.map(([icon, text]) => text && <Detail key={icon} icon={icon} text={text} />)}
      {b.panditNote && (
        <div className="mt-2.5 rounded-chip bg-accent-tint p-2.5">
          <p className="t-caption-small text-text-secondary">{t("poojaPanditNote")}</p>
          <p className="t-body mt-0.5 wrap-break-word text-text-body">{b.panditNote}</p>
        </div>
      )}
      {b.proofUrl && (
        <SecondaryButton
          compact
          expand={false}
          className="mt-3"
          icon="photo_library_outlined"
          label={t("poojaViewProof")}
          href={b.proofUrl}
        />
      )}
      {actions}
    </AppCard>
  );
}

export function Bookings() {
  const t = useTranslations();
  const userId = useUserId();
  const query = useQuery(userId && `bookings:${userId}`, () =>
    fetchBookings(supabase(), userId!),
  );
  return (
    <div className="page pt-3 pb-16">
      <QueryView query={query} loading={<SkeletonList count={3} />}>
        {(list) =>
          list.length ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {list.map((b) => (
                <li key={b.id}>
                  <BookingCard b={b} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyView title={t("poojaNoBookings")} message={t("poojaNoBookingsBody")} />
          )
        }
      </QueryView>
    </div>
  );
}
