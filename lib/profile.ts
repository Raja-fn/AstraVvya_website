import { query } from "./backend";
import { supabase } from "./supabase/client";

export async function fetchWalletBalance(userId: string): Promise<number> {
  const row = await query(() =>
    supabase()
      .from("wallets")
      .select("balance_paise")
      .eq("user_id", userId)
      .maybeSingle(),
  );
  return (row as { balance_paise: number } | null)?.balance_paise ?? 0;
}

/** "pending", "approved" or "rejected"; null if they never applied. */
export async function fetchApplicationStatus(
  userId: string,
): Promise<string | null> {
  const row = await query(() =>
    supabase()
      .from("pandit_applications")
      .select("status")
      .eq("user_id", userId)
      .maybeSingle(),
  );
  return (row as { status: string } | null)?.status ?? null;
}
