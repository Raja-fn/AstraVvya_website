"use client";

/** One message at a time at the bottom of the screen, like the app's snackbar. */
export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
  ms: number;
}

let current: Toast | null = null;
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => current,
};

export function showToast(
  message: string,
  options: { action?: Toast["action"]; ms?: number } = {},
): void {
  current = {
    id: next++,
    message,
    action: options.action,
    ms: options.ms ?? 4000,
  };
  emit();
}

export function hideToast(id?: number): void {
  if (id !== undefined && current?.id !== id) return;
  current = null;
  emit();
}
