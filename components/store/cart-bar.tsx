"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { useSession } from "@/components/session/session-provider";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import { claimCart, useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/money";
import type { StoreProduct } from "@/lib/store";

/** Keeps one person's cart from showing to the next. */
export function CartOwner() {
  const { status, user } = useSession();
  useEffect(() => {
    if (status !== "loading") claimCart(user?.id ?? null);
  }, [status, user]);
  return null;
}

/** A bag icon with a count that bumps whenever it changes. */
export function CartIconButton({ className = "" }: { className?: string }) {
  const t = useTranslations();
  const count = Object.values(useCart()).reduce((sum, n) => sum + n, 0);
  return (
    <Link
      href="/store/cart"
      aria-label={t("storeCartWithCount", { count })}
      className={`grid size-11 shrink-0 place-items-center rounded-full text-text-primary hover:bg-accent/10 ${className}`}
    >
      <span key={count} className="relative animate-bump">
        <Icon name="shopping_bag_outlined" />
        {count > 0 && (
          <span className="absolute -top-1.5 -right-2 grid h-[18px] min-w-[18px] place-items-center rounded-pill bg-accent px-1 text-[10px] font-bold text-white">
            {count}
          </span>
        )}
      </span>
    </Link>
  );
}

/** "2 items · ₹1,998, View cart", while the cart has something in it. */
export function CartBar({ products }: { products: StoreProduct[] }) {
  const t = useTranslations();
  const cart = useCart();
  const lines = products.filter((p) => cart[p.id]);
  const count = lines.reduce((sum, p) => sum + cart[p.id]!, 0);
  if (!count) return null;
  const total = lines.reduce((sum, p) => sum + p.pricePaise * cart[p.id]!, 0);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[108px] z-30 px-5 md:bottom-6">
      <Link
        href="/store/cart"
        className="pressable pointer-events-auto mx-auto flex h-[58px] max-w-xl animate-sheet-up items-center gap-3 rounded-card bg-ink px-[18px] text-white shadow-[0_6px_18px_rgb(0_0_0/0.25)]"
      >
        <span
          key={count}
          aria-hidden
          className="t-card-title grid size-[34px] animate-bump place-items-center rounded-full bg-accent-gradient"
        >
          {count}
        </span>
        <span className="min-w-0 flex-1">
          <span className="t-caption-small block truncate text-white/70">
            {t("storeCartItems", { count })}
          </span>
          <span className="t-card-title block truncate">{formatMoney(total)}</span>
        </span>
        <span className="t-card-title text-gold">{t("storeViewCart")}</span>
        <Icon name="arrow_forward_rounded" size={20} className="text-gold" />
      </Link>
    </div>
  );
}
