"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { IconButton } from "@/components/ui/buttons";
import { FilterChipRow } from "@/components/ui/chips";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { RotatingHint } from "@/components/ui/rotating-hint";
import { EmptyView } from "@/components/ui/states";
import {
  filterProducts,
  localized,
  type StoreCategory,
  type StoreProduct,
} from "@/lib/store";

import { CartBar } from "./cart-bar";
import { ProductCard } from "./product";

/** Search, category chips and the product grid. */
export function StoreBrowser({
  products,
  categories,
}: {
  products: StoreProduct[];
  categories: StoreCategory[];
}) {
  const t = useTranslations();
  const lang = useLocale();
  const input = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(0);
  const shown = filterProducts(
    products,
    search,
    categories[category - 1]?.id ?? null,
    lang,
  );
  return (
    <>
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur md:top-[69px]">
        <div className="page pt-1">
          <div className="flex h-[52px] items-center gap-2.5 rounded-pill border border-border bg-surface pr-1 pl-4 shadow-soft focus-within:border-accent-light focus-within:ring-1 focus-within:ring-accent-light md:max-w-xl">
            <Icon name="search_rounded" className="text-text-secondary" />
            <div className="relative h-full flex-1">
              {!search && (
                <RotatingHint
                  hints={[
                    t("storeSearchHint1"),
                    t("storeSearchHint2"),
                    t("storeSearchHint3"),
                    t("storeSearchHint4"),
                  ]}
                />
              )}
              <input
                ref={input}
                type="text"
                enterKeyHint="search"
                aria-label={t("storeSearchLabel")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="t-body relative size-full bg-transparent text-text-primary outline-none"
              />
            </div>
            {search && (
              <IconButton
                icon="close_rounded"
                size={20}
                label={t("commonClose")}
                onClick={() => {
                  setSearch("");
                  input.current?.focus();
                }}
              />
            )}
          </div>
          <FilterChipRow
            className="-mx-5 px-5 py-3 md:mx-0 md:px-0"
            labels={[
              t("storeAllProducts"),
              ...categories.map((c) => localized(c.name, c.nameHi, lang)),
            ]}
            selectedIndex={category}
            onSelected={setCategory}
          />
        </div>
      </div>
      <div className="page pt-2 pb-24">
        {shown.length ? (
          <ul className="grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((p, i) => (
              <li key={p.id}>
                <Enter index={i} className="h-full">
                  <ProductCard p={p} />
                </Enter>
              </li>
            ))}
          </ul>
        ) : !products.length ? (
          <EmptyView title={t("storeEmptyTitle")} message={t("storeEmptyBody")} />
        ) : (
          <EmptyView
            title={
              search.trim()
                ? t("storeNoResults", { query: search.trim() })
                : t("storeEmptyTitle")
            }
            message={t("storeNoResultsBody")}
            actionLabel={t("storeAllProducts")}
            onAction={() => {
              setSearch("");
              setCategory(0);
            }}
          />
        )}
      </div>
      <CartBar products={products} />
    </>
  );
}
