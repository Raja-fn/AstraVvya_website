"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { FollowButton } from "@/components/pandits/follow";
import { useActiveProfile } from "@/components/session/profiles";
import { useUserId } from "@/components/session/session-provider";
import { IconButton, SecondaryButton } from "@/components/ui/buttons";
import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { isUuid } from "@/lib/consultations";
import { mapError, type FunctionFailure } from "@/lib/errors";
import { watchLive, type LiveView } from "@/lib/live-video";
import { fetchLive, fetchLiveJoin, type LiveJoin, type LiveSession } from "@/lib/lives";
import { supabase } from "@/lib/supabase/client";
import { useErrorText } from "@/lib/use-messages";
import { useRowChanges } from "@/lib/use-row-changes";
import { refresh } from "@/lib/use-query";

import { LiveBadge } from "./live-cards";
import { useLiveRoom } from "./use-live-room";

type Stage =
  | { is: "joining" }
  | { is: "onAir"; live: LiveSession; join: LiveJoin }
  | { is: "ended"; live: LiveSession | null }
  | { is: "own" }
  | { is: "failed"; error: unknown; notSetUp: boolean };

const SCREEN =
  "fixed inset-0 z-50 bg-ink text-white md:relative md:inset-auto md:z-auto md:h-[calc(100dvh-69px)]";

function DarkMessage({
  icon,
  text,
  onClose,
  children,
}: {
  icon: IconName;
  text: string;
  onClose: () => void;
  children?: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className={`${SCREEN} flex flex-col`}>
      <IconButton
        icon="close"
        label={t("commonClose")}
        onClick={onClose}
        className="m-2 self-end hover:bg-white/10"
      />
      <div role="status" className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <Icon name={icon} size={56} className="text-gold" />
        <h1 className="t-card-title mt-3 max-w-md">{text}</h1>
        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  );
}

function OnAir({
  live,
  join,
  userId,
  onEnded,
  onFailed,
  onClose,
}: {
  live: LiveSession;
  join: LiveJoin;
  userId: string;
  onEnded: () => void;
  onFailed: (error: unknown) => void;
  onClose: () => void;
}) {
  const t = useTranslations();
  const name = useActiveProfile()?.name ?? "";
  const room = useLiveRoom(live.id, userId, name);
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<LiveView | null>(null);
  const [onAir, setOnAir] = useState(false);
  const [silent, setSilent] = useState(false);
  const [text, setText] = useState("");
  const failed = useRef(onFailed);

  useRowChanges(
    "live_sessions",
    `id=eq.${live.id}`,
    (row) => {
      if (row.status === "ended") onEnded();
    },
    () => {
      void fetchLive(supabase(), live.id).then(
        (now) => {
          if (now && !now.live) onEnded();
        },
        () => {},
      );
    },
  );

  useEffect(() => {
    let open = true;
    watchLive(join, box.current!, {
      onAir: (on) => open && setOnAir(on),
      soundBlocked: () => open && setSilent(true),
      renew: async () => (await fetchLiveJoin(supabase(), live.id)).token,
    }).then(
      (v) => {
        if (open) view.current = v;
        else void v.leave();
      },
      (e) => open && failed.current(e),
    );
    return () => {
      open = false;
      void view.current?.leave().catch(() => {});
      view.current = null;
    };
  }, [join, live.id]);

  return (
    <div className={`${SCREEN} overflow-hidden`}>
      <div ref={box} className="absolute inset-0" />
      {!onAir && (
        <p role="status" className="t-body absolute inset-0 grid place-items-center">
          {t("liveWaiting")}
        </p>
      )}
      {/* Shade top and bottom so the text reads over any picture. */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(#0009,transparent_20%,transparent_60%,#000000b3)]" />
      <div className="absolute inset-0 mx-auto flex max-w-[860px] flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center gap-2 pt-2 pr-1 pl-3">
          <LiveBadge />
          <span className="t-caption-small flex items-center gap-1">
            <Icon name="visibility_outlined" size={16} />
            <span data-testid="viewers">{room.viewers}</span>
          </span>
          <h1 className="t-body-strong min-w-0 flex-1 truncate">{live.title}</h1>
          <FollowButton onDark pandit={{ id: live.astrologerId, name: live.panditName }} />
          <IconButton
            icon="close"
            label={t("commonClose")}
            onClick={onClose}
            className="hover:bg-white/10"
          />
        </div>
        <span className="flex-1" />
        {silent && (
          <button
            type="button"
            onClick={() => {
              view.current?.unmute();
              setSilent(false);
            }}
            className="t-button-small mx-auto mb-3 inline-flex min-h-11 items-center gap-2 rounded-pill bg-white px-4 text-ink"
          >
            <Icon name="volume_off_rounded" size={20} />
            {t("liveMicOn")}
          </button>
        )}
        {/* Newest at the bottom, and it stays there. */}
        <div
          tabIndex={0}
          className="flex h-[200px] flex-col-reverse overflow-y-auto px-3 -outline-offset-2"
        >
          <div role="log" aria-live="polite" className="mt-auto space-y-1.5">
            {room.comments.map((c) => (
              <p key={c.id} className="t-caption break-words">
                <span className="t-caption-small mr-2 font-bold text-gold">{c.name}</span>
                {c.text}
              </p>
            ))}
          </div>
        </div>
        <form
          className="flex items-center gap-1 pt-2 pr-3 pb-3 pl-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (room.comment(text)) setText("");
          }}
        >
          <div className="flex h-12 min-w-0 flex-1 items-center rounded-[24px] bg-white/15 pr-1 pl-4 focus-within:ring-2 focus-within:ring-gold">
            <input
              value={text}
              maxLength={200}
              enterKeyHint="send"
              aria-label={t("liveCommentHint")}
              placeholder={t("liveCommentHint")}
              onChange={(e) => setText(e.target.value)}
              className="t-body h-full min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-white/70"
            />
            <IconButton
              type="submit"
              icon="send_rounded"
              label={t("liveSend")}
              className="hover:bg-white/10"
            />
          </div>
          <IconButton
            icon="favorite"
            label={t("communityLike")}
            onClick={room.heart}
            className="text-[#ff5c93] hover:bg-white/10"
          />
          <span className="t-caption-small" data-testid="hearts">
            {room.hearts}
          </span>
        </form>
      </div>
    </div>
  );
}

