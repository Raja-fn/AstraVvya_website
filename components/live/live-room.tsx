"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { FollowButton } from "@/components/pandits/follow";
import { ConfirmSheet } from "@/components/ui/sheet";
import { useActiveProfile } from "@/components/session/profiles";
import { useUserId } from "@/components/session/session-provider";
import { IconButton, SecondaryButton } from "@/components/ui/buttons";
import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "@/i18n/navigation";
import { isUuid } from "@/lib/consultations";
import { mapError, type FunctionFailure } from "@/lib/errors";
import {
  broadcast,
  endLive,
  endLiveNow,
  LivePermissionDenied,
  type Broadcast,
} from "@/lib/host-live";
import { watchLive, type LiveView } from "@/lib/live-video";
import { fetchLive, fetchLiveJoin, type LiveJoin, type LiveSession } from "@/lib/lives";
import { supabase } from "@/lib/supabase/client";
import { useErrorText, useShowError } from "@/lib/use-messages";
import { useRowChanges } from "@/lib/use-row-changes";
import { refresh } from "@/lib/use-query";

import { LiveBadge } from "./live-cards";
import { useLiveRoom } from "./use-live-room";

type Stage =
  | { is: "joining" }
  | { is: "onAir"; live: LiveSession; join: LiveJoin }
  | { is: "ended"; live: LiveSession | null }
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

/** Lives whose page just closed, by id. */
const ending = new Map<string, ReturnType<typeof setTimeout>>();

/** A pandit leaving the page ends the live, so it doesn't sit there empty. */
function useEndOnLeave(id: string | null) {
  useEffect(() => {
    if (!id) return;
    // React opens a page twice while developing; that isn't leaving.
    clearTimeout(ending.get(id));
    let token = "";
    const { data } = supabase().auth.onAuthStateChange((_event, session) => {
      token = session?.access_token ?? "";
    });
    const closing = () => endLiveNow(id, token);
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("pagehide", closing);
    window.addEventListener("beforeunload", warn);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener("pagehide", closing);
      window.removeEventListener("beforeunload", warn);
      ending.set(
        id,
        setTimeout(() => {
          ending.delete(id);
          void endLive(supabase(), id).then(() => refresh("public:lives"), () => {});
        }),
      );
    };
  }, [id]);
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
  const showError = useShowError();
  const { host } = join;
  const profileName = useActiveProfile()?.name ?? "";
  const name = host ? live.panditName : profileName;
  const room = useLiveRoom(live.id, userId, name);
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<LiveView | null>(null);
  const [onAir, setOnAir] = useState(false);
  const [silent, setSilent] = useState(false);
  const [text, setText] = useState("");
  const failed = useRef(onFailed);
  const cast = useRef<Broadcast | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [asking, setAsking] = useState(false);
  const [ends, setEnds] = useState(false);
  useEndOnLeave(host ? live.id : null);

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
    const renew = async () => (await fetchLiveJoin(supabase(), live.id)).token;
    if (host) {
      broadcast(join, box.current!, renew).then(
        (b) => {
          if (!open) return void b.stop().catch(() => {});
          cast.current = b;
          setOnAir(true);
        },
        (e) => open && failed.current(e),
      );
      return () => {
        open = false;
        void cast.current?.stop().catch(() => {});
        cast.current = null;
      };
    }
    watchLive(join, box.current!, {
      onAir: (on) => open && setOnAir(on),
      soundBlocked: () => open && setSilent(true),
      renew,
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
  }, [join, live.id, host]);

  const toggleMic = () => {
    const on = !micOn;
    setMicOn(on);
    cast.current?.setMic(on).catch((e) => {
      setMicOn(!on);
      showError(e);
    });
  };
  const end = async () => {
    setEnds(true);
    try {
      await endLive(supabase(), live.id);
      onEnded();
    } catch (e) {
      showError(e);
      setEnds(false);
      setAsking(false);
    }
  };

  return (
    <div className={`${SCREEN} overflow-hidden`}>
      <div ref={box} className="absolute inset-0" />
      {!onAir && (
        <p role="status" className="t-body absolute inset-0 grid place-items-center">
          {host ? (
            <>
              <Spinner size={36} />
              <span className="sr-only">{t("commonLoading")}</span>
            </>
          ) : (
            t("liveWaiting")
          )}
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
          {!host && (
            <FollowButton onDark pandit={{ id: live.astrologerId, name: live.panditName }} />
          )}
          <IconButton
            icon="close"
            label={t("commonClose")}
            onClick={host ? () => setAsking(true) : onClose}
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
          {host ? (
            <>
              <IconButton
                icon={micOn ? "mic" : "mic_off"}
                label={t(micOn ? "liveMicOff" : "liveMicOn")}
                disabled={!onAir}
                onClick={toggleMic}
                className="hover:bg-white/10"
              />
              <IconButton
                icon="cameraswitch_outlined"
                label={t("liveFlip")}
                disabled={!onAir}
                onClick={() => void cast.current?.flip().catch(showError)}
                className="hover:bg-white/10"
              />
            </>
          ) : (
            <IconButton
              icon="favorite"
              label={t("communityLike")}
              onClick={room.heart}
              className="text-[#ff5c93] hover:bg-white/10"
            />
          )}
          <span className="t-caption-small" data-testid="hearts">
            {room.hearts}
          </span>
        </form>
      </div>
      {host && (
        <ConfirmSheet
          danger
          open={asking}
          busy={ends}
          title={t("liveEndConfirm")}
          confirmLabel={t("liveEnd")}
          onConfirm={() => void end()}
          onClose={() => setAsking(false)}
        />
      )}
    </div>
  );
}

/** One live: the pandit's video with comments and hearts over it. */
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
      try {
        return { is: "onAir", live, join: await fetchLiveJoin(supabase(), id) };
      } catch (error) {
        // A pandit whose own live can't start ends it, so viewers don't
        // find a live that never comes on.
        if (live.astrologerId === userId) {
          void endLive(supabase(), id).then(() => refresh("public:lives"), () => {});
        }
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
          {stage.live && stage.live.astrologerId !== userId && (
            <FollowButton
              onDark
              pandit={{ id: stage.live.astrologerId, name: stage.live.panditName }}
            />
          )}
        </DarkMessage>
      );
    case "failed":
      return stage.notSetUp ? (
        <DarkMessage icon="videocam_off_outlined" text={t("liveNotSetUp")} onClose={close}>
          <SecondaryButton expand={false} label={t("commonClose")} onClick={close} />
        </DarkMessage>
      ) : (
        <DarkMessage icon="error_outline" text={stage.error instanceof LivePermissionDenied ? t("livePermission") : errorText(stage.error)} onClose={close}>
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
