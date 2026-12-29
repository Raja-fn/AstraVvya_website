import { getTranslations } from "next-intl/server";

import { OpenChatBanner } from "@/components/chat/open-chat-banner";
import { PremiumChip } from "@/components/home/premium-chip";
import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PanditList } from "@/components/pandits/pandit-list";
import { fetchAstrologers } from "@/lib/astrologers";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/chat">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/chat", {
    title: t("astroTitle"),
    description: t("webDescChat"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const astrologers = await fetchAstrologers(supabasePublic());
  return (
    <Messages groups={["astro", "open", "home", "specialty", "premium", "start", "checkout", "pay", "chatPassPending", "poojaMinutes"]}>
      <TopBar title={t("astroTitle")} showBack={false} actions={<PremiumChip />} />
      <OpenChatBanner />
      <PanditList initial={astrologers} />
    </Messages>
  );
}
