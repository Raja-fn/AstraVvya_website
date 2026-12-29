import { getTranslations } from "next-intl/server";

import { CommunityFeed } from "@/components/community/feed";
import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { IconButton } from "@/components/ui/buttons";
import { fetchFeed } from "@/lib/community";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/community">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/community", {
    title: t("communityTitle"),
    description: t("communitySubtitle"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const posts = await fetchFeed(supabasePublic());
  return (
    <Messages groups={["community", "follow", "packageDelete"]}>
      <TopBar
        narrow
        title={t("communityTitle")}
        actions={
          <IconButton
            icon="person_add_alt_1_outlined"
            label={t("followTitle")}
            href="/community/pandits"
          />
        }
      />
      <div className="page-narrow pb-16">
        <CommunityFeed initial={posts} />
      </div>
    </Messages>
  );
}
