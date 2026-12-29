import type { SupabaseClient } from "@supabase/supabase-js";

import { query } from "./backend";

export interface CommunityPost {
  id: string;
  authorId: string;
  kind: "text" | "photo" | "video";
  body: string;
  mediaUrl: string | null;
  createdAt: string;
  authorName: string;
  authorPhotoUrl: string | null;
  likeCount: number;
  likedByMe: boolean;
}

/* eslint-disable-next-line @typescript-eslint/no-explicit-any -- a database row */
export const postFromRow = (r: any): CommunityPost => ({
  id: r.id,
  authorId: r.author_id,
  kind: r.kind === "photo" || r.kind === "video" ? r.kind : "text",
  body: r.body ?? "",
  mediaUrl: r.media_url ?? null,
  createdAt: r.created_at,
  authorName: r.astrologers?.display_name ?? "",
  authorPhotoUrl: r.astrologers?.photo_url ?? null,
  likeCount: r.like_count ?? 0,
  likedByMe: false,
});

export const FEED_PAGE = 20;

/**
 * Live posts, newest first. [userId] marks the ones they liked; [authors]
 * keeps only posts by those pandits.
 */
export async function fetchFeed(
  client: SupabaseClient,
  o: { userId?: string | null; before?: string; authors?: string[] } = {},
): Promise<CommunityPost[]> {
  if (o.authors && !o.authors.length) return [];
  const rows = await query(() => {
    let q = client
      .from("community_posts")
      .select(
        "id, author_id, kind, body, media_url, like_count, created_at, astrologers(display_name, photo_url)",
      )
      .eq("status", "live");
    if (o.authors) q = q.in("author_id", o.authors);
    if (o.before) q = q.lt("created_at", o.before);
    return q.order("created_at", { ascending: false }).limit(FEED_PAGE);
  });
  const posts = (rows ?? []).map(postFromRow);
  if (!o.userId || !posts.length) return posts;
  const liked = await query(() =>
    client
      .from("community_likes")
      .select("post_id")
      .eq("user_id", o.userId!)
      .in("post_id", posts.map((p) => p.id)),
  );
  const ids = new Set((liked ?? []).map((l) => l.post_id));
  return posts.map((p) => ({ ...p, likedByMe: ids.has(p.id) }));
}

export async function likePost(
  client: SupabaseClient,
  postId: string,
  liked: boolean,
): Promise<void> {
  await query(() =>
    liked
      ? client
          .from("community_likes")
          .upsert(
            { post_id: postId },
            { onConflict: "post_id,user_id", ignoreDuplicates: true },
          )
      : client.from("community_likes").delete().eq("post_id", postId),
  );
}

/** Goes live at once. Only a listed pandit who may post can do this. */
export const createPost = (
  client: SupabaseClient,
  p: { kind: CommunityPost["kind"]; body: string; mediaUrl: string | null },
) =>
  query(() =>
    client.from("community_posts").insert({
      kind: p.kind,
      body: p.body.trim(),
      ...(p.mediaUrl && { media_url: p.mediaUrl }),
    }),
  );

export const deletePost = (client: SupabaseClient, id: string) =>
  query(() => client.from("community_posts").delete().eq("id", id));

// ------------------------------------------------------------- following

/** The pandits this user follows. */
export async function fetchFollowing(
  client: SupabaseClient,
  userId: string,
): Promise<string[]> {
  const rows = await query(() =>
    client.from("follows").select("astrologer_id").eq("user_id", userId),
  );
  return (rows ?? []).map((r) => r.astrologer_id);
}

export async function follow(
  client: SupabaseClient,
  astrologerId: string,
  on: boolean,
): Promise<void> {
  await query(() =>
    on
      ? client
          .from("follows")
          .upsert(
            { astrologer_id: astrologerId },
            { onConflict: "user_id,astrologer_id", ignoreDuplicates: true },
          )
      : client.from("follows").delete().eq("astrologer_id", astrologerId),
  );
}

export const fetchFollowerCount = async (
  client: SupabaseClient,
  astrologerId: string,
): Promise<number> =>
  Number(
    (await query(() =>
      client.rpc("follower_count", { p_astrologer: astrologerId }),
    )) ?? 0,
  );
