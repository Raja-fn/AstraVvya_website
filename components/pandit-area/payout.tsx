"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton, TextButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { AppTextField } from "@/components/ui/fields";
import { StatusBanner } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import {
  EMPTY_PAYOUT,
  fetchPayout,
  payoutProblems,
  savePayout,
  type PayoutForm,
  type SavedPayout,
} from "@/lib/payout";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh, useQuery } from "@/lib/use-query";

/** The signed-in person's saved details, masked. */
export function usePayout() {
  const userId = useUserId();
  return useQuery(userId && `payout:${userId}`, () => fetchPayout(supabase()));
}

export function PayoutFields({
  value: f,
  checked,
  disabled,
  onChange,
}: {
  value: PayoutForm;
  /** Show what's wrong, after the first try to send. */
  checked: boolean;
  disabled: boolean;
  onChange: (value: PayoutForm) => void;
}) {
  const t = useTranslations();
  const problems = checked ? payoutProblems(f) : {};
  const field = (name: keyof PayoutForm, clean: (text: string) => string) => {
    const problem = problems[name];
    return {
      value: f[name],
      disabled,
      error: problem && t(problem),
      onChange: (e: { target: { value: string } }) =>
        onChange({ ...f, [name]: clean(e.target.value) }),
    };
  };
  const digits = (text: string) => text.replace(/\D/g, "");
  const code = (text: string) => text.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (
    <div className="grid grid-cols-1 items-start gap-3.5 md:grid-cols-2">
      <div className="md:col-span-2">
        <AppTextField label={t("payoutHolder")} helper={t("payoutHolderHelp")} maxLength={100} autoComplete="off" {...field("holder", (s) => s)} />
      </div>
      <AppTextField label={t("payoutAccount")} inputMode="numeric" maxLength={18} autoComplete="off" {...field("account", digits)} />
      <AppTextField label={t("payoutAccountAgain")} inputMode="numeric" maxLength={18} autoComplete="off" onPaste={(e) => e.preventDefault()} {...field("accountAgain", digits)} />
      <AppTextField label={t("payoutIfsc")} placeholder="SBIN0001234" maxLength={11} autoComplete="off" {...field("ifsc", code)} />
      <AppTextField label={t("payoutPan")} placeholder="ABCPE1234F" maxLength={10} autoComplete="off" {...field("pan", code)} />
      <AppTextField label={t("payoutAadhaar")} helper={t("payoutAadhaarHelp")} inputMode="numeric" maxLength={4} autoComplete="off" {...field("aadhaar", digits)} />
    </div>
  );
}

export function PayoutSummary({ saved }: { saved: SavedPayout }) {
  const t = useTranslations();
  const rows = [
    [t("payoutHolder"), saved.holder],
    [t("payoutAccount"), `•••• ${saved.accountLast4}`],
    [t("payoutIfsc"), saved.ifsc],
    [t("payoutPan"), saved.panMasked],
    [t("payoutAadhaarSaved"), `•••• ${saved.aadhaarLast4}`],
  ];
  return (
    <dl className="space-y-1.5">
      {rows.map(([name, value]) => (
        <div key={name} className="flex justify-between gap-3">
          <dt className="t-caption text-text-secondary">{name}</dt>
          <dd className="t-body-strong min-w-0 text-right wrap-break-word text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function PayoutEditor({ onDone }: { onDone: () => void }) {
  const t = useTranslations();
  const showError = useShowError();
  const [f, setForm] = useState(EMPTY_PAYOUT);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setChecked(true);
    if (saving || Object.keys(payoutProblems(f)).length) return;
    setSaving(true);
    try {
      await savePayout(supabase(), f);
      refresh("payout:");
      showToast(t("payoutSaved"));
      onDone();
    } catch (cause) {
      showError(cause);
      setSaving(false);
    }
  };
  return (
    <form noValidate className="space-y-3.5" onSubmit={(e) => void save(e)}>
      <p className="t-caption-small text-text-secondary">{t("payoutHelp")}</p>
      <PayoutFields value={f} checked={checked} disabled={saving} onChange={setForm} />
      <PrimaryButton type="submit" label={t("commonSave")} isLoading={saving} />
    </form>
  );
}

/** On the dashboard: where the earnings go, or a reminder to say so. */
export function PayoutCard() {
  const t = useTranslations();
  const { data: saved } = usePayout();
  const [editing, setEditing] = useState(false);
  if (saved === undefined) return null;
  return (
    <>
      {saved ? (
        <AppCard>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <h2 className="t-card-title text-text-primary">{t("payoutTitle")}</h2>
            <TextButton label={t("payoutChange")} onClick={() => setEditing(true)} />
          </div>
          <PayoutSummary saved={saved} />
        </AppCard>
      ) : (
        <StatusBanner
          message={t("payoutMissing")}
          actionLabel={t("payoutAdd")}
          onAction={() => setEditing(true)}
        />
      )}
      <Sheet open={editing} onClose={() => setEditing(false)} title={t("payoutTitle")}>
        <PayoutEditor onDone={() => setEditing(false)} />
      </Sheet>
    </>
  );
}
