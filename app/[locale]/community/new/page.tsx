import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { NewPost } from "@/components/community/new-post";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("communityNewPost");

export default async function Page(props: PageProps<"/[locale]/community/new">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["community", "dash", "mediaTooBig"]}>
      <TopBar title={t("communityNewPost")} backTo="/community" narrow />
      <div className="page-narrow pt-2 pb-16"><NewPost /></div>
    </Messages>
  );
}
