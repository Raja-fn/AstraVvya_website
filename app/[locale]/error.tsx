"use client";

import { useEffect } from "react";

import { ErrorView } from "@/components/ui/states";

export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="page py-16">
      <ErrorView error={null} onRetry={reset} />
    </div>
  );
}
