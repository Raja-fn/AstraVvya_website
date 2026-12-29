import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { env } from "../env";

let client: SupabaseClient | undefined;

/** The browser's client, with the signed-in user's session (from cookies). */
export function supabase(): SupabaseClient {
  return (client ??= createBrowserClient(env.supabaseUrl, env.supabaseAnonKey));
}
