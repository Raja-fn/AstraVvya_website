import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { NumerologyView } from "@/components/panchang/numerology-view";
import { istToday } from "@/lib/dates";
import { pageLocale, publicMeta } from "@/lib/page";

type Props = PageProps<"/[locale]/numerology">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/numerology", {
    title: t("serviceNumerology"),
    description: t("numerologyIntro"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["numerology", "planet"]}>
      <TopBar title={t("serviceNumerology")} className="max-w-[1000px]" />
      <NumerologyView today={istToday()} />
    </Messages>
  );
}
