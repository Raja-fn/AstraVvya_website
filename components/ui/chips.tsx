"use client";

import type { ReactNode } from "react";

import { Icon, type IconName } from "./icon";

export function AppChip({
  label,
  selected,
  onClick,
  icon,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  icon?: IconName;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`t-chip inline-flex h-11 shrink-0 items-center gap-1.5 rounded-pill border px-3.5 whitespace-nowrap transition-colors ${
        selected
          ? "border-accent bg-accent font-semibold text-white"
          : "border-border bg-surface text-text-body hover:border-accent-light"
      }`}
    >
      {icon && <Icon name={icon} size={16} />}
      {label}
    </button>
  );
}

/** Sideways row of single-choice chips. */
export function FilterChipRow({
  labels,
  selectedIndex,
  onSelected,
  leading,
  label,
  className = "",
}: {
  labels: string[];
  selectedIndex: number;
  onSelected: (index: number) => void;
  leading?: ReactNode;
  label?: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`rail gap-2 ${className}`}>
      {leading}
      {labels.map((l, i) => (
        <AppChip
          key={l}
          label={l}
          selected={i === selectedIndex}
          onClick={() => onSelected(i)}
        />
      ))}
    </div>
  );
}
