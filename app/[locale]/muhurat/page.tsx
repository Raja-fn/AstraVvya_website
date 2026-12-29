import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { MuhuratView } from "@/components/panchang/muhurat-view";
import { istToday } from "@/lib/dates";
import { pageLocale, publicMeta } from "@/lib/page";
import { MUHURAT_EVENTS } from "@/lib/panchang";

type Props = PageProps<"/[locale]/muhurat">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/muhurat", {
    title: t("serviceMuhurat"),
    description: t("muhuratIntro"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const { event } = await props.searchParams;
  return (
    <Messages groups={["muhurat", "panchang", "kundli", "tithi", "paksha"]}>
      <TopBar title={t("serviceMuhurat")} className="max-w-[840px]" backTo="/panchang" />
      <MuhuratView
        today={istToday()}
        initialEvent={
          MUHURAT_EVENTS.find((e) => e.wire === event)?.wire ?? "marriage"
        }
      />
    </Messages>
  );
}
