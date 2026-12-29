"use client";

import { useState } from "react";

const LENGTH = 6;

/** Six boxes under one invisible field, so paste and SMS autofill work. */
export function OtpInput({
  label,
  value,
  onChange,
  onCompleted,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onCompleted: (value: string) => void;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative">
      <div aria-hidden className="flex gap-2">
        {Array.from({ length: LENGTH }, (_, i) => {
          const active = focused && i === Math.min(value.length, LENGTH - 1);
          return (
            <span
              key={i}
              className={`grid h-14 min-w-0 flex-1 place-items-center rounded-control border bg-surface text-[22px] font-bold text-text-primary ${
                active
                  ? "border-accent-light shadow-soft ring-1 ring-accent-light"
                  : value[i]
                    ? "border-accent-bright"
                    : "border-border-input"
              }`}
            >
              {value[i]}
            </span>
          );
        })}
      </div>
      <input
        aria-label={label}
        className="absolute inset-0 size-full opacity-0"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        maxLength={LENGTH}
        value={value}
        disabled={disabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const code = e.target.value.replace(/\D/g, "").slice(0, LENGTH);
          onChange(code);
          if (code.length === LENGTH && code !== value) onCompleted(code);
        }}
      />
    </div>
  );
}
