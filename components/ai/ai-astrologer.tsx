"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useKundli } from "@/components/kundli/use-kundli";
import { TopBar } from "@/components/layout/top-bar";
import { useBirthProfiles } from "@/components/session/profiles";
import { useUserId } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/buttons";
import { AppCard } from "@/components/ui/card";
import { Icon } from "@/components/ui/icon";
import { StatusBanner } from "@/components/ui/misc";
import { Spinner } from "@/components/ui/spinner";
import { EmptyView, ErrorView, LoadingView, QueryView } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import {
  answerText,
  askAi,
  fetchConversation,
  fetchPersonas,
  fetchQuota,
  inHindi,
  NEW_CONVERSATION,
  rateAnswer,
  type AiChatKey,
  type AiConversation,
  type AiMessage,
  type AiPersona,
} from "@/lib/ai";
import type { BirthProfile } from "@/lib/birth-profiles";
import { mapError, type AppError } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { supabase } from "@/lib/supabase/client";
import { showToast } from "@/lib/toast";
import { useErrorText } from "@/lib/use-messages";
import { refresh, setQuery, useQuery } from "@/lib/use-query";
import { createValue } from "@/lib/value";

import { PersonaAvatar, PersonaPicker } from "./personas";

/** The chosen AI astrologer. Null: the first one. */
const chosenPersona = createValue<string | null>(null);
/** The chat waiting for an answer; the choice stays put until it comes. */
const waitingChat = createValue<string | null>(null);

const chatKeyOf = (k: AiChatKey) => `ai-chat:${k.profileId}:${k.personaId}`;

const useQuota = () => {
  const userId = useUserId();
  return useQuery(userId && `ai-quota:${userId}`, () => fetchQuota(supabase())).data;
};

function QuotaBadge() {
  const t = useTranslations();
  const quota = useQuota();
  if (!quota) return null;
  return (
    <span className="t-caption-small min-w-0 truncate rounded-chip bg-accent-soft px-2.5 py-1 font-semibold text-accent">
      {quota.dailyLeft === 0
        ? t("aiLimit")
        : quota.freeLeft > 0
          ? t("aiFreeLeft", { count: quota.freeLeft })
          : t("aiPerQuestion", { price: formatMoney(quota.pricePaise) })}
    </span>
  );
}

