"use client";

import { useLocale, useTranslations } from "next-intl";

import { useUserId } from "@/components/session/session-provider";
import { ProductImage } from "@/components/store/product";
import { TextButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Pill } from "@/components/ui/misc";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { fetchOrders, type StoreOrder } from "@/lib/orders";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

const STATUS = {
  paid: ["orderStatusPaid", "accent"],
  shipped: ["orderStatusShipped", "warning"],
  delivered: ["orderStatusDelivered", "success"],
  failed: ["orderStatusFailed", "danger"],
  cancelled: ["orderStatusCancelled", "muted"],
  created: ["orderStatusCreated", "muted"],
} as const;

function OrderCard({ o }: { o: StoreOrder }) {
  const t = useTranslations();
  const lang = useLocale();
  const [label, tone] = STATUS[o.status as keyof typeof STATUS] ?? STATUS.created;
  return (
    <AppCard className="h-full">
      <div className="flex items-start justify-between gap-2">
        <h2 className="t-card-title text-text-primary">
          {t("orderNumber", { id: o.id.slice(0, 8).toUpperCase() })}
        </h2>
        <Pill tone={tone}>{t(label)}</Pill>
      </div>
      <p className="t-caption-small mt-0.5 text-text-secondary">
        {formatDate(o.createdAt, lang)}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <ProductImage
          src={o.items[0]?.imageUrl}
          sizes="52px"
          className="size-[52px] shrink-0 rounded-[10px]"
        />
        <p className="t-caption line-clamp-2 min-w-0 flex-1 text-text-primary">
          {o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
        </p>
        <span className="t-card-title text-text-primary">
          {formatMoney(o.totalPaise)}
        </span>
      </div>
      {o.cod && ["paid", "shipped"].includes(o.status) && (
        <p className="t-caption mt-2.5 text-text-secondary">
          {t("webCodDue", { amount: formatMoney(o.totalPaise) })}
        </p>
      )}
      {o.trackingUrl && (
        <div className="-mb-2 text-right">
          <TextButton
            label={t("ordersTrack")}
            icon="local_shipping_outlined"
            href={o.trackingUrl}
          />
        </div>
      )}
    </AppCard>
  );
}

export function Orders() {
  const t = useTranslations();
  const userId = useUserId();
  const query = useQuery(userId && `orders:${userId}`, () =>
    fetchOrders(supabase()),
  );
  return (
    <div className="page pt-3 pb-16">
      <QueryView query={query} loading={<SkeletonList count={3} />}>
        {(list) =>
          list.length ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {list.map((o) => (
                <li key={o.id}>
                  <OrderCard o={o} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyView title={t("ordersEmpty")} message={t("ordersEmptyBody")} />
          )
        }
      </QueryView>
    </div>
  );
}
