import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { GoLiveButton } from "@/components/live/go-live";
import { LivesGrid } from "@/components/live/live-cards";
import { Messages } from "@/components/messages";
import { fetchLives } from "@/lib/lives";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/live">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/live", {
    title: t("liveTitle"),
    description: t("communitySubtitle"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const lives = await fetchLives(supabasePublic(15));
  return (
    <Messages groups={["live", "followTitle"]}>
      <TopBar title={t("liveTitle")} />
      <div className="page pt-2 pb-24 md:pb-16">
        <GoLiveButton />
        <LivesGrid initial={lives} />
      </div>
    </Messages>
  );
}
