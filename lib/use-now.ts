"use client";

import { useSyncExternalStore } from "react";

import { istToday } from "./dates";

const STEP = 10_000;
const every = (listener: () => void) => {
  const timer = setInterval(listener, STEP);
  return () => clearInterval(timer);
};

/** The time, refreshed every few seconds. Null while the server renders. */
export const useNow = (): number | null =>
  useSyncExternalStore(
    every,
    () => Math.floor(Date.now() / STEP) * STEP,
    () => null,
  );

/** Today in India. [rendered] is the day the server made the page. */
export const useToday = (rendered: string): string =>
  useSyncExternalStore(every, () => istToday(), () => rendered);
