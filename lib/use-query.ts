"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { AppError, mapError } from "./errors";

/** A small shared cache for signed-in data read in the browser. */
export interface QueryState<T> {
  data: T | undefined;
  error: AppError | undefined;
  loading: boolean;
}

interface Entry {
  state: QueryState<unknown>;
  listeners: Set<() => void>;
  run?: () => Promise<unknown>;
  /** Only the latest load may write the result. */
  ticket: number;
  loadedAt: number;
}

const entries = new Map<string, Entry>();
const EMPTY: QueryState<never> = {
  data: undefined,
  error: undefined,
  loading: true,
};
const STALE_MS = 30_000;

function entry(key: string): Entry {
  let e = entries.get(key);
  if (!e) {
    e = { state: EMPTY, listeners: new Set(), ticket: 0, loadedAt: 0 };
    entries.set(key, e);
  }
  return e;
}

function put(e: Entry, state: QueryState<unknown>) {
  e.state = state;
  e.listeners.forEach((l) => l());
}

async function load(e: Entry) {
  if (!e.run) return;
  const ticket = ++e.ticket;
  if (!e.state.loading) put(e, { ...e.state, loading: true });
  try {
    const data = await e.run();
    if (ticket !== e.ticket) return;
    e.loadedAt = Date.now();
    put(e, { data, error: undefined, loading: false });
  } catch (error) {
    if (ticket !== e.ticket) return;
    // Keep the last value: a failed refresh shouldn't blank the screen.
    put(e, { data: e.state.data, error: mapError(error), loading: false });
  }
}

/** Reloads every cached query whose key starts with [prefix]. */
export function refresh(prefix: string): void {
  for (const [key, e] of entries) {
    if (!key.startsWith(prefix)) continue;
    e.loadedAt = 0;
    if (e.listeners.size) void load(e);
  }
}

/** Changes a cached value now, e.g. for a like or a realtime update. */
export function setQuery<T>(key: string, update: (old: T | undefined) => T | undefined): void {
  const e = entry(key);
  const data = update(e.state.data as T | undefined);
  if (data === undefined) return;
  e.ticket++;
  e.loadedAt = Date.now();
  put(e, { data, error: undefined, loading: false });
}

/** Forgets personal data when the account changes; "public:" keys stay. */
export function clearQueries(): void {
  for (const [key, e] of entries) {
    if (key.startsWith("public:")) continue;
    e.ticket++;
    e.loadedAt = 0;
    put(e, EMPTY);
  }
}

/**
 * Loads [fn] and keeps the result under [key]. A null key waits (for
 * example until the user is known). [initial] is what the server rendered,
 * shown until the browser has loaded its own.
 */
export function useQuery<T>(
  key: string | null,
  fn: () => Promise<T>,
  initial?: T,
): QueryState<T> & { retry: () => void } {
  const subscribe = useCallback(
    (listener: () => void) => {
      if (key === null) return () => {};
      const e = entry(key);
      e.listeners.add(listener);
      return () => {
        e.listeners.delete(listener);
      };
    },
    [key],
  );
  const state = useSyncExternalStore(
    subscribe,
    () => (key === null ? EMPTY : entry(key).state) as QueryState<T>,
    () => EMPTY as QueryState<T>,
  );

  useEffect(() => {
    if (key === null) return;
    entry(key).run = fn;
  });
  useEffect(() => {
    if (key === null) return;
    const e = entry(key);
    if (Date.now() - e.loadedAt > STALE_MS) void load(e);
  }, [key]);

  const retry = useCallback(() => {
    if (key !== null) void load(entry(key));
  }, [key]);
  // null is an answer ("there is none"), so only undefined falls back.
  return { ...state, data: state.data === undefined ? initial : state.data, retry };
}
