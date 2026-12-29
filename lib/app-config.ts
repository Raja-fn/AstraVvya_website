import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";

/** Settings the admin changes in app_config, as { key: value }. */
export async function fetchAppConfig(
  client: SupabaseClient,
  keys: string[],
): Promise<Record<string, unknown>> {
  const rows = await query(() =>
    client.from("app_config").select("key, value").in("key", keys),
  );
  return Object.fromEntries((rows ?? []).map((r) => [r.key, r.value]));
}
