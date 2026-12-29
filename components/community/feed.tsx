"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useFollowing } from "@/components/pandits/follow";
import { useSession } from "@/components/session/session-provider";
import { useMyListing } from "@/components/pandit-area/use-pandit";
import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { FilterChipRow } from "@/components/ui/chips";
import { ConfirmSheet } from "@/components/ui/sheet";
import { EmptyView, QueryView, SkeletonList } from "@/components/ui/states";
import { useRouter } from "@/i18n/navigation";
import {
  deletePost,
  FEED_PAGE,
  fetchFeed,
  likePost,
  type CommunityPost,
} from "@/lib/community";
import { supabase } from "@/lib/supabase/client";
import { useShowError } from "@/lib/use-messages";
import { setQuery, useQuery } from "@/lib/use-query";

import { PostCard } from "./post-card";

function Posts({
  queryKey,
  authors,
  initial,
}: {
  /** Null while it isn't known whose feed to load. */
  queryKey: string | null;
  authors?: string[];
  initial?: CommunityPost[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const showError = useShowError();
  const { user } = useSession();
  const [loadingMore, setLoadingMore] = useState(false);
  const [ended, setEnded] = useState(false);
  const [deleting, setDeleting] = useState<CommunityPost | null>(null);
  const [busy, setBusy] = useState(false);
  const feed = useQuery(
    queryKey,
    () => fetchFeed(supabase(), { userId: user?.id, authors }),
    initial,
  );

  const change = (update: (posts: CommunityPost[]) => CommunityPost[]) =>
    queryKey &&
    setQuery<CommunityPost[]>(queryKey, (posts) => update(posts ?? initial ?? []));

  const like = async (p: CommunityPost) => {
    if (!user) {
      router.push("/login?next=%2Fcommunity");
      return;
    }
    const set = (liked: boolean) =>
      change((posts) =>
        posts.map((x) =>
          x.id === p.id && x.likedByMe !== liked
            ? {
                ...x,
                likedByMe: liked,
                likeCount: Math.max(0, x.likeCount + (liked ? 1 : -1)),
              }
            : x,
        ),
      );
    set(!p.likedByMe);
    try {
      await likePost(supabase(), p.id, !p.likedByMe);
    } catch (e) {
      set(p.likedByMe);
      showError(e);
    }
  };

  const remove = async () => {
    const { id } = deleting!;
    setBusy(true);
    try {
      await deletePost(supabase(), id);
      change((posts) => posts.filter((p) => p.id !== id));
    } catch (e) {
      showError(e);
    }
    setBusy(false);
    setDeleting(null);
  };

  const loadMore = async (shown: CommunityPost[]) => {
    setLoadingMore(true);
    try {
      const more = await fetchFeed(supabase(), {
        userId: user?.id,
        before: shown.at(-1)!.createdAt,
        authors,
      });
      change((posts) => [...posts, ...more]);
      setEnded(more.length < FEED_PAGE);
    } catch (e) {
      showError(e);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <>
      <QueryView
        query={feed}
        loading={
          <SkeletonList count={3} className="space-y-3.5" itemClassName="h-48 rounded-card" />
        }
      >
        {(posts) =>
          posts.length ? (
            <div className="space-y-3.5">
              {posts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  onLike={() => like(p)}
                  onDelete={p.authorId === user?.id ? () => setDeleting(p) : undefined}
                />
              ))}
              {!ended && posts.length >= FEED_PAGE && (
                <SecondaryButton
                  label={t("communityLoadMore")}
                  isLoading={loadingMore}
                  onClick={() => loadMore(posts)}
                />
              )}
            </div>
          ) : authors ? (
            <EmptyView
              title={t("followFeedEmpty")}
              message={t("followFeedEmptyBody")}
              actionLabel={t("followTitle")}
              actionHref="/community/pandits"
            />
          ) : (
            <EmptyView
              title={t("communityEmpty")}
              message={t("communityEmptyBody")}
            />
          )
        }
      </QueryView>
      <ConfirmSheet
        danger
        open={!!deleting}
        busy={busy}
        title={t("communityDeleteConfirm")}
        confirmLabel={t("packageDelete")}
        onConfirm={() => void remove()}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

/** For listed pandits who may post. */
function NewPostButton() {
  const t = useTranslations();
  if (!useMyListing().data?.canPost) return null;
  return (
    <PrimaryButton
      expand={false}
      icon="add"
      label={t("communityNewPost")}
      href="/community/new"
      className="fixed! right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 md:static! md:mb-3.5"
    />
  );
}

/** Pandits' posts: all of them, or only from people the user follows. */
export function CommunityFeed({ initial }: { initial: CommunityPost[] }) {
  const t = useTranslations();
  const { status, user } = useSession();
  const following = useFollowing();
  const [mine, setMine] = useState(false);
  const authors = user ? following.data : status === "signedOut" ? [] : undefined;
  return (
    <>
      <FilterChipRow
        className="pt-2 pb-3.5"
        labels={[t("communityAll"), t("followFollowing")]}
        selectedIndex={mine ? 1 : 0}
        onSelected={(i) => setMine(i === 1)}
      />
      <NewPostButton />
      {!mine ? (
        <Posts
          key="all"
          queryKey={
            status === "loading"
              ? null
              : user
                ? `feed:all:${user.id}`
                : "public:feed"
          }
          initial={initial}
        />
      ) : following.error && !authors ? (
        <QueryView query={following}>{() => null}</QueryView>
      ) : (
        <Posts
          key="following"
          queryKey={
            authors
              ? `feed:following:${user?.id}:${[...authors].sort().join()}`
              : null
          }
          authors={authors ?? []}
        />
      )}
    </>
  );
}
