"use client";

import { useTranslations } from "next-intl";

import { useRouter } from "@/i18n/navigation";
import { signOut } from "@/lib/auth";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useErrorText } from "@/lib/use-messages";

/** Logs out in this browser, and says so if something goes wrong. */
export function useLogOut(): () => Promise<void> {
  const t = useTranslations();
  const router = useRouter();
  const errorText = useErrorText();
  return async () => {
    try {
      await signOut();
    } catch (e) {
      // The session here is often cleared even when the server can't be told.
      const { data } = await supabase().auth.getSession();
      if (data.session) {
        return showToast(t("logoutFailed", { reason: errorText(e) }));
      }
      showToast(t("logoutOffline"));
    }
    router.replace("/login");
  };
}
