"use client";

import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

import { Icon, type IconName } from "./icon";

const box = (error: boolean) =>
  `t-body w-full rounded-control border bg-surface px-4 text-text-primary placeholder:text-text-tertiary outline-none disabled:border-divider disabled:text-text-tertiary ${
    error
      ? "border-danger focus:ring-1 focus:ring-danger"
      : "border-border-input focus:border-accent focus:ring-1 focus:ring-accent/50"
  }`;

type FieldProps = {
  label?: string;
  error?: string | null;
  helper?: string;
};

function Frame({
  id,
  label,
  error,
  helper,
  children,
}: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="t-label mb-1.5 block text-text-primary">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-note`} role="alert" className="t-caption-small mt-1.5 px-4 text-danger">
          {error}
        </p>
      ) : (
        helper && (
          <p id={`${id}-note`} className="t-caption-small mt-1.5 px-4 text-text-secondary">
            {helper}
          </p>
        )
      )}
    </div>
  );
}

const describe = (id: string, { error, helper }: FieldProps) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || helper ? `${id}-note` : undefined,
});

/** Input with its label above, 52px tall. */
export function AppTextField({
  label,
  error,
  helper,
  prefixIcon,
  suffix,
  className = "",
  id: givenId,
  ref,
  ...rest
}: FieldProps & {
  prefixIcon?: IconName;
  suffix?: ReactNode;
  ref?: Ref<HTMLInputElement>;
} & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = givenId ?? auto;
  return (
    <Frame id={id} label={label} error={error} helper={helper}>
      <div className="relative">
        {prefixIcon && (
          <Icon
            name={prefixIcon}
            size={20}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-text-tertiary"
          />
        )}
        <input
          ref={ref}
          id={id}
          className={`${box(!!error)} h-[52px] ${prefixIcon ? "pl-11" : ""} ${suffix ? "pr-12" : ""} ${className}`}
          {...describe(id, { error, helper })}
          {...rest}
        />
        {suffix && (
          <div className="absolute top-1/2 right-1 -translate-y-1/2 text-text-tertiary">
            {suffix}
          </div>
        )}
      </div>
    </Frame>
  );
}

export function AppTextArea({
  label,
  error,
  helper,
  className = "",
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <Frame id={id} label={label} error={error} helper={helper}>
      <textarea
        id={id}
        rows={4}
        className={`${box(!!error)} block py-3.5 ${className}`}
        {...describe(id, { error, helper })}
        {...rest}
      />
    </Frame>
  );
}

export function AppSelect({
  label,
  error,
  helper,
  children,
  className = "",
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Frame id={id} label={label} error={error} helper={helper}>
      <div className="relative">
        <select
          id={id}
          className={`${box(!!error)} h-[52px] appearance-none pr-11 ${className}`}
          {...describe(id, { error, helper })}
          {...rest}
        >
          {children}
        </select>
        <Icon
          name="expand_more"
          size={20}
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-text-tertiary"
        />
      </div>
    </Frame>
  );
}

/** Checkbox with its text, 44px tall. */
export function AppCheckbox({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="t-body flex min-h-11 cursor-pointer items-center gap-2.5 text-text-body">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-[18px] shrink-0 accent-accent"
      />
      <span>{label}</span>
    </label>
  );
}
