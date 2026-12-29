"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";

import { Icon, type IconName } from "./icon";

/** Warning-style banner, optionally with an action. */
export function StatusBanner({
  message,
  actionLabel,
  onAction,
  icon = "info_outline",
  edgeToEdge = false,
}: {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: IconName;
  edgeToEdge?: boolean;
}) {
  return (
    <div
      role="status"
      className={`flex min-h-12 items-center gap-2 border-warning-border bg-warning-bg pr-1 pl-3 text-warning-text ${edgeToEdge ? "border-b" : "rounded-control border"}`}
    >
      <Icon name={icon} size={18} />
      <p className="t-caption flex-1 py-2.5 font-medium">{message}</p>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="t-button-small min-h-11 px-3 underline"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

/** Lavender note with an icon. */
export function InfoBanner({
  children,
  icon = "chat_bubble_outline_rounded",
}: {
  children: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-control bg-accent-soft px-3.5 py-3 text-[12.5px] leading-[1.45] text-accent">
      <Icon name={icon} size={16} />
      <div>{children}</div>
    </div>
  );
}

export function StepProgress({ step, total }: { step: number; total: number }) {
  const t = useTranslations();
  return (
    <div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full ${i < step ? "bg-accent" : "bg-border"}`}
          />
        ))}
      </div>
      <p className="t-caption mt-2 text-text-secondary">
        {t("stepOf", { step, total })}
      </p>
    </div>
  );
}

export function WalletChip({
  balancePaise,
  href,
}: {
  balancePaise: number | null;
  href?: string;
}) {
  const t = useTranslations();
  const text = balancePaise === null ? "₹ —" : formatMoney(balancePaise);
  const label =
    balancePaise === null
      ? t("walletChipNone")
      : t("walletChip", { amount: text });
  const look =
    "inline-flex h-9 items-center gap-1.5 rounded-pill border border-border bg-surface px-2.5 text-[13px] font-semibold text-text-primary";
  const content = (
    <>
      <Icon
        name="account_balance_wallet_rounded"
        size={17}
        className="text-accent"
      />
      <span aria-hidden>{text}</span>
      <span className="sr-only">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className={look}>
      {content}
    </Link>
  ) : (
    <span className={look}>{content}</span>
  );
}

const PILL_TONES = {
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-bg text-warning-text",
  muted: "bg-surface-muted text-text-secondary",
  gold: "bg-gold-gradient text-ink",
} as const;

/** Small rounded label. */
export function Pill({
  children,
  tone = "accent",
  icon,
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof PILL_TONES;
  icon?: IconName;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[11px] leading-tight font-bold ${PILL_TONES[tone]} ${className}`}
    >
      {icon && <Icon name={icon} size={13} />}
      {children}
    </span>
  );
}

/** Section title with an optional small label above and "See all" link. */
export function SectionHeader({
  title,
  eyebrow,
  subtitle,
  href,
  actionLabel,
  className = "",
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  href?: string;
  actionLabel?: string;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <div className={`flex items-end justify-between gap-3 ${className}`}>
      <div>
        {eyebrow && (
          <p className="t-eyebrow mb-1 text-text-secondary">{eyebrow}</p>
        )}
        <h2 className="t-section text-text-primary">{title}</h2>
        {subtitle && (
          <p className="t-caption mt-1 text-text-secondary">{subtitle}</p>
        )}
      </div>
      {href && (
        <Link
          href={href}
          className="t-button-small -my-2 inline-flex min-h-11 shrink-0 items-center gap-0.5 rounded-control text-accent hover:underline"
        >
          {actionLabel ?? t("commonSeeAll")}
          <span className="sr-only">: {title}</span>
          <Icon name="chevron_right_rounded" size={18} />
        </Link>
      )}
    </div>
  );
}

/** White card holding [MenuTile]s with dividers. */
export function MenuGroup({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section>
      {title && (
        <h2 className="t-eyebrow mb-2.5 px-1 text-text-secondary">{title}</h2>
      )}
      <div className="divide-y divide-divider overflow-hidden rounded-card border border-border bg-surface shadow-soft">
        {children}
      </div>
    </section>
  );
}

/** Settings row: pastel icon square, title, subtitle, chevron. */
export function MenuTile({
  icon,
  title,
  subtitle,
  tint = "bg-tile-lilac text-icon-violet",
  trailingLabel,
  destructive = false,
  href,
  onClick,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  /** Background and icon colour classes. */
  tint?: string;
  trailingLabel?: string;
  destructive?: boolean;
  href?: string;
  onClick?: () => void;
}) {
  const look =
    "flex w-full items-center gap-3.5 px-3.5 py-[13px] text-left -outline-offset-2 hover:bg-accent-tint";
  const content = (
    <>
      <span
        className={`grid size-10 shrink-0 place-items-center rounded-control ${destructive ? "bg-danger-soft text-danger" : tint}`}
      >
        <Icon name={icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block text-[15px] font-semibold ${destructive ? "text-danger" : "text-text-primary"}`}
        >
          {title}
        </span>
        {subtitle && (
          <span className="t-caption block truncate text-text-secondary">
            {subtitle}
          </span>
        )}
      </span>
      {trailingLabel && (
        <span className="rounded-pill bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-text-primary">
          {trailingLabel}
        </span>
      )}
      <Icon name="chevron_right_rounded" className="text-text-secondary" />
    </>
  );
  if (href?.startsWith("http")) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={look}>
        {content}
      </a>
    );
  }
  return href ? (
    <Link href={href} className={look}>
      {content}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={look}>
      {content}
    </button>
  );
}
