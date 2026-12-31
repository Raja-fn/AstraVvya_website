"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";

import { useGoBack } from "@/components/layout/back-button";
import { ServiceCard } from "@/components/pandits/pandit-profile";
import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton, SecondaryButton, TextButton } from "@/components/ui/buttons";
import { AppChip } from "@/components/ui/chips";
import { AppTextArea, AppTextField } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { OrbitRings, StarField } from "@/components/ui/night-sky";
import { Photo } from "@/components/ui/photo";
import { Sheet } from "@/components/ui/sheet";
import { QueryView } from "@/components/ui/states";
import {
  SERVICE_ICONS,
  type PanditService,
  type ServiceKind,
} from "@/lib/astrologers";
import { uploadPublic } from "@/lib/media";
import {
  applicationProblems,
  EMPTY_APPLICATION,
  fetchApplication,
  MAX_SERVICES,
  PANDIT_LANGUAGES,
  PANDIT_SKILLS,
  sendApplication,
  type ApplicationField,
  type ApplicationForm,
  type PanditApplication,
} from "@/lib/pandit";
import { EMPTY_PAYOUT, payoutProblems, savePayout, type SavedPayout } from "@/lib/payout";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh, useQuery } from "@/lib/use-query";

import { useFilePicker, useObjectUrl } from "./media-input";
import { PayoutFields, PayoutSummary, usePayout } from "./payout";

