"use client";

import { useTranslations } from "next-intl";

import {
  FollowButton,
  FollowerCount,
  useFollowing,
} from "@/components/pandits/follow";
import { useAstrologers } from "@/components/pandits/use-astrologers";
import { Avatar } from "@/components/ui/avatar";
import { EmptyView } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import type { Astrologer } from "@/lib/astrologers";

/** Every listed pandit and astrologer, to follow or unfollow. */
export function FollowList({ initial }: { initial: Astrologer[] }) {
  const t = useTranslations();
  const all = useAstrologers(initial).data ?? initial;
  const following = useFollowing().data ?? [];
  if (!all.length) {
    return <EmptyView title={t("followNone")} message={t("followNoneBody")} />;
  }
  // People you follow first, then the rest in the usual order.
  const sorted = [
    ...all.filter((a) => following.includes(a.id)),
    ...all.filter((a) => !following.includes(a.id)),
  ];
  return (
    <>
      <p className="t-caption mb-3 text-text-secondary">{t("followBody")}</p>
      <ul className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {sorted.map((a) => (
          <li
            key={a.id}
            className="relative flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-soft hover:shadow-card"
          >
            <Avatar src={a.photoUrl} size={48} status={a.status} />
            <div className="min-w-0 flex-1">
              <h2 className="t-card-title truncate text-text-primary">
                <Link
                  href={`/pandit/${a.id}`}
                  className="after:absolute after:inset-0 after:rounded-card"
                >
                  {a.name}
                </Link>
              </h2>
              {a.skills.length > 0 && (
                <p className="t-caption-small truncate text-text-secondary">
                  {a.skills.map((name) => t("specialty", { name })).join(", ")}
                </p>
              )}
              <FollowerCount
                astrologerId={a.id}
                className="text-text-secondary"
              />
            </div>
            <div className="relative z-10">
              <FollowButton pandit={a} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
