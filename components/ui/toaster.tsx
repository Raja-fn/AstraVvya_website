"use client";

import { useEffect, useSyncExternalStore } from "react";

import { hideToast, toastStore } from "@/lib/toast";

export function Toaster() {
  const toast = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.get,
    () => null,
  );
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), toast.ms);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[104px] z-50 flex justify-center px-4 md:bottom-6"
    >
      {toast && (
        <div
          key={toast.id}
          className="t-body pointer-events-auto flex w-full max-w-[480px] animate-sheet-up items-center gap-3 rounded-control bg-ink px-4 py-3.5 text-white shadow-card"
        >
          <span className="flex-1">{toast.message}</span>
          {toast.action && (
            <button
              type="button"
              className="t-button-small -my-2 min-h-11 shrink-0 px-2 text-gold"
              onClick={() => {
                toast.action?.run();
                hideToast(toast.id);
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
