"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRef, useState, type KeyboardEvent } from "react";

import { BackButton } from "@/components/layout/back-button";
import { Avatar } from "@/components/ui/avatar";
import { IconButton, SecondaryButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { ConfirmSheet } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { QueryView } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import {
  elapsedSeconds,
  endConsultation,
  formatTimer,
  IMAGE_LINK_MS,
  imageUrl,
  sendImage,
  sendText,
  timeWarning,
  type ChatMessage,
  type Consultation,
} from "@/lib/consultations";
import { formatDate, formatTime } from "@/lib/dates";
import { shrinkImage } from "@/lib/shrink-image";
import { supabase } from "@/lib/supabase/client";
import { useShowError } from "@/lib/use-messages";
import { useSeconds } from "@/lib/use-now";
import { useQuery } from "@/lib/use-query";

import {
  putConsultation,
  putMessage,
  useMessages,
  useTyping,
  useWalletBalance,
} from "./use-chat";

function ChatImage({ path }: { path: string }) {
  const t = useTranslations();
  const [failed, setFailed] = useState(false);
  // The link stops working after an hour, so get a new one before that.
  const link = useQuery(
    `chat-image:${path}`,
    () => imageUrl(supabase(), path),
    undefined,
    IMAGE_LINK_MS * 0.8,
  );
  return (
    <span className="mb-1 grid size-[200px] place-items-center overflow-hidden rounded-chip bg-surface-muted text-text-tertiary md:size-[260px]">
      {link.data && !failed ? (
        // A private link made for this person: not one for the image optimiser.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={link.data}
          alt={t("webChatPhoto")}
          onError={() => setFailed(true)}
          className="size-full object-cover"
        />
      ) : failed || link.error ? (
        <Icon name="broken_image_outlined" label={t("chatImageFailed")} />
      ) : (
        <Spinner />
      )}
    </span>
  );
}

function Bubble({ m, mine }: { m: ChatMessage; mine: boolean }) {
  const t = useTranslations();
  return (
    <div
      className={`my-[3px] w-fit max-w-[75%] rounded-card px-3 pt-2 pb-1.5 shadow-soft md:max-w-[60%] ${mine ? "ml-auto rounded-tr bg-accent-bubble" : "rounded-tl border border-border bg-surface"}`}
    >
      {m.attachmentPath && <ChatImage path={m.attachmentPath} />}
      {m.body && (
        <p className="t-body break-words whitespace-pre-wrap text-text-primary">{m.body}</p>
      )}
      <p
        className={`t-caption-small mt-0.5 flex items-center justify-end gap-1 ${mine ? "text-text-body" : "text-text-secondary"}`}
      >
        {formatTime(m.createdAt)}
        {/* Saved on the server, so it has been delivered. */}
        {mine && <Icon name="done_all" size={14} label={t("chatSent")} />}
      </p>
    </div>
  );
}

function MessageList({ messages, myId }: { messages: ChatMessage[]; myId: string }) {
  const lang = useLocale();
  return (
    // Turned round, so the list starts at the newest message and stays there.
    <div
      tabIndex={0}
      className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto -outline-offset-2"
    >
      <div role="log" aria-live="polite" className="mx-auto mb-auto w-full max-w-[860px] px-3 py-2">
        {messages.map((m, i) => {
          const day = formatDate(m.createdAt, lang);
          const before = messages[i - 1];
          return (
            <div key={m.id}>
              {(!before || formatDate(before.createdAt, lang) !== day) && (
                <p className="t-caption-small mx-auto my-2 w-fit rounded-chip bg-surface px-2.5 py-1 text-text-secondary">
                  {day}
                </p>
              )}
              {m.senderId === null ? (
                <p className="t-caption-small mx-auto my-1.5 w-fit max-w-[85%] rounded-control border border-warning-border bg-warning-bg p-2.5 text-center text-warning-text">
                  {m.body}
                </p>
              ) : (
                <Bubble m={m} mine={m.senderId === myId} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InputBar({
  consultationId,
  onTyping,
}: {
  consultationId: string;
  onTyping: () => void;
}) {
  const t = useTranslations();
  const showError = useShowError();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const run = async (send: () => Promise<ChatMessage>) => {
    setSending(true);
    try {
      putMessage(consultationId, await send());
      return true;
    } catch (e) {
      showError(e);
      return false;
    } finally {
      setSending(false);
    }
  };
  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    if (await run(() => sendText(supabase(), consultationId, body))) setText("");
  };
  const onKeyDown = (e: KeyboardEvent) => {
    // On a touch keyboard Enter makes a new line, as in the app.
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      !window.matchMedia("(pointer: coarse)").matches
    ) {
      e.preventDefault();
      void send();
    }
  };
  return (
    <div className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-soft">
      <div className="mx-auto flex max-w-[860px] items-end gap-2 py-2 pr-2.5 pl-1">
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          aria-label={t("chatSendPhoto")}
          className="hidden"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            void run(async () =>
              sendImage(supabase(), consultationId, await shrinkImage(picked)),
            );
          }}
        />
        <IconButton
          icon="image_outlined"
          label={t("chatSendPhoto")}
          disabled={sending}
          onClick={() => file.current?.click()}
          className="my-0.5 text-text-secondary"
        />
        <textarea
          rows={1}
          value={text}
          maxLength={4000}
          readOnly={sending}
          aria-label={t("chatTypeHint")}
          placeholder={t("chatTypeHint")}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setText(e.target.value);
            onTyping();
          }}
          className="t-body field-sizing-content max-h-[108px] min-h-12 min-w-0 flex-1 resize-none rounded-control border border-border-input bg-surface px-4 py-[13px] text-text-primary outline-none placeholder:text-text-tertiary focus:border-accent focus:ring-1 focus:ring-accent/50"
        />
        <button
          type="button"
          aria-label={t("chatSend")}
          title={t("chatSend")}
          disabled={sending}
          onClick={() => void send()}
          className="pressable grid size-12 shrink-0 place-items-center rounded-full bg-accent text-white"
        >
          {sending ? <Spinner size={18} /> : <Icon name="send_rounded" size={22} />}
        </button>
      </div>
    </div>
  );
}

/** Shown when about two minutes or less are left. */
function TimeBanner({ c }: { c: Consultation }) {
  const t = useTranslations();
  const router = useRouter();
  const balance = useWalletBalance(c.billing !== "premium" && c.billing !== "pass");
  const warning = timeWarning(c, balance);
  if (!warning) return null;
  return (
    <StatusBanner
      edgeToEdge
      message={t(warning.kind === "pass" ? "chatPassEnding" : "chatFreeEnding", {
        minutes: warning.minutes,
      })}
      actionLabel={t("premiumGet")}
      onAction={() => router.push("/get-premium")}
    />
  );
}

export function ActiveChat({
  c,
  myId,
  isAstrologer,
  other,
}: {
  c: Consultation;
  myId: string;
  isAstrologer: boolean;
  other: { name: string; photo: string | null };
}) {
  const t = useTranslations();
  const showError = useShowError();
  const now = useSeconds();
  const messages = useMessages(c.id);
  const { otherTyping, typed } = useTyping(c.id, myId);
  const [asking, setAsking] = useState(false);
  const [ending, setEnding] = useState(false);

  const end = async () => {
    setEnding(true);
    try {
      putConsultation(await endConsultation(supabase(), c.id));
    } catch (e) {
      showError(e);
      setEnding(false);
      setAsking(false);
    }
  };
  return (
    <div className="flex h-dvh flex-col bg-chat-background md:h-[calc(100dvh-69px)]">
      <div className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-[860px] items-center gap-2.5 px-3">
          <BackButton backTo="/chat" bordered className="text-text-primary" />
          <Avatar src={other.photo} size={36} />
          <div className="min-w-0 flex-1">
            <h1 className="t-card-title truncate text-text-primary">{other.name}</h1>
            {/* The timer always shows in full; the label shortens. */}
            <p className="t-caption-small flex text-success">
              <span className="truncate">{t("chatInProgress")}</span>
              <span role="timer" className="whitespace-pre tabular-nums">
                {` · ${formatTimer(elapsedSeconds(c, now))}`}
              </span>
            </p>
          </div>
          <SecondaryButton
            compact
            expand={false}
            tone="danger"
            label={t("chatEnd")}
            onClick={() => setAsking(true)}
            className="shrink-0"
          />
        </div>
      </div>
      {!isAstrologer && <TimeBanner c={c} />}
      <QueryView
        query={messages}
        loading={
          <div className="grid flex-1 place-items-center text-accent">
            <Spinner size={28} />
          </div>
        }
      >
        {(list) => <MessageList messages={list} myId={myId} />}
      </QueryView>
      <p
        role="status"
        className="t-caption-small mx-auto w-full max-w-[860px] px-4 text-text-secondary"
      >
        {otherTyping && <span className="block pb-1">{t("chatTyping", { name: other.name })}</span>}
      </p>
      <InputBar consultationId={c.id} onTyping={typed} />
      <ConfirmSheet
        open={asking}
        danger
        title={t("chatEndTitle")}
        body={t("chatEndBody")}
        cancelLabel={t("chatKeep")}
        confirmLabel={t("chatEnd")}
        busy={ending}
        onConfirm={() => void end()}
        onClose={() => setAsking(false)}
      />
    </div>
  );
}
