import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PanditPooja } from "@/components/pandit-area/pooja";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("panditPoojaTitle");

export default async function Page(props: PageProps<"/[locale]/astrologer/pooja">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["pandit", "package", "booking", "pooja", "community", "chatAccept", "chatDecline", "mediaTooBig"]}>
      <TopBar title={t("panditPoojaTitle")} backTo="/astrologer" />
      <PanditPooja />
    </Messages>
  );
}
