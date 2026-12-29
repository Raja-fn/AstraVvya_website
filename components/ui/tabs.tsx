"use client";

import { useRef, type KeyboardEvent } from "react";

/** Text tabs with an accent underline. Arrow keys move between them. */
export function UnderlineTabs({
  labels,
  selectedIndex,
  onChange,
  scrollable = false,
  label,
  panelId,
}: {
  labels: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  scrollable?: boolean;
  label?: string;
  /** The id of the element the tabs switch. */
  panelId?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const next =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? labels.length - 1
          : step && (selectedIndex + step + labels.length) % labels.length;
    if (next === undefined) return;
    e.preventDefault();
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`flex h-12 border-b border-divider ${scrollable ? "rail px-2 md:px-0" : ""}`}
    >
      {labels.map((l, i) => {
        const selected = i === selectedIndex;
        return (
          <button
            key={l}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(i)}
            className={`t-body truncate border-b-[3px] px-3 -outline-offset-2 ${scrollable ? "whitespace-nowrap" : "min-w-0 flex-1"} ${
              selected
                ? "border-accent-bright font-bold text-accent"
                : "border-transparent font-medium text-text-secondary hover:text-text-primary"
            }`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}
