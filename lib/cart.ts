"use client";

import { useSyncExternalStore } from "react";

/**
 * The cart, kept in this browser. Only product ids and quantities are saved:
 * prices always come from the server.
 */
export type CartItems = Readonly<Record<string, number>>;
interface Cart {
  /** Whose cart it is; null for someone who hasn't signed in yet. */
  owner: string | null;
  items: CartItems;
}

const KEY = "av:cart";
const EMPTY: Cart = { owner: null, items: {} };
let cart: Cart | null = null;
const listeners = new Set<() => void>();

export function parseCart(text: string | null): Cart {
  try {
    const c = JSON.parse(text ?? "") as Partial<Cart> | null;
    if (!c || typeof c.items !== "object" || c.items === null) return EMPTY;
    const items = Object.fromEntries(
      Object.entries(c.items).filter(
        ([, n]) => Number.isInteger(n) && n > 0 && n <= 20,
      ),
    );
    return { owner: typeof c.owner === "string" ? c.owner : null, items };
  } catch {
    return EMPTY;
  }
}

function read(): Cart {
  if (!cart) {
    try {
      cart = parseCart(localStorage.getItem(KEY));
    } catch {
      cart = EMPTY; // Storage is blocked: the cart lasts until the page closes.
    }
  }
  return cart;
}

function write(next: Cart) {
  cart = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Full or blocked storage.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  // Changes made in another tab.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    cart = null;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useCart = (): CartItems =>
  useSyncExternalStore(subscribe, () => read().items, () => EMPTY.items);

/** False until the browser has read the cart, so "empty" doesn't flash. */
export const useCartReady = (): boolean =>
  useSyncExternalStore(subscribe, () => true, () => false);

/** Returns false when that's more than [max] of the product. */
export function setQuantity(id: string, quantity: number, max: number): boolean {
  if (quantity > max) return false;
  const { owner, items } = read();
  const rest = Object.fromEntries(Object.entries(items).filter(([k]) => k !== id));
  write({ owner, items: quantity > 0 ? { ...items, [id]: quantity } : rest });
  return true;
}

export const clearCart = (): void => write({ ...read(), items: {} });

/**
 * A cart started before signing in goes to the account; another person's
 * cart never shows.
 */
export function claimCart(userId: string | null): void {
  const { owner, items } = read();
  if (owner === userId) return;
  write({ owner: userId, items: owner === null ? items : {} });
}
