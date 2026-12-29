"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useGoBack } from "@/components/layout/back-button";
import { MediaInput } from "@/components/pandit-area/media-input";
import { useMyListing, useIsPandit } from "@/components/pandit-area/use-pandit";
import { useUserId } from "@/components/session/session-provider";
import { PrimaryButton } from "@/components/ui/buttons";
import { AppTextArea } from "@/components/ui/fields";
import { EmptyView, LoadingView, QueryView } from "@/components/ui/states";
import { createPost } from "@/lib/community";
import { uploadPublic, type PickedMedia } from "@/lib/media";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useShowError } from "@/lib/use-messages";
import { refresh } from "@/lib/use-query";

function Form() {
  const t = useTranslations();
  const goBack = useGoBack("/community");
  const showError = useShowError();
  const userId = useUserId();
  const [body, setBody] = useState("");
  const [media, setMedia] = useState<PickedMedia | null>(null);
  const [posting, setPosting] = useState(false);

  const post = async () => {
    if (!body.trim() && !media) return showToast(t("communityNeedContent"));
    setPosting(true);
    try {
      const url = media && (await uploadPublic("community-media", userId!, media.file));
      await createPost(supabase(), {
        kind: !media ? "text" : media.isVideo ? "video" : "photo",
        body,
        mediaUrl: url,
      });
      refresh("feed:");
      refresh("public:feed");
      showToast(t("communityPosted"));
      goBack();
    } catch (e) {
      showError(e);
      setPosting(false);
    }
  };
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void post();
      }}
    >
      <AppTextArea
        aria-label={t("communityWrite")}
        placeholder={t("communityWrite")}
        maxLength={4000}
        rows={6}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <MediaInput value={media} onChange={setMedia} disabled={posting} />
      <p className="t-caption-small text-text-secondary">{t("mediaTooBig")}</p>
      <PrimaryButton
        type="submit"
        label={t("communityPost")}
        isLoading={posting}
      />
      {posting && media && (
        <p role="status" className="t-caption text-center text-text-secondary">
          {t("communityUploading")}
        </p>
      )}
    </form>
  );
}

/** Only for listed pandits who may post; the database checks it too. */
export function NewPost() {
  const t = useTranslations();
  const isPandit = useIsPandit();
  const listing = useMyListing();
  const no = <EmptyView title={t("dashNoProfile")} message={t("dashNoProfileBody")} />;
  if (isPandit === undefined) return <LoadingView />;
  if (!isPandit) return no;
  return (
    <QueryView query={listing}>
      {(me) =>
        me?.canPost ? (
          <Form />
        ) : me ? (
          <EmptyView title={t("communityNewPost")} message={t("dashUnverified")} />
        ) : (
          no
        )
      }
    </QueryView>
  );
}
