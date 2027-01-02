import type { SupabaseClient } from "@supabase/supabase-js";

import { fetchAppConfig } from "./app-config";
import { query } from "./backend";

/** Marathi shares Hindi's script, so it shows the Hindi text too. */
const readsHindi = (lang: string) => lang === "hi" || lang === "mr";

/** The Hindi text for Hindi and Marathi when an admin entered one. */
export const localized = (en: string, hi: string | null, lang: string): string =>
  readsHindi(lang) && hi?.trim() ? hi : en;

export interface StoreCategory {
  id: string;
  name: string;
  nameHi: string | null;
}

export interface StoreProduct {
  id: string;
  categoryId: string | null;
  name: string;
  nameHi: string | null;
  description: string;
  descriptionHi: string | null;
  includes: string[];
  includesHi: string[];
  pricePaise: number;
  mrpPaise: number | null;
  imageUrls: string[];
  ratingAvg: number;
  ratingCount: number;
  /** Null means unlimited. */
  stock: number | null;
}

const COLUMNS =
  "id, category_id, name, name_hi, description, description_hi, includes, includes_hi, price_paise, mrp_paise, image_urls, rating_avg, rating_count, stock";

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s) => typeof s === "string") : [];

export const productFromRow = (r: any): StoreProduct => ({
  id: r.id,
  categoryId: r.category_id ?? null,
  name: r.name,
  nameHi: r.name_hi ?? null,
  description: r.description ?? "",
  descriptionHi: r.description_hi ?? null,
  includes: strings(r.includes),
  includesHi: strings(r.includes_hi),
  pricePaise: r.price_paise,
  mrpPaise: r.mrp_paise ?? null,
  imageUrls: strings(r.image_urls),
  ratingAvg: Number(r.rating_avg ?? 0),
  ratingCount: r.rating_count ?? 0,
  stock: r.stock ?? null,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export const productTitle = (p: StoreProduct, lang: string) =>
  localized(p.name, p.nameHi, lang);
export const productDetails = (p: StoreProduct, lang: string) =>
  localized(p.description, p.descriptionHi, lang);
export const inTheBox = (p: StoreProduct, lang: string) =>
  readsHindi(lang) && p.includesHi.length ? p.includesHi : p.includes;

/** The most a cart can hold of this product; 0 when out of stock. */
export const maxQuantity = (p: StoreProduct): number =>
  p.stock === null ? 20 : Math.min(20, Math.max(0, p.stock));

/** Whole-number discount, e.g. 20 for "20% OFF". 0 when there's none. */
export const discountPercent = (p: StoreProduct): number =>
  p.mrpPaise === null || p.mrpPaise <= p.pricePaise
    ? 0
    : Math.floor(((p.mrpPaise - p.pricePaise) * 100) / p.mrpPaise);

export function filterProducts(
  all: StoreProduct[],
  search: string,
  categoryId: string | null,
  lang: string,
): StoreProduct[] {
  const q = search.trim().toLowerCase();
  return all.filter(
    (p) =>
      (!categoryId || p.categoryId === categoryId) &&
      (!q ||
        p.name.toLowerCase().includes(q) ||
        (p.nameHi ?? "").includes(q) ||
        productTitle(p, lang).toLowerCase().includes(q)),
  );
}

export async function fetchCategories(
  client: SupabaseClient,
): Promise<StoreCategory[]> {
  const rows = await query(() =>
    client
      .from("store_categories")
      .select("id, name, name_hi")
      .eq("is_active", true)
      .order("sort_order"),
  );
  return (rows ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    nameHi: r.name_hi ?? null,
  }));
}

export async function fetchProducts(
  client: SupabaseClient,
): Promise<StoreProduct[]> {
  const rows = await query(() =>
    client
      .from("store_products")
      .select(COLUMNS)
      .eq("is_active", true)
      .order("sort_order")
      .order("created_at", { ascending: false }),
  );
  return (rows ?? []).map(productFromRow);
}

export interface CartLine {
  p: StoreProduct;
  /** Never more than there is; 0 when it went out of stock. */
  quantity: number;
}

/** The cart with today's products. Ones no longer sold are left out. */
export const cartLines = (
  products: StoreProduct[],
  items: Readonly<Record<string, number>>,
): CartLine[] =>
  Object.entries(items).flatMap(([id, n]) => {
    const p = products.find((x) => x.id === id);
    return p ? [{ p, quantity: Math.min(n, maxQuantity(p)) }] : [];
  });

export const subtotalOf = (lines: CartLine[]): number =>
  lines.reduce((sum, l) => sum + l.p.pricePaise * l.quantity, 0);

export interface ShippingRule {
  feePaise: number;
  freeFromPaise: number;
  /** The largest order that can be paid on delivery; 0 when none can. */
  codMaxPaise: number;
}
export const deliveryFee = (rule: Omit<ShippingRule, "codMaxPaise">, subtotal: number): number =>
  subtotal >= rule.freeFromPaise ? 0 : rule.feePaise;

/** Delivery charge rules, from app_config (same defaults as the app). */
export async function fetchShippingRule(
  client: SupabaseClient,
): Promise<ShippingRule> {
  const c = await fetchAppConfig(client, [
    "store_shipping_paise",
    "store_free_shipping_from_paise",
    "store_cod_max_paise",
  ]);
  const read = (k: string, fallback: number) =>
    typeof c[k] === "number" ? c[k] : fallback;
  return {
    feePaise: read("store_shipping_paise", 4900),
    freeFromPaise: read("store_free_shipping_from_paise", 49900),
    codMaxPaise: read("store_cod_max_paise", 0),
  };
}

/** Places an order to pay in cash on delivery. The server prices it. */
export const placeCodOrder = (
  client: SupabaseClient,
  items: { product_id: string; quantity: number }[],
  addressId: string,
) => query(() => client.rpc("place_cod_order", { p_items: items, p_address_id: addressId }));
