"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { profilesKey } from "@/components/session/profiles";
import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppCheckbox, AppTextField } from "@/components/ui/fields";
import { StatusBanner, StepProgress } from "@/components/ui/misc";
import {
  addBirthProfile,
  birthFormOf,
  checkBirthForm,
  EARLIEST_DOB,
  emptyBirthForm,
  GENDERS,
  savePrimaryProfile,
  updateBirthProfile,
  type BirthForm as Form,
  type BirthProfile,
} from "@/lib/birth-profiles";
import { istToday } from "@/lib/dates";
import { AppError, mapError } from "@/lib/errors";
import { useErrorText } from "@/lib/use-messages";
import { forget, setQuery } from "@/lib/use-query";

import { PlaceField } from "./place-field";

/** Birth details, for the user themself or another person. */
export function BirthForm({
  onboarding = false,
  editing,
  onSaved,
}: {
  onboarding?: boolean;
  /** The saved person to change; leave out to add one. */
  editing?: BirthProfile;
  onSaved: (profile: BirthProfile) => void;
}) {
  const t = useTranslations();
  const errorText = useErrorText();
  const userId = useUserId();
  const [form, setForm] = useState<Form>(
    editing ? birthFormOf(editing) : emptyBirthForm,
  );
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<AppError | null>(null);
  const [today] = useState(() => istToday());

  const set = (change: Partial<Form>) => setForm((f) => ({ ...f, ...change }));
  const checked = checkBirthForm(form, today);
  const errors = (showErrors && checked.errors) || {};
  const say = (field: keyof typeof errors) => {
    const key = errors[field];
    return key && t(key);
  };

  const save = async () => {
    if (saving) return;
    setSaveError(null);
    if (checked.errors) return setShowErrors(true);
    if (!userId) return setSaveError(new AppError({ key: "msgSignInAgainShort" }));
    setSaving(true);
    try {
      const d = checked.details;
      const primary = onboarding || editing?.isPrimary;
      const saved = primary
        ? await savePrimaryProfile(d)
        : editing
          ? await updateBirthProfile(editing.id, d)
          : await addBirthProfile(d);
      setQuery<BirthProfile[]>(profilesKey(userId), (list = []) =>
        list.some((p) => p.id === saved.id)
          ? list.map((p) => (p.id === saved.id ? saved : p))
          : primary
            ? [saved, ...list]
            : [...list, saved],
      );
      // The server dropped the old chart; load the new one when next shown.
      for (const old of [`kundli:${saved.id}`, `life:${saved.id}`, "match:"]) {
        forget(old);
      }
      onSaved(saved);
    } catch (e) {
      setSaveError(mapError(e));
      setSaving(false);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="page-narrow space-y-4 py-5"
    >
      {onboarding && <StepProgress step={2} total={3} />}
      <h2 className="t-screen-title text-text-primary">
        {t(
          onboarding
            ? "birthHeadingSelf"
            : editing
              ? "birthHeadingEdit"
              : "birthHeadingOther",
        )}
      </h2>
      <div className="flex items-center gap-3 rounded-control border border-border bg-accent-tint p-3">
        <span className="shrink-0 rounded-control border-2 border-surface bg-tile-peach p-1.5">
          <Image src="/images/ic_kundli.png" alt="" width={34} height={34} />
        </span>
        <p className="t-caption-small">{t("birthIntro")}</p>
      </div>

      <AppTextField
        label={t("birthName")}
        placeholder={t("birthNameHint")}
        autoComplete={onboarding ? "name" : "off"}
        autoCapitalize="words"
        value={form.name}
        error={say("name")}
        disabled={saving}
        onChange={(e) => set({ name: e.target.value })}
      />

      <fieldset disabled={saving}>
        <legend className="t-label mb-1.5 text-text-primary">
          {t("birthGender")}
        </legend>
        <div
          className={`flex overflow-hidden rounded-control border bg-surface ${errors.gender ? "border-danger" : "border-border-input"}`}
        >
          {GENDERS.map((gender) => (
            <label
              key={gender}
              className="relative flex h-[52px] flex-1 cursor-pointer items-center justify-center has-checked:bg-accent has-checked:font-bold has-checked:text-white has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-accent-bright"
            >
              <input
                type="radio"
                name="gender"
                value={gender}
                checked={form.gender === gender}
                onChange={() => set({ gender })}
                className="sr-only"
              />
              {t("genderName", { gender })}
            </label>
          ))}
        </div>
        {errors.gender && (
          <p role="alert" className="t-caption-small mt-1.5 px-4 text-danger">
            {say("gender")}
          </p>
        )}
      </fieldset>

      <AppTextField
        label={t("birthDate")}
        type="date"
        min={EARLIEST_DOB}
        max={today}
        value={form.dob}
        error={say("dob")}
        disabled={saving}
        onChange={(e) => set({ dob: e.target.value })}
      />
      <div>
        <AppTextField
          label={t("birthTime")}
          type={form.tobUnknown ? "text" : "time"}
          placeholder={t("birthTimeUnknown")}
          value={form.tobUnknown ? "" : form.tob}
          error={say("tob")}
          disabled={saving || form.tobUnknown}
          onChange={(e) => set({ tob: e.target.value })}
        />
        <AppCheckbox
          label={t(onboarding ? "birthNoTimeSelf" : "birthNoTimeOther")}
          checked={form.tobUnknown}
          disabled={saving}
          onChange={(tobUnknown) => set({ tobUnknown })}
        />
        {form.tobUnknown && (
          <p className="t-caption-small pl-7 text-text-secondary">
            {t("birthNoTimeNote")}
          </p>
        )}
      </div>

      <PlaceField
        value={form.place}
        onChange={(place) => set({ place })}
        error={say("place")}
        disabled={saving}
      />

      {saveError && (
        <StatusBanner icon="error_outline" message={errorText(saveError)} />
      )}
      <PrimaryButton
        type="submit"
        label={t(onboarding ? "commonContinue" : "commonSave")}
        trailingIcon={onboarding ? "arrow_forward_rounded" : "check_rounded"}
        isLoading={saving}
      />
    </form>
  );
}
