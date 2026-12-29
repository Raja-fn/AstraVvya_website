"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useMyListing } from "@/components/pandit-area/use-pandit";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { AppTextField } from "@/components/ui/fields";
import { Sheet } from "@/components/ui/sheet";
import { useRouter } from "@/i18n/navigation";
import { mapError } from "@/lib/errors";
import { startLive } from "@/lib/host-live";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh } from "@/lib/use-query";

/** Asks for a title, starts the live and opens it. */
export function useGoLive() {
  const t = useTranslations();
  const router = useRouter();
  const showError = useShowError();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const ready = title.trim().length >= 3;
  const start = async () => {
    setBusy(true);
    try {
      const id = await startLive(supabase(), title.trim());
      refresh("public:lives");
      router.push(`/live/${id}`);
    } catch (e) {
      setOpen(false);
      setBusy(false);
      // The database allows one live per pandit.
      if (mapError(e).code === "23505") showToast(t("liveAlreadyLive"));
      else showError(e);
    }
  };
  return {
    ask: () => setOpen(true),
    ui: (
      <Sheet open={open} locked={busy} onClose={() => setOpen(false)} title={t("liveGoLive")}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && !busy) void start();
          }}
        >
          <AppTextField
            autoFocus
            label={t("liveTitleLabel")}
            placeholder={t("liveTitleHint")}
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="mt-5 flex gap-3">
            <SecondaryButton
              label={t("commonCancel")}
              disabled={busy}
              onClick={() => setOpen(false)}
            />
            <PrimaryButton
              type="submit"
              icon="sensors"
              label={t("liveStart")}
              disabled={!ready}
              isLoading={busy}
            />
          </div>
        </form>
      </Sheet>
    ),
  };
}

/** On the Live page, for verified pandits. */
export function GoLiveButton() {
  const t = useTranslations();
  const me = useMyListing().data;
  const { ask, ui } = useGoLive();
  if (!me?.isVerified) return null;
  return (
    <>
      <PrimaryButton
        expand={false}
        icon="sensors"
        label={t("liveGoLive")}
        onClick={ask}
        className="fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 md:static md:mb-4"
      />
      {ui}
    </>
  );
}
