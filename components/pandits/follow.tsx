"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useSession } from "@/components/session/session-provider";
import { Icon } from "@/components/ui/icon";
import { useRouter } from "@/i18n/navigation";
import { fetchFollowerCount, fetchFollowing, follow } from "@/lib/community";
import { supabase } from "@/lib/supabase/client";
import { useShowError } from "@/lib/use-messages";
import { refresh, setQuery, useQuery } from "@/lib/use-query";

const followingKey = (userId: string) => `following:${userId}`;
const countKey = (id: string) => `public:followers:${id}`;

/** Ids of the pandits the signed-in user follows. */
export function useFollowing() {
  const { user } = useSession();
  return useQuery(user && followingKey(user.id), () =>
    fetchFollowing(supabase(), user!.id),
  );
}

/** Follow or Following. Shows at once, and rolls back if the server says no. */
export function FollowButton({
  pandit,
  onDark = false,
}: {
  pandit: { id: string; name: string };
  onDark?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const showError = useShowError();
  const { status, user } = useSession();
  const { data } = useFollowing();
  const [busy, setBusy] = useState(false);
  // Pandits don't follow themselves.
  if (status === "loading" || user?.id === pandit.id) return null;
  const on = data?.includes(pandit.id) ?? false;

  const toggle = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/pandit/${pandit.id}`)}`);
      return;
    }
    const set = (follows: boolean) => {
      setQuery<string[]>(followingKey(user.id), (ids) => {
        const others = ids?.filter((id) => id !== pandit.id);
        return others && follows ? [...others, pandit.id] : others;
      });
    };
    setBusy(true);
    set(!on);
    try {
      await follow(supabase(), pandit.id, !on);
      refresh(countKey(pandit.id));
    } catch (e) {
      set(on);
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const look = onDark
    ? on
      ? "border-gold bg-gold text-ink"
      : "border-gold text-gold hover:bg-white/10"
    : on
      ? "border-accent bg-accent text-white"
      : "border-accent text-accent hover:bg-accent-tint";
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy || (!!user && !data)}
      aria-pressed={on}
      aria-label={`${on ? t("followFollowing") : t("followFollow")}: ${pandit.name}`}
      className={`t-button-small relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-pill border px-3.5 transition-colors after:absolute after:inset-x-0 after:-inset-y-1 ${look}`}
    >
      <Icon name={on ? "check_rounded" : "person_add_alt_1_rounded"} size={18} />
      {on ? t("followFollowing") : t("followFollow")}
    </button>
  );
}

/** "12 followers". Hidden until known. */
export function FollowerCount({
  astrologerId,
  initial,
  className = "",
}: {
  astrologerId: string;
  initial?: number;
  className?: string;
}) {
  const t = useTranslations();
  const { data } = useQuery(
    countKey(astrologerId),
    () => fetchFollowerCount(supabase(), astrologerId),
    initial,
  );
  return data === undefined ? null : (
    <span className={`t-caption-small ${className}`}>
      {t("followFollowers", { count: data })}
    </span>
  );
}
