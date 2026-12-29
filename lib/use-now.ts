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

const everySecond = (listener: () => void) => {
  const timer = setInterval(listener, 1000);
  return () => clearInterval(timer);
};

/** The time to the second, for a running timer. */
export const useSeconds = (): number =>
  useSyncExternalStore(
    everySecond,
    () => Math.floor(Date.now() / 1000) * 1000,
    () => 0,
  );

/** Today in India. [rendered] is the day the server made the page. */
export const useToday = (rendered: string): string =>
  useSyncExternalStore(every, () => istToday(), () => rendered);
