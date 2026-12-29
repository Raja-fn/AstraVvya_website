import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PanchangView } from "@/components/panchang/panchang-view";
import { istToday } from "@/lib/dates";
import { pageLocale, publicMeta } from "@/lib/page";

type Props = PageProps<"/[locale]/panchang">;

// The date on the page is today's.
export const revalidate = 600;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/panchang", {
    title: t("servicePanchang"),
    description: t("webDescPanchang"),
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["panchang", "kundli", "tithi", "paksha", "yoga", "karana", "sign"]}>
      <TopBar title={t("servicePanchang")} className="max-w-[840px]" />
      <PanchangView today={istToday()} />
    </Messages>
  );
}
