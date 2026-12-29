"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import type { ReactNode } from "react";

import { useErrorText } from "@/lib/use-messages";

import { SecondaryButton } from "./buttons";
import { Icon } from "./icon";
import { Spinner } from "./spinner";

export function LoadingView({ message }: { message?: string }) {
  const t = useTranslations();
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 p-6 text-accent"
    >
      <Spinner size={28} />
      <span className={message ? "t-caption text-text-secondary" : "sr-only"}>
        {message ?? t("commonLoading")}
      </span>
    </div>
  );
}

/** Grey placeholder with a light band sweeping across. */
export function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-shimmer rounded-xl bg-[linear-gradient(100deg,#eeebf4_35%,#f9f8fc_50%,#eeebf4_65%)] bg-[length:200%_100%] ${className}`}
    />
  );
}

/** [count] shimmering cards while a list loads. */
export function SkeletonList({
  count = 4,
  className = "grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3",
  itemClassName = "h-32 rounded-card",
}: {
  count?: number;
  className?: string;
  itemClassName?: string;
}) {
  const t = useTranslations();
  return (
    <div role="status" className={className}>
      <span className="sr-only">{t("commonLoading")}</span>
      {Array.from({ length: count }, (_, i) => (
        <Shimmer key={i} className={itemClassName} />
      ))}
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center p-6 text-center">
      {children}
    </div>
  );
}

export function EmptyView({
  title,
  message,
  actionLabel,
  onAction,
  actionHref,
  heading: Heading = "h2",
}: {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
  /** "h1" when this is all there is on the page. */
  heading?: "h1" | "h2";
}) {
  return (
    <Centered>
      <Image
        src="/images/empty_state.webp"
        alt=""
        width={150}
        height={150}
        className="h-[150px] w-auto"
      />
      <Heading className="t-section mt-3 text-text-primary">{title}</Heading>
      {message && (
        <p className="t-caption mt-1 text-text-secondary">{message}</p>
      )}
      {actionLabel && (
        <SecondaryButton
          className="mt-4"
          expand={false}
          label={actionLabel}
          onClick={onAction}
          href={actionHref}
        />
      )}
    </Centered>
  );
}

export function ErrorView({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry?: () => void;
}) {
  const t = useTranslations();
  const text = useErrorText();
  return (
    <div role="alert">
      <Centered>
        <Icon name="error_outline" size={40} className="text-danger" />
        <p className="t-card-title mt-3 text-text-primary">
          {t("commonLoadFailed")}
        </p>
        <p className="t-caption mt-1 text-text-secondary">{text(error)}</p>
        {onRetry && (
          <SecondaryButton
            className="mt-4"
            expand={false}
            icon="refresh"
            label={t("commonRetry")}
            onClick={onRetry}
          />
        )}
      </Centered>
    </div>
  );
}

/** Loading, error and data states of a query, handled in one place. */
export function QueryView<T>({
  query,
  loading,
  children,
}: {
  query: {
    data: T | undefined;
    error: unknown;
    loading: boolean;
    retry: () => void;
  };
  loading?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.error && !query.loading) {
    return <ErrorView error={query.error} onRetry={query.retry} />;
  }
  return loading ?? <LoadingView />;
}
