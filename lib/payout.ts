import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";

/** The pandit's part of every paid chat and pooja. The server does the split. */
export const PANDIT_SHARE = 70;

/** Bank and identity details, as typed. */
export interface PayoutForm {
  holder: string;
  account: string;
  accountAgain: string;
  ifsc: string;
  pan: string;
  /** Only the last 4 digits: the whole number may not be stored. */
  aadhaar: string;
}
export const EMPTY_PAYOUT: PayoutForm = {
  holder: "", account: "", accountAgain: "", ifsc: "", pan: "", aadhaar: "",
};

/** What the server shows of saved details. */
export interface SavedPayout {
  holder: string;
  accountLast4: string;
  ifsc: string;
  panMasked: string;
  aadhaarLast4: string;
}

/** The fields that need fixing, with the message for each. */
export function payoutProblems(f: PayoutForm) {
  const holder = f.holder.trim().length;
  const problems = {
    holder: (holder < 2 || holder > 100) && "payoutErrHolder",
    account: !/^\d{9,18}$/.test(f.account) && "payoutErrAccount",
    accountAgain: f.accountAgain !== f.account && "payoutErrAccountAgain",
    ifsc: !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(f.ifsc) && "payoutErrIfsc",
    pan: !/^[A-Z]{5}\d{4}[A-Z]$/.test(f.pan) && "payoutErrPan",
    aadhaar: !/^\d{4}$/.test(f.aadhaar) && "payoutErrAadhaar",
  } as const;
  return Object.fromEntries(
    Object.entries(problems).filter(([, message]) => message),
  ) as Partial<{ [K in keyof PayoutForm]: Exclude<(typeof problems)[K], false> }>;
}

/** The signed-in pandit's details, masked, or null if there are none yet. */
export async function fetchPayout(client: SupabaseClient): Promise<SavedPayout | null> {
  const rows = await query(() => client.rpc("my_payout_details"));
  const r = rows?.[0];
  return r
    ? {
        holder: r.account_holder,
        accountLast4: r.account_last4,
        ifsc: r.ifsc,
        panMasked: r.pan_masked,
        aadhaarLast4: r.aadhaar_last4,
      }
    : null;
}

export const savePayout = (client: SupabaseClient, f: PayoutForm) =>
  query(() =>
    client.rpc("save_payout_details", {
      p_account_holder: f.holder.trim(),
      p_account_number: f.account,
      p_ifsc: f.ifsc,
      p_pan: f.pan,
      p_aadhaar_last4: f.aadhaar,
    }),
  );
