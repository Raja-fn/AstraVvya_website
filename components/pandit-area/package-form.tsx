"use client";

import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";

import { useGoBack } from "@/components/layout/back-button";
import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppChip } from "@/components/ui/chips";
import {
  AppCheckbox,
  AppSelect,
  AppTextArea,
  AppTextField,
} from "@/components/ui/fields";
import { StatusBanner } from "@/components/ui/misc";
import { Photo } from "@/components/ui/photo";
import { EmptyView, QueryView } from "@/components/ui/states";
import { uploadPublic } from "@/lib/media";
import {
  fetchMyPackages,
  NEW_PACKAGE,
  packageProblem,
  savePackage,
  type PackageForm as Form,
} from "@/lib/my-packages";
import {
  CATEGORY_ICONS,
  fetchTemples,
  KIND_ICONS,
  KIND_LABELS,
  POOJA_CATEGORIES,
  POOJA_KINDS,
} from "@/lib/pooja";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh, useQuery } from "@/lib/use-query";

import { useFilePicker } from "./media-input";

function Chips({ label, children }: { label: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="t-label mb-2 text-text-primary">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

const digits = (text: string) => text.replace(/\D/g, "");

function Editor({ id, initial }: { id: string | null; initial: Form }) {
  const t = useTranslations();
  const goBack = useGoBack("/astrologer/pooja");
  const showError = useShowError();
  const userId = useUserId();
  const [f, setForm] = useState(initial);
  const [busy, setBusy] = useState<"photo" | "save" | null>(null);
  const set = (change: Partial<Form>) => setForm((old) => ({ ...old, ...change }));
  const temples = useQuery("public:temples", () => fetchTemples(supabase())).data ?? [];

  const photo = useFilePicker(false, async (media) => {
    setBusy("photo");
    try {
      set({ imageUrl: await uploadPublic("community-media", userId!, media.file) });
    } catch (e) {
      showError(e);
    }
    setBusy(null);
  });
  const save = async () => {
    const problem = packageProblem(f);
    if (problem) return showToast(t(problem));
    setBusy("save");
    try {
      await savePackage(supabase(), id, f);
      refresh("my-packages:");
      showToast(t("packageSaved"));
      goBack();
    } catch (e) {
      showError(e);
      setBusy(null);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) void save();
      }}
    >
      <StatusBanner message={t("packageReviewNote")} />
      <Chips label={t("packageKind")}>
        {POOJA_KINDS.map((kind) => (
          <AppChip
            key={kind}
            icon={KIND_ICONS[kind]}
            label={t(KIND_LABELS[kind])}
            selected={f.kind === kind}
            onClick={() => set({ kind })}
          />
        ))}
      </Chips>
      {f.kind !== "temple" && (
        <Chips label={t("packageCategory")}>
          {POOJA_CATEGORIES.filter((c) => c !== "temple").map((category) => (
            <AppChip
              key={category}
              icon={CATEGORY_ICONS[category]}
              label={t("poojaCategory", { category })}
              selected={f.category === category}
              onClick={() => set({ category })}
            />
          ))}
        </Chips>
      )}
      <AppTextField
        label={t("packageTitle")}
        maxLength={100}
        value={f.title}
        onChange={(e) => set({ title: e.target.value })}
      />
      {f.kind === "temple" && (
        <AppSelect
          label={t("packageMandir")}
          value={temples.some((x) => x.slug === f.templeSlug) ? f.templeSlug! : ""}
          onChange={(e) => {
            const temple = temples.find((x) => x.slug === e.target.value);
            set(
              temple
                ? { templeSlug: temple.slug, templeName: temple.name, templeCity: temple.city }
                : { templeSlug: null },
            );
          }}
        >
          <option value="">{t("packageMandirOther")}</option>
          {temples.map((x) => (
            <option key={x.slug} value={x.slug}>
              {`${x.name}, ${x.city}`}
            </option>
          ))}
        </AppSelect>
      )}
      {f.kind === "temple" && !f.templeSlug && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <AppTextField
            label={t("packageTempleName")}
            maxLength={120}
            value={f.templeName}
            onChange={(e) => set({ templeName: e.target.value })}
          />
          <AppTextField
            label={t("packageTempleCity")}
            maxLength={80}
            value={f.templeCity}
            onChange={(e) => set({ templeCity: e.target.value })}
          />
        </div>
      )}
      <div className="grid grid-cols-2 items-end gap-3">
        <AppTextField
          label={t("packagePrice")}
          inputMode="numeric"
          maxLength={6}
          value={f.rupees}
          onChange={(e) => set({ rupees: digits(e.target.value) })}
        />
        <AppTextField
          label={t("packageDuration")}
          inputMode="numeric"
          maxLength={4}
          value={f.minutes}
          onChange={(e) => set({ minutes: digits(e.target.value) })}
        />
      </div>
      <AppTextArea
        label={t("packageDescription")}
        maxLength={2000}
        value={f.description}
        onChange={(e) => set({ description: e.target.value })}
      />
      <AppTextArea
        label={t("packageIncludes")}
        value={f.includes}
        onChange={(e) => set({ includes: e.target.value })}
      />
      {f.imageUrl && (
        <Photo
          src={f.imageUrl}
          sizes="(min-width: 768px) 640px, 100vw"
          className="h-40 rounded-card bg-surface-muted md:h-60"
        >
          {null}
        </Photo>
      )}
      {photo.input}
      <SecondaryButton
        icon="photo_outlined"
        label={t(f.imageUrl ? "packageChangePhoto" : "packagePhoto")}
        isLoading={busy === "photo"}
        disabled={busy !== null}
        onClick={photo.choose}
      />
      <AppCheckbox
        label={t("packageActive")}
        checked={f.isActive}
        onChange={(isActive) => set({ isActive })}
      />
      <PrimaryButton
        type="submit"
        label={t("packageSave")}
        isLoading={busy === "save"}
        disabled={busy !== null}
      />
    </form>
  );
}

/** A new package, or changes to the one with [id]. */
export function PackageForm({ id }: { id: string | null }) {
  const t = useTranslations();
  const userId = useUserId();
  const mine = useQuery(id && userId && `my-packages:${userId}`, () =>
    fetchMyPackages(supabase(), userId!),
  );
  if (!id) return <Editor id={null} initial={NEW_PACKAGE} />;
  return (
    <QueryView query={mine}>
      {(all) => {
        const p = all.find((x) => x.id === id);
        return p ? (
          <Editor id={id} initial={p.form} />
        ) : (
          <EmptyView title={t("poojaNotFound")} />
        );
      }}
    </QueryView>
  );
}
