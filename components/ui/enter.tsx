import type { ReactNode } from "react";

/** Rises into place, a moment after the ones before it. */
export function Enter({
  index = 0,
  className = "",
  children,
}: {
  index?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`animate-fade-slide ${className}`}
      style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
    >
      {children}
    </div>
  );
}
