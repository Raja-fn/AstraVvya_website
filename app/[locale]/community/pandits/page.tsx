import { getTranslations } from "next-intl/server";

import { FollowList } from "@/components/community/follow-list";
import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { fetchAstrologers } from "@/lib/astrologers";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/community/pandits">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/community/pandits", {
    title: t("followTitle"),
    description: t("followBody"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const astrologers = await fetchAstrologers(supabasePublic());
  return (
    <Messages groups={["follow", "specialty"]}>
      <TopBar title={t("followTitle")} backTo="/community" />
      <div className="page pt-2 pb-16">
        <FollowList initial={astrologers} />
      </div>
    </Messages>
  );
}
