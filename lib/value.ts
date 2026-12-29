"use client";

import { useSyncExternalStore } from "react";

/** A value shared by parts of the site until the tab is closed. */
export function createValue<T>(initial: T) {
  let value = initial;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  };
  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((l) => l());
    },
    use: (): T =>
      useSyncExternalStore(subscribe, () => value, () => initial),
  };
}
