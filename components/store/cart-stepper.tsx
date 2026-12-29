"use client";

import { useLocale, useTranslations } from "next-intl";

import { Icon, type IconName } from "@/components/ui/icon";
import { setQuantity, useCart } from "@/lib/cart";
import { maxQuantity, productTitle, type StoreProduct } from "@/lib/store";
import { showToast } from "@/lib/toast";

/** "+" that grows into "− 1 +" once the product is in the cart. */
export function CartStepper({
  p,
  large = false,
}: {
  p: StoreProduct;
  large?: boolean;
}) {
  const t = useTranslations();
  const name = productTitle(p, useLocale());
  const count = useCart()[p.id] ?? 0;
  const max = maxQuantity(p);
  if (max === 0) {
    return (
      <span className="t-caption-small relative z-10 font-bold text-danger">
        {t("storeOutOfStock")}
      </span>
    );
  }
  const change = (by: number) => {
    if (!setQuantity(p.id, count + by, max)) showToast(t("storeMaxReached"));
  };
  const round = (icon: IconName, label: string, by: number) => (
    <button
      type="button"
      aria-label={label}
      onClick={() => change(by)}
      className={`pressable relative grid shrink-0 place-items-center rounded-full after:absolute ${large ? "size-11" : "size-[34px] after:-inset-x-0.5 after:-inset-y-[5px]"}`}
    >
      <Icon name={icon} size={large ? 22 : 18} />
    </button>
  );
  return (
    <div className="relative z-10 flex shrink-0 items-center rounded-pill bg-accent-gradient text-white shadow-glow">
      {count > 0 && (
        <>
          {round("remove_rounded", t("storeRemoveOne", { name }), -1)}
          <span
            key={count}
            className={`animate-bump text-center font-bold ${large ? "min-w-7 text-[17px]" : "min-w-[18px] text-[14px]"}`}
          >
            <span aria-hidden>{count}</span>
            <span className="sr-only">{t("storeQuantity", { count })}</span>
          </span>
        </>
      )}
      {round("add_rounded", t("storeAddOne", { name }), 1)}
    </div>
  );
}
