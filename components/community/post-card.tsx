"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useState } from "react";

import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import type { CommunityPost } from "@/lib/community";
import { formatDayTime } from "@/lib/dates";
import { env } from "@/lib/env";

/** A video that loads only when tapped, so the feed stays light on data. */
function PostVideo({ url }: { url: string }) {
  const t = useTranslations();
  const [state, setState] = useState<"idle" | "playing" | "failed">("idle");
  if (state === "failed") {
    return (
      <p className="t-caption grid h-[180px] place-items-center bg-ink px-4 text-white">
        {t("communityVideoError")}
      </p>
    );
  }
  if (state === "playing") {
    return (
      <video
        src={url}
        controls
        autoPlay
        playsInline
        onError={() => setState("failed")}
        className="max-h-[70dvh] w-full bg-ink"
      />
    );
  }
  return (
    <button
      type="button"
      aria-label={t("communityPlay")}
      onClick={() => setState("playing")}
      className="grid h-[200px] w-full place-items-center bg-night-card text-gold -outline-offset-4"
    >
      <Icon name="play_circle_fill" size={64} />
    </button>
  );
}

function PostPhoto({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="h-[120px] bg-surface-muted" />;
  return (
    // The real size isn't stored, so the picture sets its own height.
    <Image
      src={url}
      alt=""
      width={680}
      height={510}
      sizes="(min-width: 768px) 640px, 100vw"
      unoptimized={!url.startsWith(`${env.supabaseUrl}/storage/`)}
      onError={() => setFailed(true)}
      className="h-auto max-h-[80dvh] w-full bg-surface-muted object-cover"
    />
  );
}

export function PostCard({
  post: p,
  onLike,
  onDelete,
}: {
  post: CommunityPost;
  onLike: () => void;
  /** Only for the pandit who wrote it. */
  onDelete?: () => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  return (
    <article className="overflow-hidden rounded-card border border-border bg-surface shadow-soft">
      <header className="flex items-center gap-2.5 px-3.5 pt-3 pb-2">
        <Avatar src={p.authorPhotoUrl} size={40} />
        <div className="min-w-0 flex-1">
          <h2 className="t-body-strong truncate text-text-primary">
            <Link href={`/pandit/${p.authorId}`} className="hover:underline">
              {p.authorName}
            </Link>
          </h2>
          <time
            dateTime={p.createdAt}
            className="t-caption-small block text-text-secondary"
          >
            {formatDayTime(p.createdAt, lang)}
          </time>
        </div>
        {onDelete && (
          <IconButton icon="delete_outline" label={t("packageDelete")} onClick={onDelete} />
        )}
      </header>
      {p.body && (
        <p className="t-body px-3.5 pb-2.5 break-words whitespace-pre-line">
          {p.body}
        </p>
      )}
      {p.kind === "photo" && p.mediaUrl && <PostPhoto url={p.mediaUrl} />}
      {p.kind === "video" && p.mediaUrl && <PostVideo url={p.mediaUrl} />}
      <div className="flex items-center px-1">
        <button
          type="button"
          onClick={onLike}
          aria-pressed={p.likedByMe}
          aria-label={t("communityLike")}
          className={`pressable grid size-11 place-items-center rounded-full ${p.likedByMe ? "text-icon-rose" : "text-text-secondary hover:bg-accent/10"}`}
        >
          <Icon name={p.likedByMe ? "favorite" : "favorite_border"} />
        </button>
        <span className="t-caption text-text-secondary">{p.likeCount}</span>
      </div>
    </article>
  );
}
