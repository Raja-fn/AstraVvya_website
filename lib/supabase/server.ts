import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { env } from "../env";

/** For signed-in requests on the server. Makes the page dynamic. */
export async function supabaseServer(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (all) => {
        try {
          for (const { name, value, options } of all) {
            store.set(name, value, options);
          }
        } catch {
          // Server components can't set cookies; proxy.ts refreshes them.
        }
      },
    },
  });
}

/**
 * Signed-out reads of public tables, cached for [seconds] so public pages
 * stay fast. Row-level security still decides what comes back.
 */
export function supabasePublic(seconds = 60): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          cache: undefined,
          next: { revalidate: seconds },
          signal: init?.signal ?? AbortSignal.timeout(20_000),
        }),
    },
  });
}
