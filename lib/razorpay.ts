"use client";

import { AppError } from "./errors";
import type { PaymentCheckout } from "./payments";

type Handler = (response: unknown) => void;
type RazorpayClass = new (options: Record<string, unknown>) => {
  open(): void;
  on(event: string, handler: Handler): void;
};
const lib = () => (window as { Razorpay?: RazorpayClass }).Razorpay;

let loading: Promise<void> | null = null;

/** Loads Razorpay's checkout. Only called when someone is about to pay. */
export function loadRazorpay(): Promise<void> {
  if (lib()) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      loading = null; // So the next tap tries again.
      script.remove();
      reject(new AppError({ key: "msgOffline" }));
    };
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => (lib() ? resolve() : fail());
    script.onerror = fail;
    document.head.append(script);
  });
  return loading;
}

export type CheckoutOutcome = "success" | "cancelled" | "failed";

/**
 * Opens Razorpay's checkout and waits until it closes. "success" only means
 * the checkout finished: the server decides whether the order is paid.
 *
 * Someone can try again inside the checkout after a payment fails, so a
 * failure only counts once they close it.
 */
export function openRazorpay(
  c: PaymentCheckout,
  prefill: { name?: string; contact?: string },
): Promise<CheckoutOutcome> {
  const Razorpay = lib();
  if (!Razorpay || !c.keyId) return Promise.resolve("failed");
  return new Promise((resolve) => {
    let failed = false;
    const checkout = new Razorpay({
      key: c.keyId,
      order_id: c.orderId,
      amount: c.amountPaise,
      currency: "INR",
      name: "AstraVvya",
      description: c.description,
      prefill,
      theme: { color: "#4A3AA8" },
      handler: () => resolve("success"),
      modal: { ondismiss: () => resolve(failed ? "failed" : "cancelled") },
    });
    checkout.on("payment.failed", () => {
      failed = true;
    });
    checkout.open();
  });
}
