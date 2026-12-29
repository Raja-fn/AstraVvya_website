"use client";

import { useTranslations } from "next-intl";

import { useSession } from "@/components/session/session-provider";
import { Avatar } from "@/components/ui/avatar";
import { SectionHeader } from "@/components/ui/misc";
import { Photo } from "@/components/ui/photo";
import { EmptyView } from "@/components/ui/states";
import { Link } from "@/i18n/navigation";
import { fetchLives, type LiveSession } from "@/lib/lives";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

function useLives(initial: LiveSession[]) {
  const { status } = useSession();
  const lives = useQuery(
    status === "loading" ? null : "public:lives",
    () => fetchLives(supabase(), status === "signedIn"),
    initial,
  );
  return lives.data ?? initial;
}

/** The small red LIVE tag. */
export function LiveBadge() {
  const t = useTranslations();
  return (
    <span className="rounded-pill bg-danger px-2 py-[3px] text-[12px] leading-tight font-bold text-white">
      {t("liveBadge")}
    </span>
  );
}

/** Everyone live now. */
export function LivesGrid({ initial }: { initial: LiveSession[] }) {
  const t = useTranslations();
  const lives = useLives(initial);
  if (!lives.length) {
    return (
      <EmptyView
        title={t("liveNone")}
        message={t("liveNoneBody")}
        actionLabel={t("followTitle")}
        actionHref="/community/pandits"
      />
    );
  }
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
      {lives.map((l) => (
        <li key={l.id}>
          <Link
            href={`/live/${l.id}`}
            className="pressable relative block aspect-[0.78] overflow-hidden rounded-card bg-night-card"
          >
            <Photo
              src={l.panditPhotoUrl}
              sizes="(min-width: 768px) 240px, 50vw"
              className="absolute inset-0 opacity-55"
            >
              {null}
            </Photo>
            <span className="absolute inset-0 flex flex-col bg-gradient-to-t from-ink/80 to-transparent p-2.5">
              <span className="flex">
                <LiveBadge />
              </span>
              <span className="t-body-strong mt-auto line-clamp-2 text-white">
                {l.title}
              </span>
              <span className="t-caption-small truncate text-gold">
                {l.panditName}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** On Home: who is live right now. Hidden when nobody is. */
export function LiveNowStrip({ initial }: { initial: LiveSession[] }) {
  const t = useTranslations();
  const lives = useLives(initial);
  if (!lives.length) return null;
  return (
    <section>
      <SectionHeader title={t("liveNowTitle")} href="/live" />
      <ul className="rail -mx-5 mt-2 gap-3.5 px-5 py-1 lg:mx-0 lg:px-0">
        {lives.map((l) => (
          <li key={l.id} className="w-[76px]">
            <Link
              href={`/live/${l.id}`}
              className="flex flex-col items-center"
            >
              <span className="relative rounded-full bg-danger p-0.5">
                <Avatar src={l.panditPhotoUrl} size={60} />
                <span className="absolute inset-x-0 -bottom-1.5 flex justify-center">
                  <LiveBadge />
                </span>
              </span>
              <span className="t-caption-small mt-2.5 max-w-full truncate text-text-secondary">
                {l.panditName}
                <span className="sr-only">, {l.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