function Intro({
  name,
  persona,
  onPick,
}: {
  name: string;
  persona: AiPersona | null;
  onPick: (question: string) => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const intro = persona && inHindi(persona.introHi, persona.intro, lang);
  return (
    <AppCard padded={false}>
      <div className="relative grid h-32 place-items-center md:h-40">
        <Image
          src="/images/horoscope_hero.webp"
          alt=""
          fill
          sizes="(min-width: 860px) 820px, 100vw"
          className="object-cover object-right"
        />
        <span className="relative flex rounded-full border-4 border-surface shadow-card">
          {persona ? (
            <PersonaAvatar persona={persona} size={76} />
          ) : (
            <span className="grid size-[76px] place-items-center rounded-full bg-tile-lilac p-3">
              <Image src="/images/ic_ai.png" alt="" width={52} height={52} />
            </span>
          )}
        </span>
      </div>
      <div className="px-4 pt-3.5 pb-[18px] text-center">
        <h2 className="t-section text-text-primary">
          {persona
            ? t("aiAskPersona", { name: inHindi(persona.nameHi, persona.name, lang) })
            : t("aiAskHeading")}
        </h2>
        {persona && (
          <p className="t-caption mt-1 text-accent">
            {inHindi(persona.specialtyHi, persona.specialty, lang)}
          </p>
        )}
        {intro && <p className="t-caption mt-1.5 text-text-secondary">{intro}</p>}
        <p className="t-body mt-2">{t("aiAskBody", { name })}</p>
        <ul className="mt-4 flex flex-wrap justify-center gap-2">
          {(["aiSuggestCareer", "aiSuggestMarriage", "aiSuggestDasha", "aiSuggestRemedies"] as const).map(
            (q) => (
              <li key={q}>
                <button
                  type="button"
                  onClick={() => onPick(t(q))}
                  className="t-chip inline-flex min-h-11 items-center gap-1.5 rounded-pill border border-border bg-accent-tint px-3.5 py-1.5 text-text-body hover:border-accent-light"
                >
                  <Icon name="auto_awesome_outlined" size={16} className="text-accent" />
                  {t(q)}
                </button>
              </li>
            ),
          )}
        </ul>
      </div>
    </AppCard>
  );
}

function Question({ text }: { text: string }) {
  return (
    <p className="t-body ml-auto w-fit max-w-[80%] rounded-card rounded-tr bg-accent-bubble px-3.5 py-2.5 break-words whitespace-pre-wrap text-text-primary shadow-soft">
      {text}
    </p>
  );
}

function Answer({
  answer,
  persona,
  onRate,
}: {
  answer: AiMessage;
  persona: AiPersona | null;
  onRate: (helpful: boolean) => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const rate = (helpful: boolean) => {
    const on = answer.helpful === helpful;
    return (
      <button
        type="button"
        aria-pressed={on}
        aria-label={t(helpful ? "aiHelpful" : "aiNotHelpful")}
        title={t(helpful ? "aiHelpful" : "aiNotHelpful")}
        onClick={() => onRate(helpful)}
        className={`grid size-11 shrink-0 place-items-center rounded-full hover:bg-accent/10 ${on ? "text-accent" : "text-text-tertiary"}`}
      >
        <Icon
          name={
            helpful
              ? on ? "thumb_up" : "thumb_up_outlined"
              : on ? "thumb_down" : "thumb_down_outlined"
          }
          size={18}
        />
      </button>
    );
  };
  return (
    <article className="rounded-card border border-border bg-surface pt-3.5 pr-2 pb-1 pl-4 shadow-soft">
      <p className="t-caption-small flex items-center gap-1.5 pr-2 font-semibold text-accent">
        <Icon name="auto_awesome" size={16} />
        <span className="truncate">
          {persona
            ? t("aiAnsweredBy", { name: inHindi(persona.nameHi, persona.name, lang) })
            : t("serviceAi")}
        </span>
      </p>
      <p className="t-body-strong mt-2 pr-2 text-text-primary">{answer.text}</p>
      {answer.points.length > 0 && (
        <ul className="mt-1.5 list-disc space-y-1.5 pr-2 pl-5">
          {answer.points.map((p, i) => (
            <li key={i} className="t-body">
              {p}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex items-center border-t border-divider pt-1">
        <p className="t-caption-small flex-1 text-text-secondary">{answer.basedOn}</p>
        {rate(true)}
        {rate(false)}
        <IconButton
          icon="copy_outlined"
          size={18}
          label={t("aiCopy")}
          className="text-text-tertiary"
          onClick={() => {
            void navigator.clipboard
              .writeText(answerText(answer))
              .then(() => showToast(t("aiCopied")));
          }}
        />
      </div>
    </article>
  );
}

function Upsell() {
  const t = useTranslations();
  return (
    <AppCard href="/chat" className="bg-accent-soft!">
      <span className="flex items-center gap-3">
        <Avatar size={44} />
        <span className="flex-1">
          <span className="t-card-title block text-text-primary">{t("aiDeeper")}</span>
          <span className="t-caption block text-text-secondary">{t("aiDeeperBody")}</span>
        </span>
        <span className="grid size-[34px] place-items-center rounded-full bg-accent-gradient text-white">
          <Icon name="arrow_forward_rounded" size={18} />
        </span>
      </span>
    </AppCard>
  );
}

function AiChat({
  profile,
  chat: key,
  persona,
  isSample,
}: {
  profile: BirthProfile;
  chat: AiChatKey;
  persona: AiPersona | null;
  isSample: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const errorText = useErrorText();
  const quota = useQuota();
  const cacheKey = chatKeyOf(key);
  const chat = useQuery(cacheKey, () => fetchConversation(supabase(), key));
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const list = useRef<HTMLDivElement>(null);

  // Follow new messages; an empty conversation stays at the top.
  const count = (chat.data?.messages.length ?? 0) + (pending ? 1 : 0);
  useEffect(() => {
    if (count) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [count]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (pending || !chat.data) return;
    if (q.length < 3) return showToast(t("aiTypeFirst"));
    setText("");
    setError(null);
    setPending(q);
    waitingChat.set(cacheKey);
    try {
      const r = await askAi(supabase(), key, chat.data.id, q);
      setQuery<AiConversation>(cacheKey, (old = NEW_CONVERSATION) => ({
        id: r.id,
        isSample: r.isSample,
        messages: [...old.messages, ...r.added],
      }));
    } catch (e) {
      setError(mapError(e));
      // Give the question back so it can be sent again.
      setText((typed) => typed || q);
    } finally {
      setPending(null);
      waitingChat.set(null);
      // Free questions left, or the daily limit, may have changed.
      refresh("ai-quota:");
    }
  };

  /** Shown at once; undone if it can't be saved. */
  const rate = async (answer: AiMessage, helpful: boolean) => {
    const show = (value: boolean | null) =>
      setQuery<AiConversation>(cacheKey, (c) =>
        c && {
          ...c,
          messages: c.messages.map((m) => (m.id === answer.id ? { ...m, helpful: value } : m)),
        },
      );
    show(helpful);
    try {
      await rateAnswer(supabase(), answer.id, helpful);
    } catch {
      show(answer.helpful);
    }
  };

  const limitReached = quota?.dailyLeft === 0;
  const needsPremium =
    error?.code === "premium_required" || error?.code === "insufficient_balance";
  const enabled = !pending && !limitReached;
  return (
    <>
      <div ref={list} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto -outline-offset-2">
        <QueryView query={chat}>
          {(c) => (
            <div className="mx-auto max-w-[860px] space-y-3.5 p-5">
              <p className="t-caption text-center text-text-secondary">
                {t("aiAnswersFor", { name: profile.name })}
              </p>
              {(isSample || c.isSample) && <StatusBanner message={t("aiSample")} />}
              {!c.messages.length && !pending && (
                <Intro
                  name={profile.name}
                  persona={persona}
                  onPick={(q) => void ask(q)}
                />
              )}
              <div role="log" aria-live="polite" className="space-y-3.5">
                {c.messages.map((m) =>
                  m.fromUser ? (
                    <Question key={m.id} text={m.text} />
                  ) : (
                    <Answer
                      key={m.id}
                      answer={m}
                      persona={persona}
                      onRate={(helpful) => void rate(m, helpful)}
                    />
                  ),
                )}
              </div>
              {pending && (
                <>
                  <Question text={pending} />
                  <div role="status">
                    <AppCard className="flex items-center gap-3">
                      <Spinner size={18} className="text-accent" />
                      <span className="t-body">{t("aiReadingDots")}</span>
                    </AppCard>
                  </div>
                </>
              )}
              {c.messages.length > 0 && <Upsell />}
            </div>
          )}
        </QueryView>
      </div>
      <div className="border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
        {error ? (
          <StatusBanner
            edgeToEdge
            icon={needsPremium ? "workspace_premium_outlined" : "info_outline"}
            message={needsPremium ? t("aiNeedsPremium") : errorText(error)}
            actionLabel={needsPremium ? t("premiumGet") : undefined}
            onAction={() => router.push("/get-premium")}
          />
        ) : (
          limitReached && <StatusBanner edgeToEdge message={t("aiDailyLimit")} />
        )}
        <form
          className="mx-auto flex max-w-[860px] items-end gap-2 px-3 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <textarea
            rows={1}
            maxLength={500}
            value={text}
            disabled={!enabled || !chat.data}
            aria-label={t("aiInputHint")}
            placeholder={t("aiInputHint")}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void ask(text);
              }
            }}
            className="t-body field-sizing-content max-h-[108px] min-h-12 min-w-0 flex-1 resize-none rounded-control border border-border-input bg-surface px-4 py-[13px] text-text-primary outline-none placeholder:text-text-tertiary focus:border-accent focus:ring-1 focus:ring-accent/50 disabled:border-divider"
          />
          <button
            type="submit"
            aria-label={t("chatSend")}
            title={t("chatSend")}
            disabled={!enabled || !chat.data}
            className="pressable grid size-12 shrink-0 place-items-center rounded-full bg-accent text-white disabled:opacity-50"
          >
            <Icon name="send_rounded" size={20} />
          </button>
        </form>
        {/* Always in view, not scrolled away with the answers. */}
        <p className="t-caption-small pb-1.5 text-center text-text-secondary">
          {t("aiGuidance")}
        </p>
      </div>
    </>
  );
}

/** Questions about a birth chart, answered by AI. ?profile= picks whose. */
export function AiAstrologer() {
  const t = useTranslations();
  const wanted = useSearchParams().get("profile");
  const profiles = useBirthProfiles();
  // Without any AI astrologers set up (or if they can't be loaded), the
  // general AI astrologer answers.
  const personas = useQuery("ai-personas", () => fetchPersonas(supabase()));
  const chosen = chosenPersona.use();
  const waiting = waitingChat.use();
  const choices = personas.data ?? [];
  const persona = choices.find((p) => p.id === chosen) ?? choices[0] ?? null;
  const profile = profiles.data?.find((p) => (wanted ? p.id === wanted : p.isPrimary));
  const kundli = useKundli(profile?.id);
  const waitingForPersonas = personas.data === undefined && !personas.error;
  const key: AiChatKey | null =
    profile && !waitingForPersonas
      ? {
          profileId: profile.id,
          personaId: persona?.id ?? null,
          isDefault: !persona || persona === choices[0],
        }
      : null;
  const cacheKey = key && chatKeyOf(key);
  const chat = useQuery(cacheKey && kundli.data ? cacheKey : null, () =>
    fetchConversation(supabase(), key!),
  );

  let body: ReactNode;
  if (profiles.data === undefined) {
    body = profiles.error ? (
      <ErrorView error={profiles.error} onRetry={profiles.retry} />
    ) : (
      <LoadingView />
    );
  } else if (!profile) {
    body = <EmptyView title={t("aiNeedProfile")} message={t("aiNeedProfileBody")} />;
  } else if (!key) {
    body = <LoadingView />;
  } else {
    // Makes sure the chart exists before any question is asked.
    body = (
      <QueryView query={kundli} loading={<LoadingView message={t("preparingHeading")} />}>
        {(k) => (
          <>
            {choices.length > 1 && (
              <PersonaPicker
                personas={choices}
                selected={persona}
                busy={waiting === cacheKey}
                onChoose={chosenPersona.set}
              />
            )}
            <AiChat
              key={cacheKey}
              profile={profile}
              chat={key}
              persona={persona}
              isSample={k.chart.isSample}
            />
          </>
        )}
      </QueryView>
    );
  }
  return (
    <div className="flex h-dvh flex-col md:h-[calc(100dvh-69px)]">
      <TopBar
        title={t("serviceAi")}
        className="max-w-[860px]!"
        actions={
          <>
            <QuotaBadge />
            {cacheKey && (
              <IconButton
                icon="add_comment_outlined"
                label={t("aiNewConversation")}
                disabled={!chat.data?.messages.length || waiting === cacheKey}
                onClick={() => setQuery<AiConversation>(cacheKey, () => NEW_CONVERSATION)}
              />
            )}
          </>
        }
      />
      {body}
    </div>
  );
}
