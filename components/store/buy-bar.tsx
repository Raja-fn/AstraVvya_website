"use client";

import { useTranslations } from "next-intl";

import { ActionBar } from "@/components/layout/action-bar";
import { PrimaryButton } from "@/components/ui/buttons";
import { setQuantity, useCart } from "@/lib/cart";
import { maxQuantity, type StoreProduct } from "@/lib/store";

import { CartStepper } from "./cart-stepper";

export function BuyBar({ p }: { p: StoreProduct }) {
  const t = useTranslations();
  const inCart = !!useCart()[p.id];
  const max = maxQuantity(p);
  return (
    <ActionBar>
      {max === 0 ? (
        <PrimaryButton label={t("storeOutOfStock")} disabled />
      ) : inCart ? (
        <>
          <CartStepper p={p} large />
          <PrimaryButton
            label={t("storeGoToCart")}
            trailingIcon="arrow_forward_rounded"
            href="/store/cart"
          />
        </>
      ) : (
        <PrimaryButton
          label={t("storeAddToCart")}
          icon="shopping_bag_outlined"
          onClick={() => setQuantity(p.id, 1, max)}
        />
      )}
    </ActionBar>
  );
}
