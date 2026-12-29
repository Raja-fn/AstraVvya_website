"use client";

import { useLocale, useTranslations } from "next-intl";

import { ActionBar } from "@/components/layout/action-bar";
import { IconButton, PrimaryButton } from "@/components/ui/buttons";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import { setQuantity } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import { deliveryFee, maxQuantity, productTitle, type CartLine } from "@/lib/store";
import { showToast } from "@/lib/toast";

import { BillCard, FreeDeliveryMeter, useCartBill } from "./bill";
import { CartStepper } from "./cart-stepper";
import { ProductImage } from "./product";

export function EmptyCart() {
  const t = useTranslations();
  return (
    <EmptyView
      title={t("cartEmptyTitle")}
      message={t("cartEmptyBody")}
      actionLabel={t("cartBrowse")}
      actionHref="/store"
    />
  );
}

function Line({ line: { p, quantity } }: { line: CartLine }) {
  const t = useTranslations();
  const name = productTitle(p, useLocale());
  const remove = () => {
    setQuantity(p.id, 0, 0);
    showToast(t("cartRemoved", { name }), {
      action: {
        label: t("cartUndo"),
        run: () => setQuantity(p.id, quantity, maxQuantity(p)),
      },
    });
  };
  return (
    <li className="flex items-center gap-3 rounded-card bg-surface p-2.5 shadow-soft">
      <ProductImage
        src={p.imageUrls[0]}
        sizes="96px"
        className="size-[72px] shrink-0 rounded-xl md:size-24"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-1">
          <h2 className="t-card-title line-clamp-2 flex-1 text-[14px] text-text-primary">
            <Link href={`/store/product/${p.id}`} className="hover:underline">
              {name}
            </Link>
          </h2>
          <IconButton
            icon="delete_outline_rounded"
            size={20}
            label={t("webRemoveItem", { name })}
            onClick={remove}
            className="-mt-2 -mr-1 text-text-secondary"
          />
        </div>
        <p className="t-caption-small text-text-secondary">
          {t("cartEach", { price: formatMoney(p.pricePaise) })}
        </p>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <span className="t-card-title text-text-primary">
            {formatMoney(p.pricePaise * quantity)}
          </span>
          <CartStepper p={p} />
        </div>
      </div>
    </li>
  );
}

export function Cart() {
  const t = useTranslations();
  const { query, empty, lines, rule, subtotal } = useCartBill();
  if (empty) return <EmptyCart />;
  return (
    <div className="page pt-3 pb-28 md:pb-16">
      <QueryView
        query={query}
        loading={<SkeletonList count={3} className="grid gap-3" itemClassName="h-24 rounded-card" />}
      >
        {() => (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-8">
            <div className="space-y-4">
              <FreeDeliveryMeter subtotal={subtotal} rule={rule} />
              <ul className="space-y-3">
                {lines.map((l) => (
                  <Line key={l.p.id} line={l} />
                ))}
              </ul>
            </div>
            <div className="space-y-4">
              <BillCard subtotal={subtotal} rule={rule} />
              <ActionBar>
                <div className="shrink-0 md:hidden">
                  <p className="t-caption-small text-text-secondary">{t("cartTotal")}</p>
                  <p className="t-price text-[20px] text-text-primary">
                    {formatMoney(subtotal + deliveryFee(rule, subtotal))}
                  </p>
                </div>
                <PrimaryButton
                  label={t("cartCheckout")}
                  trailingIcon="arrow_forward_rounded"
                  href="/store/checkout"
                  disabled={!subtotal}
                />
              </ActionBar>
            </div>
          </div>
        )}
      </QueryView>
    </div>
  );
}
