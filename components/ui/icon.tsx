import type { IconName } from "./icon-names";

export type { IconName };

/** A Material icon, by its Flutter name. Decorative unless [label] is set. */
export function Icon({
  name,
  size = 24,
  className = "",
  label,
}: {
  name: IconName;
  size?: number;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      fill="currentColor"
      className={`shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <use href={`/icons.svg#${name}`} />
    </svg>
  );
}
