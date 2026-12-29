"use client";

import { useEffect, useState } from "react";

/** Hints that roll through what can be searched. Sits over an empty input. */
export function RotatingHint({ hints }: { hints: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setI((n) => n + 1), 2800);
    return () => clearInterval(timer);
  }, []);
  return (
    <span
      aria-hidden
      className="t-body pointer-events-none absolute inset-0 flex items-center overflow-hidden text-text-tertiary"
    >
      <span key={i} className="animate-hint truncate">
        {hints[i % hints.length]}
      </span>
    </span>
  );
}
