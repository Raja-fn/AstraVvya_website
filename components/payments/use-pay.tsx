"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppTextField } from "@/components/ui/fields";
import { Sheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { invoke } from "@/lib/backend";
import { mapError } from "@/lib/errors";
import {
  checkoutFromJson,
  indianMobile,
  isRowPaid,
  waitUntil,
  type PaidTable,
} from "@/lib/payments";
import { loadRazorpay, openRazorpay } from "@/lib/razorpay";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";

export interface PayRequest {
  /** The server function that prices and saves the order. */
  fn: "create-store-order" | "create-pooja-order" | "create-chat-order";
  /** Never holds a price: the server works that out. */
  body: Record<string, unknown>;
  /** Where the function reads a number for the gateway. */
  phoneKey: "phone" | "payment_phone";
  /** Which row turns paid, and its id's name in the reply. */
  table: PaidTable;
  idKey: "store_order_id" | "booking_id" | "pass_id";
  prefill: { name?: string; contact?: string };
}

/** "pending": the gateway took the money but the server doesn't know yet. */
export type PayResult = { outcome: "paid" | "pending"; id: string };

function PhoneSheet({ onDone }: { onDone: (phone: string | null) => void }) {
  const t = useTranslations();
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const phone = indianMobile(text);
    if (phone) onDone(phone);
    else setInvalid(true);
  };
  return (
    <Sheet open onClose={() => onDone(null)} title={t("payPhoneTitle")}>
      <form onSubmit={submit} noValidate>
        <AppTextField
          type="tel"
          autoComplete="tel"
          autoFocus
          maxLength={16}
          aria-label={t("payPhoneTitle")}
          placeholder={t("payPhoneHint")}
          prefixIcon="phone_outlined"
          value={text}
          onChange={(e) => {
            setText(e.target.value.replace(/[^0-9+ ]/g, ""));
            setInvalid(false);
          }}
          error={invalid ? t("payPhoneInvalid") : null}
        />
        <div className="mt-5 flex gap-3">
          <SecondaryButton label={t("commonCancel")} onClick={() => onDone(null)} />
          <PrimaryButton label={t("commonContinue")} type="submit" />
        </div>
      </form>
    </Sheet>
  );
}

/**
 * Takes a payment the way the app does: the server makes the order, Razorpay
 * takes the money, and then we wait for the server to say it's paid. [pay]
 * resolves to null when nothing was paid; the person has been told why.
 * Render [ui] somewhere on the page.
 */
export function usePay(): {
  pay: (request: PayRequest) => Promise<PayResult | null>;
  busy: boolean;
  ui: ReactNode;
} {
  const t = useTranslations();
  const showError = useShowError();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [ask, setAsk] = useState<{ done: (p: string | null) => void } | null>(
    null,
  );

  const askPhone = () =>
    new Promise<string | null>((resolve) =>
      setAsk({
        done: (phone) => {
          setAsk(null);
          resolve(phone);
        },
      }),
    );

  async function run(r: PayRequest): Promise<PayResult | null> {
    // First, so a blocked script doesn't leave an unpaid order behind.
    await loadRazorpay();
    const create = (extra?: object) =>
      invoke<Record<string, unknown>>(supabase(), r.fn, { ...r.body, ...extra });
    let reply: Record<string, unknown>;
    let contact = r.prefill.contact;
    try {
      reply = await create();
    } catch (e) {
      if (mapError(e).code !== "phone_needed") throw e;
      const phone = await askPhone();
      if (!phone) return null;
      contact = phone;
      reply = await create({ [r.phoneKey]: phone });
    }
    const checkout = checkoutFromJson(reply);
    const id = String(reply[r.idKey]);
    if (checkout.gateway !== "razorpay") {
      console.error("The server picked a gateway this site can't open:", reply.gateway);
      showToast(t("webPaymentsUpdating"));
      return null;
    }
    const paid = () => isRowPaid(supabase(), r.table, id);
    const outcome = await openRazorpay(checkout, { ...r.prefill, contact });
    if (outcome !== "success") {
      // A payment can still go through just as the checkout is closed.
      if (await paid().catch(() => false)) return { outcome: "paid", id };
      showToast(t(outcome === "failed" ? "checkoutFailed" : "checkoutCancelled"));
      return null;
    }
    setConfirming(true);
    return { outcome: (await waitUntil(paid)) ? "paid" : "pending", id };
  }

  async function pay(request: PayRequest) {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    try {
      return await run(request);
    } catch (e) {
      showError(e);
      return null;
    } finally {
      running.current = false;
      setBusy(false);
      setConfirming(false);
    }
  }

  const ui = (
    <>
      {ask && <PhoneSheet onDone={ask.done} />}
      <Sheet open={confirming} onClose={() => {}} locked>
        <div
          role="status"
          className="flex flex-col items-center gap-4 py-8 text-center text-accent"
        >
          <Spinner size={36} />
          <p className="t-section text-text-primary">{t("webConfirmingPayment")}</p>
        </div>
      </Sheet>
    </>
  );
  return { pay, busy, ui };
}
