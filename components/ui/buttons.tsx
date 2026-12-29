"use client";

import { useTranslations } from "next-intl";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { Link } from "@/i18n/navigation";

import { Icon, type IconName } from "./icon";
import { Spinner } from "./spinner";

type Common = {
  label: string;
  icon?: IconName;
  /** Shown in a small circle after the label ("Send code →"). */
  trailingIcon?: IconName;
  isLoading?: boolean;
  /** Fills the width (the default, as in the app). */
  expand?: boolean;
  className?: string;
  /** Makes it a link instead of a button. */
  href?: string;
};
type Props = Common &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">;

function Base({
  label,
  icon,
  trailingIcon,
  isLoading = false,
  expand = true,
  className = "",
  href,
  look,
  iconSize = 20,
  disabled,
  type = "button",
  ...rest
}: Props & { look: string; iconSize?: number }) {
  const t = useTranslations();
  const classes = `inline-flex items-center justify-center gap-2 max-w-full select-none disabled:cursor-not-allowed ${expand ? "w-full" : ""} ${look} ${className}`;
  const content: ReactNode = isLoading ? (
    <>
      <Spinner />
      <span className="sr-only">{t("buttonLoading", { label })}</span>
    </>
  ) : (
    <>
      {icon && <Icon name={icon} size={iconSize} />}
      <span className="truncate">{label}</span>
      {trailingIcon && (
        <span className="ml-0.5 grid size-[22px] shrink-0 place-items-center rounded-full bg-white/25">
          <Icon name={trailingIcon} size={14} />
        </span>
      )}
    </>
  );
  if (href && !disabled) {
    return /^(https?:|tel:|mailto:)/.test(href) ? (
      <a
        href={href}
        className={classes}
        {...(href.startsWith("http")
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {})}
      >
        {content}
      </a>
    ) : (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...rest}
    >
      {content}
    </button>
  );
}

/** Accent gradient with a soft glow, white bold text. */
export function PrimaryButton(props: Props) {
  const off = props.disabled && !props.isLoading;
  return (
    <Base
      {...props}
      look={`pressable t-button h-[52px] rounded-control bg-accent-gradient px-5 text-white ${off ? "opacity-50" : "shadow-glow"}`}
    />
  );
}

export type SecondaryTone = "neutral" | "accent" | "success" | "danger";
const TONES: Record<SecondaryTone, string> = {
  neutral: "border-border-input text-text-primary hover:bg-surface-muted",
  accent: "border-accent text-accent hover:bg-accent-tint",
  success: "border-success text-success hover:bg-success-soft",
  danger: "border-danger text-danger hover:bg-danger-soft",
};

/** White with a 1px border. Compact is a 36px pill for cards and bars. */
export function SecondaryButton({
  tone = "neutral",
  compact = false,
  ...props
}: Props & { tone?: SecondaryTone; compact?: boolean }) {
  const shape = compact
    ? // The ::after keeps the touch target at 44px.
      "t-button-small relative h-9 rounded-pill px-3.5 after:absolute after:-inset-y-1 after:inset-x-0"
    : "t-button h-[52px] rounded-control px-5";
  return (
    <Base
      {...props}
      iconSize={compact ? 16 : 20}
      look={`pressable border bg-surface transition-colors disabled:border-border-input disabled:bg-surface disabled:text-text-tertiary ${TONES[tone]} ${shape}`}
    />
  );
}

/** Gold gradient with dark text, for Premium and temple bookings. */
export function GoldButton(props: Props) {
  return (
    <Base
      {...props}
      look="pressable t-button h-[52px] rounded-control bg-gold-gradient px-5 text-ink shadow-soft disabled:opacity-50"
    />
  );
}

/** Small gradient pill used on cards ("Chat →"). */
export function GradientPill({
  label,
  icon = "arrow_forward_rounded",
  className = "",
  href,
  ...rest
}: Omit<Common, "icon"> & { icon?: IconName | null } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "className" | "children"
  >) {
  const look = `pressable t-button-small relative inline-flex h-[38px] shrink-0 items-center gap-1 rounded-pill bg-accent-gradient px-3.5 text-white shadow-soft after:absolute after:-inset-y-1 after:inset-x-0 disabled:opacity-50 ${className}`;
  const content = (
    <>
      {label}
      {icon && <Icon name={icon} size={15} />}
    </>
  );
  return href ? (
    <Link href={href} className={look}>
      {content}
    </Link>
  ) : (
    <button type="button" className={look} {...rest}>
      {content}
    </button>
  );
}

/** Plain accent text, 44px tall. */
export function TextButton({
  tone = "accent",
  className = "",
  ...props
}: Props & { tone?: "accent" | "muted" | "danger" }) {
  const colour = {
    accent: "text-accent",
    muted: "text-text-secondary",
    danger: "text-danger",
  }[tone];
  return (
    <Base
      expand={false}
      {...props}
      iconSize={16}
      className={className}
      look={`t-button-small min-h-11 rounded-control px-3 hover:bg-accent-tint disabled:text-text-tertiary disabled:hover:bg-transparent ${colour}`}
    />
  );
}

/** Round icon-only button. [label] is what screen readers say. */
export function IconButton({
  icon,
  label,
  size = 22,
  bordered = false,
  className = "",
  href,
  ...rest
}: {
  icon: IconName;
  label: string;
  size?: number;
  bordered?: boolean;
  className?: string;
  href?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children">) {
  const look = `grid size-11 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-40 ${bordered ? "border border-border bg-surface hover:bg-surface-muted" : "hover:bg-accent/10"} ${className}`;
  return href ? (
    <Link href={href} className={look} aria-label={label} title={label}>
      <Icon name={icon} size={size} />
    </Link>
  ) : (
    <button
      type="button"
      className={look}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}
