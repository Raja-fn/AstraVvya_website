import type { ReactNode } from "react";

import { Link } from "@/i18n/navigation";

/** White card with a hairline border, 18px corners and a soft shadow. */
export function AppCard({
  children,
  href,
  onClick,
  selected = false,
  padded = true,
  className = "",
  label,
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  selected?: boolean;
  padded?: boolean;
  className?: string;
  label?: string;
}) {
  const look = `block rounded-card bg-surface ${padded ? "p-4" : "overflow-hidden"} ${
    selected
      ? "border border-accent shadow-glow ring-1 ring-accent"
      : "border border-border shadow-soft"
  } ${href || onClick ? "pressable w-full text-left hover:shadow-card" : ""} ${className}`;
  if (href) {
    return (
      <Link href={href} className={look} aria-label={label}>
        {children}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={look}
        aria-label={label}
        aria-pressed={selected}
      >
        {children}
      </button>
    );
  }
  return <div className={look}>{children}</div>;
}
