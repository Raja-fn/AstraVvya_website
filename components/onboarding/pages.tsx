"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useKundli } from "@/components/kundli/use-kundli";
import { TopBar } from "@/components/layout/top-bar";
import { useLogOut } from "@/components/profile/log-out";
import {
  useBirthProfiles,
  usePrimaryProfile,
} from "@/components/session/profiles";
import { PrimaryButton, TextButton } from "@/components/ui/buttons";
import { StepProgress } from "@/components/ui/misc";
import { EmptyView, ErrorView, LoadingView, QueryView } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import { personAdded } from "@/lib/added-person";
import type { BirthProfile } from "@/lib/birth-profiles";
import { safeNext } from "@/lib/private-paths";

import { BirthForm } from "./birth-form";

/** Step 2: the user's own birth details. */
export function OnboardingDetails() {
  const t = useTranslations();
  const router = useRouter();
  const logOut = useLogOut();
  const next = safeNext(useSearchParams().get("next"));
  const profiles = useBirthProfiles();
  const done = profiles.data?.some((p) => p.isPrimary) ?? false;
  useEffect(() => {
    if (done) {
      router.replace(`/onboarding/preparing?next=${encodeURIComponent(next)}`);
    }
  }, [done, next, router]);
  return (
    <>
      <TopBar
        narrow
        title={t("appName")}
        showBack={false}
        actions={<TextButton label={t("profileLogOut")} onClick={logOut} />}
      />
      <QueryView query={profiles}>
        {() => (done ? <LoadingView /> : <BirthForm onboarding onSaved={() => {}} />)}
      </QueryView>
    </>
  );
}

/** Step 3: the chart is worked out, then on to Home. */
export function PreparingKundli() {
  const t = useTranslations();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const profile = usePrimaryProfile();
  const kundli = useKundli(profile?.id);
  const ready = kundli.data !== undefined && !kundli.loading;
  useEffect(() => {
    if (ready) router.replace(next);
  }, [ready, next, router]);
  const failed = kundli.error && !kundli.loading;
  return (
    <>
      <TopBar narrow title={t("appName")} showBack={false} />
      <div className="page-narrow py-5">
        <StepProgress step={3} total={3} />
        {failed ? (
          <div className="py-12">
            <ErrorView error={kundli.error} onRetry={kundli.retry} />
            <PrimaryButton
              label={t("preparingContinue")}
              onClick={() => router.replace(next)}
            />
          </div>
        ) : (
          <div role="status" className="flex flex-col items-center py-16 text-center">
            <Image
              src="/images/zodiac_wheel.webp"
              alt=""
              width={220}
              height={220}
              priority
              className="animate-spin-slow"
            />
            <p className="t-section mt-5 text-text-primary">
              {t("preparingHeading")}
            </p>
            <p className="t-caption mt-1.5 text-text-secondary">
              {t("preparingBody")}
            </p>
          </div>
        )}
      </div>
    </>
  );
}

/** Adds another person, or changes someone already saved. */
export function BirthProfilePage({ id }: { id?: string }) {
  const t = useTranslations();
  const router = useRouter();
  const profiles = useBirthProfiles();
  const next = safeNext(useSearchParams().get("next") ?? "/profile");
  const leave = () => router.replace(next);
  return (
    <>
      <TopBar
        narrow
        title={t(id ? "birthEditTitle" : "birthAddTitle")}
        backTo={next}
      />
      {!id ? (
        <BirthForm
          onSaved={(saved: BirthProfile) => {
            personAdded(next, saved);
            leave();
          }}
        />
      ) : (
        <QueryView query={profiles}>
          {(list) => {
            const editing = list.find((p) => p.id === id);
            return editing ? (
              <BirthForm key={id} editing={editing} onSaved={leave} />
            ) : (
              <EmptyView title={t("msgPersonRemoved")} />
            );
          }}
        </QueryView>
      )}
    </>
  );
}
