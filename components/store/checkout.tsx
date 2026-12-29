"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { AddressPicker, useAddresses } from "@/components/addresses/address-picker";
import { ActionBar } from "@/components/layout/action-bar";
import { usePay } from "@/components/payments/use-pay";
import { PrimaryButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { LoadingView, QueryView } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import { clearCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { deliveryFee, productTitle } from "@/lib/store";
import { hideToast, showToast } from "@/lib/toast";
import { refresh } from "@/lib/use-query";

import { BillCard, useCartBill } from "./bill";
import { EmptyCart } from "./cart";

export function Checkout() {
  const t = useTranslations();
  const lang = useLocale();
  const router = useRouter();
  const { query, empty, lines, rule, subtotal } = useCartBill();
  const addresses = useAddresses();
  const { pay, busy, ui } = usePay();
  const [leaving, setLeaving] = useState(false);
  const total = subtotal + deliveryFee(rule, subtotal);

  const submit = async () => {
    const address = addresses.chosen;
    if (!address) return showToast(t("checkoutPickAddress"));
    const result = await pay({
      fn: "create-store-order",
      body: {
        items: lines
          .filter((l) => l.quantity > 0)
          .map((l) => ({ product_id: l.p.id, quantity: l.quantity })),
        address_id: address.id,
        phone: address.phone,
      },
      phoneKey: "phone",
      table: "store_orders",
      idKey: "store_order_id",
      prefill: { name: address.name, contact: address.phone },
    });
    if (!result) return;
    // Also while it's still being confirmed, so nobody pays for it twice.
    setLeaving(true);
    clearCart();
    refresh("orders:");
    refresh("public:cart");
    if (result.outcome === "paid") {
      hideToast();
      router.replace("/store/order-placed");
    } else {
      showToast(t("webPaymentPending"), { ms: 10_000 });
      router.replace("/store/orders");
    }
  };

  if (leaving) return <LoadingView />;
  if (empty) return <EmptyCart />;
  return (
    <div className="page pt-3 pb-28 md:pb-16">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1.3fr_1fr] lg:items-start lg:gap-10">
        <section>
          <h2 className="t-section mb-3 text-[18px] text-text-primary">
            {t("checkoutDeliverTo")}
          </h2>
          <AddressPicker
            addresses={addresses}
            label={t("checkoutDeliverTo")}
            addLabel={t("checkoutAddAddress")}
            emptyNote={t("checkoutNoAddress")}
            disabled={busy}
          />
        </section>
        <section>
          <h2 className="t-section mb-3 text-[18px] text-text-primary">
            {t("checkoutSummary")}
          </h2>
          <QueryView query={query}>
            {() => (
              <>
                <ul className="mb-3 space-y-1.5">
                  {lines.map(({ p, quantity }) => (
                    <li key={p.id} className="t-body flex justify-between gap-3">
                      <span className="line-clamp-2 text-text-body">
                        {productTitle(p, lang)}{" "}
                        {quantity ? (
                          `×${quantity}`
                        ) : (
                          <b className="text-danger">{t("storeOutOfStock")}</b>
                        )}
                      </span>
                      <span className="t-body-strong shrink-0 text-text-primary">
                        {formatMoney(p.pricePaise * quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <BillCard subtotal={subtotal} rule={rule} />
              </>
            )}
          </QueryView>
          <p className="t-caption-small mt-3 mb-4 flex items-center gap-1.5 text-text-secondary">
            <Icon name="info_outline_rounded" size={15} />
            {t("checkoutNote")}
          </p>
          <ActionBar>
            <PrimaryButton
              label={t("checkoutPay", { amount: formatMoney(total) })}
              icon="lock_outline_rounded"
              isLoading={busy}
              disabled={!subtotal || !addresses.query.data}
              onClick={submit}
            />
          </ActionBar>
        </section>
      </div>
      {ui}
    </div>
  );
}
