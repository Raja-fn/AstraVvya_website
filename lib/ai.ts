import type { SupabaseClient } from "@supabase/supabase-js";

import { invoke, query } from "./backend";
import { AppError, type FunctionFailure } from "./errors";

/** One of the AI astrologers a user can ask. Admins set them up. */
export interface AiPersona {
  id: string;
  name: string;
  nameHi: string | null;
  specialty: string;
  specialtyHi: string | null;
  intro: string;
  introHi: string | null;
  photoUrl: string | null;
}

/** One message: a question, or an answer. */
export interface AiMessage {
  id: string;
  fromUser: boolean;
  /** The question, or the answer's summary. */
  text: string;
  points: string[];
  basedOn: string | null;
  /** The user's "Was this helpful?" choice, if any. */
  helpful: boolean | null;
}

export interface AiConversation {
  /** Null before the first question. */
  id: string | null;
  /** Oldest first. */
  messages: AiMessage[];
  /** True when an answer came from a sample chart. */
  isSample: boolean;
}

/** Free questions left, the price after them, and questions left today. */
export interface AiQuota {
  freeLeft: number;
  pricePaise: number;
  dailyLeft: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
const personaFromRow = (r: any): AiPersona => ({
  id: r.id,
  name: r.name,
  nameHi: r.name_hi ?? null,
  specialty: r.specialty ?? "",
  specialtyHi: r.specialty_hi ?? null,
  intro: r.intro ?? "",
  introHi: r.intro_hi ?? null,
  photoUrl: r.photo_url ?? null,
});

export function aiMessageFromRow(r: any): AiMessage {
  const fromUser = r.role === "user";
  const answer = !fromUser && r.answer_json;
  return {
    id: r.id,
    fromUser,
    text: answer ? answer.summary : r.content,
    points: answer
      ? (answer.points ?? []).filter((p: unknown) => typeof p === "string")
      : [],
    basedOn: answer ? (answer.based_on ?? null) : null,
    helpful: answer ? (r.helpful ?? null) : null,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/** A persona's text in the reader's language, when there's a Hindi version. */
export const inHindi = (
  hindi: string | null,
  english: string,
  lang: string,
): string =>
  (lang === "hi" || lang === "mr") && hindi?.trim() ? hindi : english;

/** Up to two letters for the avatar, e.g. "AV" for Acharya Vedant. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? [words[0]!, words.at(-1)!] : words)
    .map((w) => (w[0] ?? "").toUpperCase())
    .join("");
}

export async function fetchPersonas(client: SupabaseClient): Promise<AiPersona[]> {
  const rows = await query(() =>
    client
      .from("ai_astrologers")
      .select("id, name, name_hi, specialty, specialty_hi, intro, intro_hi, photo_url")
      .eq("is_active", true)
      .order("sort")
      .order("name"),
  );
  return (rows ?? []).map(personaFromRow);
}

export async function fetchQuota(client: SupabaseClient): Promise<AiQuota> {
  const r = await query(() => client.rpc("ai_quota").single());
  const row = r as { free_left: number; price_paise: number; daily_left: number };
  return {
    freeLeft: row.free_left,
    pricePaise: row.price_paise,
    dailyLeft: row.daily_left,
  };
}

export const NEW_CONVERSATION: AiConversation = {
  id: null,
  messages: [],
  isSample: false,
};

/** Which conversation: about one birth profile, with one AI astrologer. */
export interface AiChatKey {
  profileId: string;
  personaId: string | null;
  /** The first one also keeps conversations from before there was a choice. */
  isDefault: boolean;
}

export async function fetchConversation(
  client: SupabaseClient,
  { profileId, personaId, isDefault }: AiChatKey,
): Promise<AiConversation> {
  const found = await query(() => {
    let q = client
      .from("ai_conversations")
      .select("id")
      .eq("birth_profile_id", profileId);
    if (personaId) {
      q = isDefault
        ? q.or(`persona_id.eq.${personaId},persona_id.is.null`)
        : q.eq("persona_id", personaId);
    }
    return q.order("updated_at", { ascending: false }).limit(1).maybeSingle();
  });
  if (!found) return NEW_CONVERSATION;
  const rows = await query(() =>
    client
      .from("ai_messages")
      .select("id, role, content, answer_json, helpful")
      .eq("conversation_id", found.id)
      .eq("status", "answered")
      .order("created_at", { ascending: false })
      .limit(60),
  );
  return {
    id: found.id,
    messages: (rows ?? []).map(aiMessageFromRow).reverse(),
    isSample: false,
  };
}

/** Answers usually take a few seconds; allow for a slow AI and a retry. */
const ASK_MS = 100_000;

/** Asks a question. Starts a new conversation when [conversationId] is null. */
export async function askAi(
  client: SupabaseClient,
  key: AiChatKey,
  conversationId: string | null,
  question: string,
): Promise<{ id: string; added: AiMessage[]; isSample: boolean }> {
  try {
    const r = await invoke<{
      conversation_id: string;
      question_id: string;
      answer: { id: string };
      is_sample?: boolean;
    }>(
      client,
      "ai-astrologer",
      {
        birth_profile_id: key.profileId,
        question,
        ...(conversationId ? { conversation_id: conversationId } : {}),
        ...(key.personaId ? { persona_id: key.personaId } : {}),
      },
      ASK_MS,
    );
    return {
      id: r.conversation_id,
      isSample: r.is_sample === true,
      added: [
        aiMessageFromRow({ id: r.question_id, role: "user", content: question }),
        aiMessageFromRow({
          id: r.answer.id,
          role: "assistant",
          answer_json: r.answer,
        }),
      ],
    };
  } catch (e) {
    throw aiError(e);
  }
}

/** Keeps the server's own words, which say what to do ("limit reached"). */
export function aiError(e: unknown): unknown {
  if (!(e instanceof AppError)) return e;
  const cause = e.cause as Partial<FunctionFailure> & { name?: string };
  if (cause?.name === "TimeoutError") {
    return new AppError({ key: "msgTakingLonger" }, { code: "timeout", cause });
  }
  return cause?.code && cause.message && cause.status && cause.status !== 401
    ? new AppError({ text: cause.message }, { code: cause.code, cause })
    : e;
}

export const rateAnswer = (
  client: SupabaseClient,
  answerId: string,
  helpful: boolean,
) =>
  query(() =>
    client.rpc("rate_ai_answer", { p_message_id: answerId, p_helpful: helpful }),
  );

/** The answer as plain text, for copying. */
export const answerText = (m: AiMessage): string =>
  [m.text, ...m.points.map((p) => `• ${p}`)].join("\n");
