"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { SecondaryButton, TextButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import {
  mediaProblem,
  PHOTO_TYPES,
  prepareMedia,
  VIDEO_TYPES,
  type PickedMedia,
} from "@/lib/media";
import { showToast } from "@/lib/toast";

/** Opens the file chooser. Put [input] on the page and call [choose]. */
export function useFilePicker(
  video: boolean,
  onPicked: (media: PickedMedia) => void,
): { choose: () => void; input: ReactNode } {
  const t = useTranslations();
  const ref = useRef<HTMLInputElement>(null);
  return {
    choose: () => ref.current?.click(),
    input: (
      <input
        ref={ref}
        type="file"
        hidden
        data-testid={video ? "pick-video" : "pick-photo"}
        accept={video ? VIDEO_TYPES : PHOTO_TYPES}
        onChange={(e) => {
          const file = e.target.files?.[0];
          // So the same file can be chosen again.
          e.target.value = "";
          if (!file) return;
          const problem = mediaProblem(file, video);
          if (problem) showToast(t(problem));
          else void prepareMedia(file, video).then(onPicked);
        }}
      />
    ),
  };
}

/** A link that shows a chosen file before it's uploaded. */
export function useObjectUrl(file: Blob | null): string | null {
  const [shown, setShown] = useState<{ file: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    // Made here, and not while rendering, so it's always taken back.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown({ file, url });
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return shown && shown.file === file ? shown.url : null;
}

/** One photo or video, with its preview and a way to take it off again. */
export function MediaInput({
  value,
  onChange,
  disabled,
}: {
  value: PickedMedia | null;
  onChange: (media: PickedMedia | null) => void;
  disabled: boolean;
}) {
  const t = useTranslations();
  const photo = useFilePicker(false, onChange);
  const video = useFilePicker(true, onChange);
  const url = useObjectUrl(value && !value.isVideo ? value.file : null);
  return (
    <>
      {photo.input}
      {video.input}
      {value ? (
        <div className="flex items-center gap-3 rounded-card border border-border bg-surface p-4">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a file on this device
            <img src={url} alt="" className="size-14 rounded-lg object-cover" />
          ) : (
            <Icon
              name={value.isVideo ? "videocam" : "image"}
              className="text-accent"
            />
          )}
          <span className="t-body-strong flex-1 text-text-primary">
            {t(value.isVideo ? "communityAddVideo" : "communityAddPhoto")}
          </span>
          <TextButton
            label={t("communityRemoveMedia")}
            disabled={disabled}
            onClick={() => onChange(null)}
          />
        </div>
      ) : (
        <div className="flex gap-2.5">
          <SecondaryButton
            icon="photo_outlined"
            label={t("communityAddPhoto")}
            disabled={disabled}
            onClick={photo.choose}
          />
          <SecondaryButton
            icon="videocam_outlined"
            label={t("communityAddVideo")}
            disabled={disabled}
            onClick={video.choose}
          />
        </div>
      )}
    </>
  );
}
