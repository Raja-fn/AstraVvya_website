import type { SupabaseClient } from "@supabase/supabase-js";

import { guard, query } from "./backend";
import { AppError } from "./errors";

export type ConsultationStatus = "requested" | "active" | "ended" | "cancelled";
export type EndReason =
  | "user_ended"
  | "astrologer_ended"
  | "insufficient_balance"
  | "declined"
  | "timeout"
  | "cancelled_by_user"
  | "time_up";

export interface Consultation {
  id: string;
  userId: string;
  astrologerId: string;
  status: ConsultationStatus;
  ratePaise: number;
  /** The first minutes of a free first chat. */
  freeSeconds: number;
  /** The user's name, from the birth details shared with the astrologer. */
  userName: string;
  startedAt: string | null;
  endedAt: string | null;
  billedSeconds: number;
  billedPaise: number;
  endReason: EndReason | null;
  /** How it's paid for: premium, pass (paid upfront), free or wallet. */
  billing: string;
  /** For a pass: the minutes paid for, in seconds. */
  prepaidSeconds: number;
  /** What the pandit earns from it. */
  payoutPaise: number;
}

export interface ChatMessage {
  id: string;
  /** Null for system notes. */
  senderId: string | null;
  body: string | null;
  /** A path in the private chat-attachments bucket. */
  attachmentPath: string | null;
  createdAt: string;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from the database */
export const consultationFromRow = (r: any): Consultation => ({
  id: r.id,
  userId: r.user_id,
  astrologerId: r.astrologer_id,
  status: r.status,
  ratePaise: r.rate_paise,
  freeSeconds: r.free_seconds ?? 0,
  userName: r.birth_details_json?.name ?? "User",
  startedAt: r.started_at ?? null,
  endedAt: r.ended_at ?? null,
  billedSeconds: r.billed_seconds ?? 0,
  billedPaise: r.billed_paise ?? 0,
  endReason: r.end_reason ?? null,
  billing: r.billing ?? "wallet",
  prepaidSeconds: r.prepaid_seconds ?? 0,
  payoutPaise: r.payout_paise ?? 0,
});

export const messageFromRow = (r: any): ChatMessage => ({
  id: r.id,
  senderId: r.sender_id ?? null,
  body: r.body ?? null,
  attachmentPath: r.attachment_url ?? null,
  createdAt: r.created_at,
});
/* eslint-enable @typescript-eslint/no-explicit-any */

export const isUuid = (id: string): boolean =>
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

export async function fetchConsultation(
  client: SupabaseClient,
  id: string,
): Promise<Consultation | null> {
  if (!isUuid(id)) return null;
  const row = await query(() =>
    client.from("consultations").select().eq("id", id).maybeSingle(),
  );
  return row ? consultationFromRow(row) : null;
}

/** The user's open request or chat, if any. */
export async function fetchOpenConsultation(
  client: SupabaseClient,
  userId: string,
): Promise<Consultation | null> {
  const row = await query(() =>
    client
      .from("consultations")
      .select()
      .eq("user_id", userId)
      .in("status", ["requested", "active"])
      .limit(1)
      .maybeSingle(),
  );
  return row ? consultationFromRow(row) : null;
}

/** The astrologer accepts or declines. */
export const respondConsultation = async (
  client: SupabaseClient,
  id: string,
  accept: boolean,
) =>
  consultationFromRow(
    await query(() =>
      client.rpc("respond_consultation", { p_id: id, p_accept: accept }),
    ),
  );

/** Ends a chat, or withdraws a request. */
export const endConsultation = async (client: SupabaseClient, id: string) =>
  consultationFromRow(
    await query(() => client.rpc("end_consultation", { p_id: id })),
  );

export const rateConsultation = (
  client: SupabaseClient,
  id: string,
  rating: number,
  comment: string,
) =>
  query(() =>
    client.rpc("rate_consultation", {
      p_id: id,
      p_rating: rating,
      p_comment: comment.trim() || null,
    }),
  );

export async function fetchMessages(
  client: SupabaseClient,
  id: string,
): Promise<ChatMessage[]> {
  const rows = await query(() =>
    client
      .from("messages")
      .select()
      .eq("consultation_id", id)
      // Newest first, so a very long chat loses its start, not its end.
      .order("created_at", { ascending: false })
      .limit(1000),
  );
  return (rows ?? []).map(messageFromRow).reverse();
}

/** Adds a message, or replaces the copy that's already there. */
export function withMessage(all: ChatMessage[], m: ChatMessage): ChatMessage[] {
  const next = [...all.filter((x) => x.id !== m.id), m];
  return next.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

const insert = async (client: SupabaseClient, row: object) =>
  messageFromRow(
    await query(() => client.from("messages").insert(row).select().single()),
  );

export const sendText = (client: SupabaseClient, id: string, text: string) =>
  insert(client, { consultation_id: id, body: text });

const BUCKET = "chat-attachments";
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};
const MAX_BYTES = 5 * 1024 * 1024;

/** Uploads a photo to the chat's private folder, then sends it. */
export async function sendImage(
  client: SupabaseClient,
  id: string,
  image: Blob,
): Promise<ChatMessage> {
  const extension = IMAGE_TYPES[image.type];
  if (!extension || image.size > MAX_BYTES) {
    throw new AppError({ key: "msgGeneric" });
  }
  const path = `${id}/${Date.now()}${Math.floor(Math.random() * 1000)}.${extension}`;
  await guard(async () => {
    const { error } = await client.storage
      .from(BUCKET)
      .upload(path, image, { contentType: image.type });
    if (error) throw error;
  }, 60_000);
  return insert(client, { consultation_id: id, attachment_url: path });
}

/** Links to chat pictures work for an hour. */
export const IMAGE_LINK_MS = 3_600_000;
export const imageUrl = (client: SupabaseClient, path: string) =>
  guard(async () => {
    const { data, error } = await client.storage
      .from(BUCKET)
      .createSignedUrl(path, IMAGE_LINK_MS / 1000);
    if (error) throw error;
    return data.signedUrl;
  });

/** How long the chat has run, in seconds. */
export function elapsedSeconds(c: Consultation, now: number): number {
  if (!c.startedAt) return 0;
  const end = c.endedAt ? Date.parse(c.endedAt) : now;
  return Math.max(0, Math.floor((end - Date.parse(c.startedAt)) / 1000));
}

/** "04:07", or "1:02:09" after an hour. */
export function formatTimer(seconds: number): string {
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(seconds / 3600);
  const m = Math.floor(seconds / 60) % 60;
  return h > 0
    ? `${h}:${two(m)}:${two(seconds % 60)}`
    : `${two(m)}:${two(seconds % 60)}`;
}

/**
 * The warning about time running out, when two minutes or less are left.
 * Premium chats have no limit. [balancePaise] is null while unknown.
 */
export function timeWarning(
  c: Consultation,
  balancePaise: number | null,
): { kind: "pass" | "free"; minutes: number } | null {
  if (c.billing === "premium") return null;
  const minutes = (seconds: number) =>
    Math.max(0, Math.floor((seconds - c.billedSeconds) / 60));
  if (c.billing === "pass") {
    const left = minutes(c.prepaidSeconds);
    return left > 2 ? null : { kind: "pass", minutes: left };
  }
  if (balancePaise === null) return null;
  const left =
    minutes(c.freeSeconds) + Math.floor(balancePaise / Math.max(1, c.ratePaise));
  return left > 2 ? null : { kind: "free", minutes: left };
}
