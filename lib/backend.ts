import type { SupabaseClient } from "@supabase/supabase-js";

import { mapError, mapFunctionFailure } from "./errors";

const TIMEOUT_MS = 20_000;

function timeout<T>(work: PromiseLike<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new DOMException("Timed out", "TimeoutError")),
      ms,
    );
  });
  return Promise.race([Promise.resolve(work), late]).finally(() =>
    clearTimeout(timer),
  );
}

/** Runs a backend call with a timeout; any failure becomes an AppError. */
export async function guard<T>(
  call: () => PromiseLike<T>,
  ms = TIMEOUT_MS,
): Promise<T> {
  try {
    return await timeout(call(), ms);
  } catch (e) {
    throw mapError(e);
  }
}

/** Awaits a Supabase query and returns its data, or throws an AppError. */
export function query<T>(
  request: () => PromiseLike<{ data: T; error: unknown }>,
): Promise<T> {
  return guard(async () => {
    const { data, error } = await request();
    if (error) throw error;
    return data;
  });
}

/** Calls a server function as the signed-in user. */
export function invoke<T>(
  client: SupabaseClient,
  name: string,
  body: object,
  ms = TIMEOUT_MS,
): Promise<T> {
  return guard(async () => {
    const { data, error } = await client.functions.invoke(name, { body });
    if (!error) return data as T;
    const response = (error as { context?: unknown }).context;
    if (!(response instanceof Response)) throw error;
    const json = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
    } | null;
    throw mapFunctionFailure({
      status: response.status,
      code: typeof json?.error?.code === "string" ? json.error.code : undefined,
      message:
        typeof json?.error?.message === "string"
          ? json.error.message
          : undefined,
    });
  }, ms);
}
