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
import { AppError } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { deliveryFee, placeCodOrder, productTitle } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { hideToast, showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh } from "@/lib/use-query";

import { BillCard, useCartBill } from "./bill";
import { EmptyCart } from "./cart";

/** Online, or in cash on delivery when the order is small enough. */
function PaymentMethod({
  cod,
  max,
  tooMuch,
  disabled,
  onChange,
}: {
  cod: boolean;
  max: number;
  tooMuch: boolean;
  disabled: boolean;
  onChange: (cod: boolean) => void;
}) {
  const t = useTranslations();
  const options = [
    { value: false, title: t("webPayOnline"), body: t("webPayOnlineBody"), off: false },
    {
      value: true,
      title: t("webCod"),
      body: tooMuch ? t("webCodLimit", { amount: formatMoney(max) }) : t("webCodBody"),
      off: tooMuch,
    },
  ];
  return (
    <fieldset disabled={disabled} className="mt-5">
      <legend className="t-section mb-3 text-[18px] text-text-primary">{t("webPayHow")}</legend>
      <div className="space-y-2.5">
        {options.map((o) => (
          <label
            key={o.title}
            className={`flex min-h-14 items-center gap-3 rounded-card border bg-surface p-3.5 ${
              cod === o.value ? "border-accent" : "border-border"
            } ${o.off ? "" : "cursor-pointer"}`}
          >
            <input
              type="radio"
              name="payment-method"
              checked={cod === o.value}
              disabled={o.off}
              onChange={() => onChange(o.value)}
              className="size-5 shrink-0 accent-accent"
            />
            <span>
              <span className={`t-body-strong block ${o.off ? "text-text-secondary" : "text-text-primary"}`}>
                {o.title}
              </span>
              <span className="t-caption-small block text-text-secondary">{o.body}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Checkout() {
  const t = useTranslations();
  const lang = useLocale();
  const router = useRouter();
  const { query, empty, lines, rule, subtotal } = useCartBill();
  const addresses = useAddresses();
  const { pay, busy, ui } = usePay();
  const [leaving, setLeaving] = useState(false);
  const showError = useShowError();
  const [wantsCod, setWantsCod] = useState(false);
  const [placing, setPlacing] = useState(false);
  const total = subtotal + deliveryFee(rule, subtotal);
  // A bigger cart goes back to paying online.
  const cod = wantsCod && total <= rule.codMaxPaise;
  const items = lines
    .filter((l) => l.quantity > 0)
    .map((l) => ({ product_id: l.p.id, quantity: l.quantity }));

  const placed = () => {
    setLeaving(true);
    clearCart();
    refresh("orders:");
    refresh("public:cart");
  };

  const orderCod = async (addressId: string) => {
    setPlacing(true);
    try {
      await placeCodOrder(supabase(), items, addressId);
      placed();
      hideToast();
      router.replace("/store/order-placed");
    } catch (e) {
      if (e instanceof AppError && (e.cause as { hint?: string })?.hint === "cod_open_orders") showToast(t("webCodTooMany"));
      else showError(e);
      setPlacing(false);
    }
  };

  const submit = async () => {
    const address = addresses.chosen;
    if (!address) return showToast(t("checkoutPickAddress"));
    if (cod) return orderCod(address.id);
    const result = await pay({
      fn: "create-store-order",
      body: {
        items,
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
    placed();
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
            disabled={busy || placing}
          />
          {rule.codMaxPaise > 0 && (
            <PaymentMethod
              cod={cod}
              max={rule.codMaxPaise}
              tooMuch={total > rule.codMaxPaise}
              disabled={busy || placing}
              onChange={setWantsCod}
            />
          )}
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
              label={t(cod ? "webCodPlace" : "checkoutPay", { amount: formatMoney(total) })}
              icon={cod ? "local_shipping_outlined" : "lock_outline_rounded"}
              isLoading={busy || placing}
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