/** Watching one live: the pandit's stream with comments and hearts over it. */
export function LiveRoom({ id }: { id: string }) {
  const t = useTranslations();
  const router = useRouter();
  const errorText = useErrorText();
  const userId = useUserId();
  const [stage, setStage] = useState<Stage>({ is: "joining" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    let open = true;
    const start = async (): Promise<Stage> => {
      const live = isUuid(id) ? await fetchLive(supabase(), id) : null;
      if (!live?.live) return { is: "ended", live };
      // The pandit's own broadcast runs in the app until phase 6.
      if (live.astrologerId === userId) return { is: "own" };
      try {
        return { is: "onAir", live, join: await fetchLiveJoin(supabase(), id) };
      } catch (error) {
        const { status } = (mapError(error).cause ?? {}) as Partial<FunctionFailure>;
        // 410: it ended meanwhile. 503: the server has no Agora keys yet.
        return status === 410
          ? { is: "ended", live }
          : { is: "failed", error, notSetUp: status === 503 };
      }
    };
    void start()
      .catch((error): Stage => ({ is: "failed", error, notSetUp: false }))
      .then((next) => {
        if (open) setStage(next);
      });
    return () => {
      open = false;
    };
  }, [id, userId, attempt]);

  const close = () => router.push("/live");
  switch (stage.is) {
    case "joining":
      return (
        <div role="status" className={`${SCREEN} grid place-items-center text-gold`}>
          <Spinner size={36} />
          <span className="sr-only">{t("commonLoading")}</span>
        </div>
      );
    case "onAir":
      return (
        <OnAir
          live={stage.live}
          join={stage.join}
          userId={userId!}
          onEnded={() => {
            setStage({ is: "ended", live: stage.live });
            refresh("public:lives");
          }}
          onFailed={(error) => setStage({ is: "failed", error, notSetUp: false })}
          onClose={close}
        />
      );
    case "ended":
      return (
        <DarkMessage icon="sensors_off_outlined" text={t("liveEnded")} onClose={close}>
          {stage.live && (
            <FollowButton
              onDark
              pandit={{ id: stage.live.astrologerId, name: stage.live.panditName }}
            />
          )}
        </DarkMessage>
      );
    case "own":
      return <DarkMessage icon="sensors" text={t("homeComingSoon")} onClose={close} />;
    case "failed":
      return stage.notSetUp ? (
        <DarkMessage icon="videocam_off_outlined" text={t("liveNotSetUp")} onClose={close}>
          <SecondaryButton expand={false} label={t("commonClose")} onClick={close} />
        </DarkMessage>
      ) : (
        <DarkMessage icon="error_outline" text={errorText(stage.error)} onClose={close}>
          <SecondaryButton
            expand={false}
            label={t("commonRetry")}
            onClick={() => {
              setStage({ is: "joining" });
              setAttempt((n) => n + 1);
            }}
          />
        </DarkMessage>
      );
  }
}
