"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";

import { PrimaryButton } from "@/components/ui/buttons";
import { AppTextField } from "@/components/ui/fields";
import { Sheet } from "@/components/ui/sheet";
import {
  addAddress,
  checkAddress,
  type Address,
  type AddressErrors,
  type AddressForm,
} from "@/lib/addresses";
import { supabase } from "@/lib/supabase/client";
import { useErrorText } from "@/lib/use-messages";

const EMPTY: AddressForm = {
  name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "",
};

/** A form for a new delivery address. */
export function AddressSheet({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (address: Address) => void;
}) {
  const t = useTranslations();
  const errorText = useErrorText();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  const field = (key: keyof AddressForm, max: number) => ({
    name: key,
    value: form[key],
    maxLength: max,
    error: errors[key] ? t(errors[key]) : null,
    onChange: (e: { target: { value: string } }) => {
      const typed = e.target.value;
      const value =
        key === "pincode" ? typed.replace(/\D/g, "").slice(0, 6) : typed;
      setForm((f) => ({ ...f, [key]: value }));
      setErrors((old) => ({ ...old, [key]: undefined }));
    },
  });

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const found = checkAddress(form);
    setErrors(found);
    const inputs = e.currentTarget.elements;
    const first = Object.keys(EMPTY).find((k) => found[k as keyof AddressForm]);
    if (first) {
      (inputs.namedItem(first) as HTMLInputElement | null)?.focus();
      return;
    }
    setSaving(true);
    setFailed(null);
    try {
      onSaved(await addAddress(supabase(), form));
    } catch (error) {
      setFailed(errorText(error));
      setSaving(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title={t("addressTitle")} locked={saving}>
      <form onSubmit={save} noValidate className="space-y-3">
        <AppTextField label={t("addressName")} autoComplete="name" {...field("name", 80)} />
        <AppTextField label={t("addressPhone")} type="tel" autoComplete="tel" {...field("phone", 20)} />
        <AppTextField label={t("addressLine1")} autoComplete="address-line1" {...field("line1", 200)} />
        <AppTextField label={t("addressLine2")} autoComplete="address-line2" {...field("line2", 200)} />
        <div className="grid grid-cols-2 items-start gap-3">
          <AppTextField label={t("addressCity")} autoComplete="address-level2" {...field("city", 80)} />
          <AppTextField label={t("addressPincode")} inputMode="numeric" autoComplete="postal-code" {...field("pincode", 12)} />
        </div>
        <AppTextField label={t("addressState")} autoComplete="address-level1" {...field("state", 80)} />
        {/* Inside the dialog: a message behind it couldn't be seen. */}
        {failed && (
          <p role="alert" className="t-caption text-danger">
            {failed}
          </p>
        )}
        <div className="pt-2">
          <PrimaryButton type="submit" label={t("addressSave")} isLoading={saving} />
        </div>
      </form>
    </Sheet>
  );
}
