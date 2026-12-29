import { guard, invoke } from "./backend";
import { AppError } from "./errors";
import { supabase } from "./supabase/client";

export const RETURN_COOKIE = "av_return";

export const sendOtp = (phone: string) =>
  guard(async () => {
    const { error } = await supabase().auth.signInWithOtp({ phone });
    if (error) throw error;
  });

export const verifyOtp = (phone: string, token: string) =>
  guard(async () => {
    const { error } = await supabase().auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });
    if (error) throw error;
  });

/** Leaves for Google; app/auth/callback brings the visitor back. */
export async function signInWithGoogle(locale: string, next: string) {
  // Kept in a cookie, because Supabase matches the redirect address exactly.
  document.cookie = `${RETURN_COOKIE}=${encodeURIComponent(`${locale}|${next}`)}; path=/; max-age=600; samesite=lax`;
  try {
    const { error } = await supabase().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) throw error;
  } catch (cause) {
    throw new AppError({ key: "msgGoogleFailed" }, { cause });
  }
}

/** This browser only, so other devices stay signed in. */
export const signOut = () =>
  guard(async () => {
    const { error } = await supabase().auth.signOut({ scope: "local" });
    if (error) throw error;
  });

/** Deletes the account and all its data on the server, then signs out. */
export async function deleteAccount(): Promise<void> {
  try {
    await invoke(supabase(), "delete-account", {});
  } catch (e) {
    // e.g. "Please contact support to close an astrologer account."
    const failure = (e as AppError).cause as
      | { status?: number; message?: string }
      | undefined;
    if (failure?.status === 403 && failure.message) {
      throw new AppError({ text: failure.message }, { cause: e });
    }
    throw e;
  }
  // The account is gone, so only this browser's session is left to clear.
  await signOut().catch(() => {});
}
