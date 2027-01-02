"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";

import { AddressPicker, useAddresses } from "@/components/addresses/address-picker";
import { usePay } from "@/components/payments/use-pay";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppTextArea, AppTextField } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { useRouter } from "@/i18n/navigation";
import { addDays } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { bookingProblem, indiaTime, type BookingProblem } from "@/lib/orders";
import { KIND_ICONS, KIND_LABELS, type PoojaPackage } from "@/lib/pooja";
import { showToast } from "@/lib/toast";
import { useToday } from "@/lib/use-now";
import { refresh } from "@/lib/use-query";

import { PaymentPlan } from "./payment-plan";

const EMPTY = { date: "", time: "", name: "", phone: "", gotra: "", notes: "" };

/** Pick a time, fill in the devotee's details and pay the price, or the advance. */
export function BookPooja({ p, today: renderedOn }: { p: PoojaPackage; today: string }) {
  const t = useTranslations();
  const router = useRouter();
  const today = useToday(renderedOn);
  const home = p.kind === "home";
  const addresses = useAddresses(home);
  const { pay, busy, ui } = usePay();
  const form = useRef<HTMLFormElement>(null);
  const [f, setF] = useState(EMPTY);
  const [problem, setProblem] = useState<BookingProblem | null>(null);

  const field = (key: keyof typeof EMPTY) => ({
    name: key,
    value: f[key],
    onChange: (e: { target: { value: string } }) => {
      const value = e.target.value;
      setF((old) => ({
        ...old,
        [key]: key === "phone" ? value.replace(/[^0-9+]/g, "").slice(0, 15) : value,
      }));
      setProblem(null);
    },
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = bookingProblem(f, home && !addresses.chosen);
    setProblem(found);
    if (found) {
      showToast(t(found));
      const at = { poojaNeedTime: f.date ? "time" : "date", poojaNeedName: "name", poojaNeedPhone: "phone", poojaNeedAddress: "" }[found];
      (form.current?.elements.namedItem(at) as HTMLInputElement | null)?.focus();
      return;
    }
    const gotra = f.gotra.trim();
    const notes = f.notes.trim();
    const result = await pay({
      fn: "create-pooja-order",
      body: {
        package_id: p.id,
        scheduled_at: indiaTime(f.date, f.time)!.toISOString(),
        devotee_name: f.name.trim(),
        phone: f.phone,
        ...(gotra ? { gotra } : {}),
        ...(notes ? { notes } : {}),
        ...(home ? { address_id: addresses.chosen!.id } : {}),
      },
      phoneKey: "payment_phone",
      table: "pooja_bookings",
      idKey: "booking_id",
      prefill: { name: f.name.trim(), contact: f.phone },
    });
    if (!result) return;
    refresh("bookings:");
    if (result.outcome === "paid") showToast(t("poojaBooked"));
    else showToast(t("webPaymentPending"), { ms: 10_000 });
    router.replace("/pooja/bookings");
  };

  const later = p.pricePaise - p.advancePaise;
  const timeWrong = problem === "poojaNeedTime";
  return (
    <div className="page-narrow space-y-6 pt-3 pb-16">
      <AppCard>
        <div className="flex items-center gap-3">
          <Icon name={KIND_ICONS[p.kind]} className="text-accent" />
          <div className="min-w-0 flex-1">
            <h2 className="t-card-title text-text-primary">{p.title}</h2>
            <p className="t-caption-small text-text-secondary">
              {[t(KIND_LABELS[p.kind]), p.place].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className="t-price text-accent">{formatMoney(p.pricePaise)}</span>
        </div>
      </AppCard>

      {/* The address and phone sheets have forms of their own, so this one
          ends before them and the button names it. */}
      <form id="book" ref={form} onSubmit={submit} noValidate className="space-y-6">
      <fieldset>
        <legend className="t-section mb-2.5 text-text-primary">{t("poojaWhen")}</legend>
        <div className="grid grid-cols-2 items-start gap-2.5">
          <AppTextField
            type="date"
            label={t("poojaPickDate")}
            min={today}
            max={addDays(today, 179)}
            aria-invalid={timeWrong || undefined}
            {...field("date")}
          />
          <AppTextField
            type="time"
            label={t("poojaPickTime")}
            aria-invalid={timeWrong || undefined}
            {...field("time")}
          />
        </div>
        {timeWrong && (
          <p role="alert" className="t-caption-small mt-1.5 px-4 text-danger">
            {t("poojaNeedTime")}
          </p>
        )}
      </fieldset>

      <div className="space-y-3">
        <AppTextField
          label={t("poojaDevotee")}
          maxLength={80}
          autoComplete="name"
          error={problem === "poojaNeedName" ? t(problem) : null}
          {...field("name")}
        />
        <AppTextField
          label={t("poojaPhone")}
          type="tel"
          autoComplete="tel"
          error={problem === "poojaNeedPhone" ? t(problem) : null}
          {...field("phone")}
        />
        <AppTextField label={t("poojaGotra")} maxLength={60} {...field("gotra")} />
        <AppTextArea label={t("poojaNotes")} maxLength={500} rows={3} {...field("notes")} />
      </div>
      </form>

      {home && (
        <section>
          <h2 className="t-section mb-2.5 text-text-primary">{t("poojaAddress")}</h2>
          <AddressPicker
            addresses={addresses}
            label={t("poojaAddress")}
            addLabel={t("poojaAddAddress")}
            disabled={busy}
          />
          {problem === "poojaNeedAddress" && (
            <p role="alert" className="t-caption-small mt-1.5 px-4 text-danger">
              {t(problem)}
            </p>
          )}
        </section>
      )}

      <div className="space-y-4">
        {later > 0 && <PaymentPlan now={p.advancePaise} later={later} />}
        <StatusBanner icon="verified_user_outlined" message={t(later ? "webAdvanceNote" : "poojaPayNote")} />
        <PrimaryButton
          type="submit"
          form="book"
          label={t("poojaPay", { amount: formatMoney(p.advancePaise) })}
          isLoading={busy}
        />
      </div>
      {ui}
    </div>
  );
}
