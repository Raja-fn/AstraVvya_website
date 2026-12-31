import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PanditApplicationPage } from "@/components/pandit-area/application";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("panditRegisterTitle");

export default async function Page(props: PageProps<"/[locale]/profile/pandit">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["pandit", "payout", "specialty", "serviceKindName", "languageName", "communityVideoError", "mediaTooBig"]}>
      <TopBar title={t("panditRegisterTitle")} backTo="/profile" narrow />
      <div className="page-narrow pt-2 pb-16"><PanditApplicationPage /></div>
    </Messages>
  );
}
