"use client";

import { useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { useCart, useCartReady } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import {
  cartLines,
  deliveryFee,
  fetchProducts,
  fetchShippingRule,
  subtotalOf,
  type ShippingRule,
} from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

/** The cart at today's prices. The server still prices the order itself. */
export function useCartBill() {
  const items = useCart();
  const ready = useCartReady();
  const query = useQuery("public:cart", async () => {
    const db = supabase();
    const [products, rule] = await Promise.all([
      fetchProducts(db),
      fetchShippingRule(db),
    ]);
    return { products, rule };
  });
  const lines = query.data ? cartLines(query.data.products, items) : [];
  return {
    query,
    /** Known to be empty, without waiting for the products. */
    empty: ready && (!Object.keys(items).length || (!!query.data && !lines.length)),
    lines,
    rule: query.data?.rule ?? { feePaise: 0, freeFromPaise: 0, codMaxPaise: 0 },
    subtotal: subtotalOf(lines),
  };
}

/** A bar that fills towards free delivery. */
export function FreeDeliveryMeter({
  subtotal,
  rule,
}: {
  subtotal: number;
  rule: ShippingRule;
}) {
  const t = useTranslations();
  const left = rule.freeFromPaise - subtotal;
  const done = left <= 0;
  const percent = done ? 100 : (subtotal / rule.freeFromPaise) * 100;
  return (
    <div className={`rounded-card p-3.5 ${done ? "bg-success-soft" : "bg-accent-tint"}`}>
      <p className="t-caption flex items-center gap-2 font-semibold text-text-primary">
        <Icon
          name={done ? "celebration_outlined" : "local_shipping_outlined"}
          size={18}
          className={done ? "text-success" : "text-accent"}
        />
        {done
          ? t("cartFreeUnlocked")
          : t("cartAddMoreForFree", { amount: formatMoney(left) })}
      </p>
      <div aria-hidden className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${done ? "bg-success" : "bg-accent-bright"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

export function BillCard({
  subtotal,
  rule,
}: {
  subtotal: number;
  rule: ShippingRule;
}) {
  const t = useTranslations();
  const fee = deliveryFee(rule, subtotal);
  return (
    <dl className="rounded-card border border-border bg-surface p-4">
      <div className="t-body flex justify-between gap-3 py-1 text-text-body">
        <dt>{t("cartSubtotal")}</dt>
        <dd>{formatMoney(subtotal)}</dd>
      </div>
      <div className="t-body flex justify-between gap-3 py-1 text-text-body">
        <dt>{t("cartDelivery")}</dt>
        <dd className={fee ? "" : "font-bold text-success"}>
          {fee ? formatMoney(fee) : t("cartFree")}
        </dd>
      </div>
      <div className="t-card-title mt-2 flex justify-between gap-3 border-t border-divider pt-3 text-text-primary">
        <dt>{t("cartTotal")}</dt>
        <dd>{formatMoney(subtotal + fee)}</dd>
      </div>
    </dl>
  );
}
