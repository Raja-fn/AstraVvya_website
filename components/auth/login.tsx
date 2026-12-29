"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { LanguageButton } from "@/components/layout/language-sheet";
import { useBirthProfiles } from "@/components/session/profiles";
import { useSession } from "@/components/session/session-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { IconButton, PrimaryButton, TextButton } from "@/components/ui/buttons";
import { AppTextField } from "@/components/ui/fields";
import { Icon } from "@/components/ui/icon";
import { InfoBanner, StatusBanner, StepProgress } from "@/components/ui/misc";
import { HeaderPattern, StarField } from "@/components/ui/night-sky";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { locales } from "@/i18n/routing";
import { sendOtp, signInWithGoogle, verifyOtp } from "@/lib/auth";
import { AppError, mapError } from "@/lib/errors";
import { normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/private-paths";
import { fetchLanguage } from "@/lib/session";
import { useErrorText } from "@/lib/use-messages";

import { OtpInput } from "./otp-input";

const RESEND_SECONDS = 60;

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Step 1: a phone number and then its code, or Google. */
export function Login() {
  const t = useTranslations();
  const locale = useLocale();
  const params = useSearchParams();
  const router = useRouter();
  const errorText = useErrorText();
  const { status, user, role } = useSession();
  const profiles = useBirthProfiles();
  const next = safeNext(params.get("next"));

  const [input, setInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"phone" | "google" | null>(null);
  const [error, setError] = useState<AppError | null>(
    params.get("error") === "google"
      ? new AppError({ key: "msgGoogleFailed" })
      : null,
  );
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(resendIn - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // New users enter their birth details first; pandits skip that step.
  const target = !role
    ? null
    : role === "astrologer"
      ? next === "/"
        ? "/astrologer"
        : next
      : profiles.data?.some((p) => p.isPrimary) || profiles.error
        ? next
        : profiles.data
          ? `/onboarding/birth-details?next=${encodeURIComponent(next)}`
          : null;

  // Signed in: go on to where they were, in the language they saved.
  useEffect(() => {
    if (status !== "signedIn" || !user || !target) return;
    let left = false;
    fetchLanguage(user.id)
      .catch(() => null)
      .then((saved) => {
        if (left) return;
        router.replace(target, {
          locale: locales.find((l) => l === saved) ?? locale,
        });
      });
    return () => {
      left = true;
    };
  }, [status, user, target, router, locale]);

  const run = async (kind: "phone" | "google", action: () => Promise<void>) => {
    if (busy) return;
    setBusy(kind);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(mapError(e));
      setBusy(null);
      return;
    }
    // Leaving for Google keeps the spinner until the page goes.
    if (kind === "phone") setBusy(null);
  };

  const send = (raw: string) => {
    const number = normalizePhone(raw);
    if (!number) return setError(new AppError({ key: "msgValidPhone" }));
    void run("phone", async () => {
      await sendOtp(number);
      setPhone(number);
      setResendIn(RESEND_SECONDS);
    });
  };

  const verify = (value: string) => {
    if (!phone) return;
    if (!/^\d{6}$/.test(value)) {
      return setError(new AppError({ key: "msgEnterCode" }));
    }
    void run("phone", () => verifyOtp(phone, value));
  };

  const changeNumber = () => {
    setPhone(null);
    setCode("");
    setError(null);
    setResendIn(0);
  };

  const message = error && errorText(error);
  const entering = phone !== null;

  return (
    <div className="relative flex min-h-dvh flex-col bg-header-gradient md:min-h-[calc(100dvh-69px)] md:items-center md:justify-center md:py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <HeaderPattern className="opacity-60" />
        <StarField />
      </div>
      <div className="absolute top-2 right-2 z-10 md:hidden">
        <LanguageButton dark />
      </div>
      <div
        className={`relative flex flex-col items-center justify-center text-center text-white transition-all duration-300 ${entering ? "h-[126px] md:h-24" : "h-[276px] md:h-52"}`}
      >
        <div className="animate-float">
          <BrandLogo size={entering ? 44 : 84} />
        </div>
        <p
          className={`mt-2.5 leading-tight font-extrabold ${entering ? "text-[15px]" : "text-[30px]"}`}
        >
          {t("appName")}
        </p>
        {!entering && (
          <p className="mt-1.5 text-[11px] font-semibold tracking-[2.4px] text-white/90 uppercase">
            {t("loginTagline")}
          </p>
        )}
      </div>

      <div className="relative flex-1 rounded-t-sheet bg-background px-5 pt-6 pb-8 md:w-full md:max-w-[460px] md:flex-none md:rounded-sheet md:px-8 md:shadow-card">
        <div className="mx-auto max-w-[460px]">
          <div className="mb-5 flex items-center gap-3">
            {entering && (
              <IconButton
                icon="arrow_back_ios_new_rounded"
                size={18}
                label={t("commonBack")}
                bordered
                disabled={!!busy}
                onClick={changeNumber}
              />
            )}
            <div className="flex-1">
              <StepProgress step={1} total={3} />
            </div>
          </div>

          {status === "signedIn" ? (
            <div className="flex justify-center py-16 text-accent">
              <Spinner size={28} />
              <span className="sr-only">{t("commonLoading")}</span>
            </div>
          ) : entering ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                verify(code);
              }}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-chip bg-accent-soft text-accent">
                  <Icon name="sms_outlined" size={20} />
                </span>
                <h1 className="t-screen-title text-text-primary">
                  {t("loginVerifyTitle")}
                </h1>
              </div>
              <p className="mt-2.5">
                {t("loginCodeSentTo")}
                <span className="t-body-strong text-text-primary">{phone}</span>
              </p>
              <div className="my-4">
                <InfoBanner>{t("loginLatestSms")}</InfoBanner>
              </div>
              <OtpInput
                label={t("loginCodeLabel")}
                value={code}
                onChange={setCode}
                onCompleted={verify}
                disabled={!!busy}
              />
              {message && (
                <p role="alert" className="t-caption-small mt-2 text-danger">
                  {message}
                </p>
              )}
              <PrimaryButton
                type="submit"
                className="mt-5"
                label={t("loginVerify")}
                trailingIcon="check_rounded"
                isLoading={busy === "phone"}
              />
              <div className="mt-2 flex flex-wrap items-center justify-center">
                <TextButton
                  tone="muted"
                  disabled={!!busy || resendIn > 0}
                  onClick={() => send(phone)}
                  label={
                    resendIn > 0
                      ? t("loginResendIn", {
                          time: `${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, "0")}`,
                        })
                      : t("loginResend")
                  }
                />
                <span aria-hidden className="h-4 w-px bg-border-input" />
                <TextButton
                  icon="edit_outlined"
                  disabled={!!busy}
                  onClick={changeNumber}
                  label={t("loginChangeNumber")}
                />
              </div>
            </form>
          ) : (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
              >
                <h1 className="t-screen-title text-text-primary">
                  {t("loginEnterMobile")}
                </h1>
                <p className="mt-1 mb-5">{t("loginWeText")}</p>
                {error?.key === "msgGoogleFailed" && (
                  <div className="mb-4">
                    <StatusBanner icon="error_outline" message={message!} />
                  </div>
                )}
                <AppTextField
                  label={t("addressPhone")}
                  placeholder="98765 43210"
                  helper={t("loginOutsideIndia")}
                  error={error?.key === "msgGoogleFailed" ? null : message}
                  type="tel"
                  autoComplete="tel"
                  value={input}
                  disabled={!!busy}
                  onChange={(e) => setInput(e.target.value)}
                />
                <PrimaryButton
                  type="submit"
                  className="mt-5"
                  label={t("loginSendCode")}
                  trailingIcon="arrow_forward_rounded"
                  isLoading={busy === "phone"}
                  disabled={busy === "google"}
                />
              </form>
              <div className="my-4 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="t-caption text-text-secondary">
                  {t("loginOr")}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
              <button
                type="button"
                disabled={!!busy}
                onClick={() =>
                  void run("google", () => signInWithGoogle(locale, next))
                }
                className="pressable t-button flex h-[52px] w-full items-center justify-center gap-3 rounded-control border border-[#747775] bg-white text-[#1f1f1f] disabled:opacity-60"
              >
                {busy === "google" ? <Spinner size={22} /> : <GoogleLogo />}
                {t("loginGoogle")}
              </button>
              <p className="t-caption-small mt-4 flex items-center justify-center gap-1.5 text-text-secondary">
                <Icon name="verified_user_outlined" size={15} />
                {t("loginSecure")}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