/** What happens after applying, for someone who hasn't yet. */
function IntroCard() {
  const t = useTranslations();
  const steps = [
    ["edit_note_rounded", "panditStep1"],
    ["verified_user_outlined", "panditStep2"],
    ["auto_awesome_rounded", "panditStep3"],
  ] as const;
  return (
    <section className="relative overflow-hidden rounded-card bg-night-card p-[18px] text-white">
      <StarField />
      <OrbitRings size={170} opacity={0.35} className="absolute -top-12 -right-12" />
      <div className="relative">
        <h2 className="t-section">{t("panditIntroTitle")}</h2>
        <p className="t-caption-small mt-1.5 text-white/80">{t("panditIntroBody")}</p>
        <ol className="mt-3.5 space-y-2">
          {steps.map(([icon, text], i) => (
            <li key={text} className="flex items-center gap-2.5">
              <span className="t-caption-small grid size-[30px] shrink-0 place-items-center rounded-full bg-gold-gradient font-extrabold text-ink">
                {i + 1}
              </span>
              <Icon name={icon} size={18} className="text-gold" />
              <span className="t-caption-small font-semibold">{t(text)}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const STATUS = {
  pending: {
    icon: "hourglass_top_rounded",
    box: "border-warning-border bg-warning-bg",
    tone: "text-warning-text",
    title: "panditStatusPending",
    body: "panditStatusPendingBody",
  },
  approved: {
    icon: "verified_rounded",
    box: "border-success/30 bg-success-soft",
    tone: "text-success",
    title: "panditStatusApproved",
    body: "panditStatusApprovedBody",
  },
  rejected: {
    icon: "error_outline_rounded",
    box: "border-danger/30 bg-danger-soft",
    tone: "text-danger",
    title: "panditStatusRejected",
    body: "panditStatusRejectedBody",
  },
} as const;

/** Where an application stands, and what the admin said. */
function StatusCard({ app }: { app: PanditApplication }) {
  const t = useTranslations();
  const s = STATUS[app.status];
  return (
    <section className={`flex gap-3 rounded-card border p-4 ${s.box}`}>
      <Icon name={s.icon} className={s.tone} />
      <div className="min-w-0">
        <h2 className={`t-card-title ${s.tone}`}>{t(s.title)}</h2>
        <p className="t-caption mt-1 text-text-body">{t(s.body)}</p>
        {app.adminNote && (
          <p className="t-body-strong mt-2 wrap-break-word text-text-primary">
            {t("panditAdminNote", { note: app.adminNote })}
          </p>
        )}
      </div>
    </section>
  );
}

function Section({
  title,
  subtitle,
  error,
  children,
}: {
  title: string;
  subtitle?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="t-section text-text-primary">{title}</h2>
      {subtitle && <p className="t-caption-small mt-0.5 text-text-secondary">{subtitle}</p>}
      <div className="mt-2.5">{children}</div>
      {error && (
        <p role="alert" className="t-caption-small mt-1.5 text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

/** Chips to pick several of. */
function Choices({
  options,
  picked,
  label,
  disabled,
  onChange,
}: {
  options: string[];
  picked: string[];
  label: (option: string) => string;
  disabled: boolean;
  onChange: (picked: string[]) => void;
}) {
  return (
    <fieldset disabled={disabled} className="flex flex-wrap gap-2 disabled:opacity-60">
      {options.map((o) => {
        const selected = picked.includes(o);
        return (
          <AppChip
            key={o}
            label={label(o)}
            selected={selected}
            icon={selected ? "check_rounded" : undefined}
            onClick={() =>
              onChange(selected ? picked.filter((x) => x !== o) : [...picked, o])
            }
          />
        );
      })}
    </fieldset>
  );
}

const NEW_SERVICE: PanditService = {
  kind: "audio_call", title: "", description: "", durationMinutes: null, pricePaise: null,
};

function ServiceEditor({
  initial,
  onSave,
}: {
  initial: PanditService | null;
  onSave: (service: PanditService) => void;
}) {
  const t = useTranslations();
  const [s, setService] = useState(initial ?? NEW_SERVICE);
  const [minutes, setMinutes] = useState(String(initial?.durationMinutes ?? ""));
  const [bad, setBad] = useState(false);
  const kindName = t("serviceKindName", { kind: s.kind });
  return (
    <form
      className="space-y-3.5"
      onSubmit={(e) => {
        e.preventDefault();
        const n = minutes === "" ? null : Number(minutes);
        if (n !== null && (n < 1 || n > 600)) return setBad(true);
        onSave({
          ...s,
          title: s.title.trim() || kindName,
          description: s.description.trim(),
          durationMinutes: n,
        });
      }}
    >
      <div className="flex flex-wrap gap-2">
        {(Object.keys(SERVICE_ICONS) as ServiceKind[]).map((kind) => (
          <AppChip
            key={kind}
            icon={SERVICE_ICONS[kind]}
            label={t("serviceKindName", { kind })}
            selected={s.kind === kind}
            onClick={() => setService({ ...s, kind })}
          />
        ))}
      </div>
      <AppTextField
        label={t("panditServiceTitle")}
        placeholder={kindName}
        maxLength={80}
        value={s.title}
        onChange={(e) => setService({ ...s, title: e.target.value })}
      />
      <AppTextArea
        label={t("panditServiceDescription")}
        maxLength={300}
        rows={3}
        value={s.description}
        onChange={(e) => setService({ ...s, description: e.target.value })}
      />
      <AppTextField
        label={t("panditServiceMinutes")}
        inputMode="numeric"
        maxLength={3}
        value={minutes}
        error={bad ? t("panditErrMinutes") : null}
        onChange={(e) => {
          setMinutes(e.target.value.replace(/\D/g, ""));
          setBad(false);
        }}
      />
      <PrimaryButton type="submit" label={t("commonSave")} />
    </form>
  );
}

function Form({ app, saved }: { app: PanditApplication | null; saved: SavedPayout | null }) {
  const t = useTranslations();
  const goBack = useGoBack("/profile");
  const showError = useShowError();
  const userId = useUserId();
  const [f, setForm] = useState<ApplicationForm>(app?.form ?? EMPTY_APPLICATION);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [checked, setChecked] = useState<ReadonlySet<ApplicationField>>(new Set());
  /** The service being edited: its place in the list, or -1 for a new one. */
  const [editing, setEditing] = useState<number | null>(null);
  const [payout, setPayout] = useState(EMPTY_PAYOUT);
  const [changingPayout, setChangingPayout] = useState(!saved);
  const [payoutChecked, setPayoutChecked] = useState(false);
  const [sending, setSending] = useState(false);
  const top = useRef<HTMLFormElement>(null);
  const picker = useFilePicker(false, (m) => setPhoto(m.file));
  const preview = useObjectUrl(photo);

  const locked = app?.status === "approved";
  const off = locked || sending;
  const problems = applicationProblems(f, !!photo || !!f.photoUrl);
  // Shown after the first try to send, and gone once the field is right.
  const error = (field: ApplicationField) => {
    const key = checked.has(field) ? problems[field] : undefined;
    return key && t(key);
  };
  const set = (change: Partial<ApplicationForm>) => setForm((old) => ({ ...old, ...change }));

  const send = async () => {
    const wrong = Object.keys(problems) as ApplicationField[];
    setChecked(new Set(wrong));
    setPayoutChecked(true);
    if (wrong.length || (changingPayout && Object.keys(payoutProblems(payout)).length)) {
      showToast(t("panditFixErrors"));
      requestAnimationFrame(() =>
        top.current?.querySelector("[role=alert]")?.scrollIntoView({ block: "center" }),
      );
      return;
    }
    setSending(true);
    try {
      let { photoUrl } = f;
      if (photo) {
        photoUrl = await uploadPublic("pandit-photos", userId!, photo);
        // A second try doesn't upload it again.
        set({ photoUrl });
        setPhoto(null);
      }
      if (changingPayout) await savePayout(supabase(), payout);
      await sendApplication(supabase(), userId!, app?.id ?? null, { ...f, photoUrl });
      refresh("payout:");
      refresh("pandit-application:");
      refresh("pandit-status:");
      showToast(t(app ? "panditResent" : "panditSent"));
      goBack();
    } catch (e) {
      showError(e);
      setSending(false);
    }
  };

  return (
    <>
      <form
        ref={top}
        noValidate
        className="space-y-7"
        onSubmit={(e) => {
          e.preventDefault();
          if (!off) void send();
        }}
      >
        {app ? <StatusCard app={app} /> : <IntroCard />}

        <Section title={t("panditPhotoTitle")} error={error("photo")}>
          {picker.input}
          <button
            type="button"
            disabled={off}
            aria-label={t("panditChoosePhoto")}
            onClick={picker.choose}
            className="pressable relative mx-auto block rounded-full disabled:cursor-not-allowed"
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- a file on this device
              <img
                src={preview}
                alt=""
                className="size-[116px] rounded-full border-[3px] border-gold object-cover"
              />
            ) : (
              <Photo
                src={f.photoUrl}
                sizes="116px"
                className="grid size-[116px] place-items-center rounded-full border-[3px] border-gold bg-accent-soft text-accent"
              >
                <Icon name="person_rounded" size={56} />
              </Photo>
            )}
            <span className="absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 border-surface bg-accent text-white">
              <Icon name="photo_camera_outlined" size={18} />
            </span>
          </button>
        </Section>

        <Section title={t("panditAboutYou")}>
          <div className="grid grid-cols-2 items-start gap-3.5">
            <div className="col-span-2 md:col-span-1">
              <AppTextField
                label={t("panditName")}
                autoComplete="name"
                maxLength={80}
                disabled={off}
                value={f.name}
                error={error("name")}
                onChange={(e) => set({ name: e.target.value })}
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <AppTextField
                label={t("panditPhone")}
                helper={t("panditPhoneHelp")}
                type="tel"
                autoComplete="tel"
                maxLength={16}
                disabled={off}
                value={f.phone}
                error={error("phone")}
                onChange={(e) => set({ phone: e.target.value.replace(/[^\d+ ]/g, "") })}
              />
            </div>
            <AppTextField
              label={t("panditCity")}
              maxLength={80}
              disabled={off}
              value={f.city}
              onChange={(e) => set({ city: e.target.value })}
            />
            <AppTextField
              label={t("panditExperience")}
              inputMode="numeric"
              maxLength={2}
              disabled={off}
              value={f.years}
              error={error("years")}
              onChange={(e) => set({ years: e.target.value.replace(/\D/g, "") })}
            />
            <div className="col-span-2">
              <AppTextArea
                label={t("panditBio")}
                placeholder={t("panditBioHint")}
                rows={5}
                maxLength={2000}
                disabled={off}
                value={f.bio}
                error={error("bio")}
                onChange={(e) => set({ bio: e.target.value })}
              />
            </div>
          </div>
        </Section>

        <Section title={t("panditLanguages")} error={error("languages")}>
          <Choices
            options={PANDIT_LANGUAGES}
            picked={f.languages}
            label={(name) => t("languageName", { name })}
            disabled={off}
            onChange={(languages) => set({ languages })}
          />
        </Section>
        <Section title={t("panditSpecialties")} error={error("skills")}>
          <Choices
            options={PANDIT_SKILLS}
            picked={f.skills}
            label={(name) => t("specialty", { name })}
            disabled={off}
            onChange={(skills) => set({ skills })}
          />
        </Section>

        <Section
          title={t("panditServices")}
          subtitle={t("panditServicesHelp")}
          error={error("services")}
        >
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {f.services.map((s, i) => (
              <li key={i} className="flex flex-col">
                <div className="flex-1">
                  <ServiceCard s={s} disabled={off} onOpen={() => setEditing(i)} />
                </div>
                {!off && (
                  <TextButton
                    tone="danger"
                    icon="delete_outline"
                    label={t("panditRemoveService")}
                    className="self-end"
                    onClick={() => set({ services: f.services.filter((_, j) => j !== i) })}
                  />
                )}
              </li>
            ))}
          </ul>
          {!off && f.services.length < MAX_SERVICES && (
            <SecondaryButton
              className="mt-2"
              tone="accent"
              icon="add_rounded"
              label={t("panditAddService")}
              onClick={() => setEditing(-1)}
            />
          )}
        </Section>

        <Section title={t("payoutTitle")} subtitle={t("payoutHelp")}>
          {saved && !changingPayout ? (
            <>
              <PayoutSummary saved={saved} />
              {!off && (
                <TextButton label={t("payoutChange")} onClick={() => setChangingPayout(true)} />
              )}
            </>
          ) : (
            <PayoutFields value={payout} checked={payoutChecked} disabled={off} onChange={setPayout} />
          )}
        </Section>

        <div className="space-y-3.5">
          <p className="t-caption-small text-text-secondary">{t("panditConsent")}</p>
          <PrimaryButton
            type="submit"
            icon="send_rounded"
            label={t(app ? "panditSendChanges" : "panditSend")}
            isLoading={sending}
            disabled={locked}
          />
        </div>
      </form>
      <Sheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={t(editing === -1 ? "panditAddService" : "panditEditService")}
      >
        <ServiceEditor
          initial={f.services[editing ?? -1] ?? null}
          onSave={(s) => {
            set({
              services:
                editing === -1
                  ? [...f.services, s]
                  : f.services.map((x, i) => (i === editing ? s : x)),
            });
            setEditing(null);
          }}
        />
      </Sheet>
    </>
  );
}

/** Apply to be listed as a pandit, or see how the application stands. */
export function PanditApplicationPage() {
  const userId = useUserId();
  const query = useQuery(userId && `pandit-application:${userId}`, () =>
    fetchApplication(supabase(), userId!),
  );
  const payout = usePayout();
  return (
    <QueryView query={query}>
      {(app) => (
        <QueryView query={payout}>
          {(saved) => <Form key={`${app?.id}:${app?.status}`} app={app} saved={saved} />}
        </QueryView>
      )}
    </QueryView>
  );
}
