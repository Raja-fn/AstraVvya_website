import { getTranslations } from "next-intl/server";

import { HoroscopePage } from "@/components/horoscope/horoscope-page";
import { pageLocale, publicMeta } from "@/lib/page";

type Props = PageProps<"/[locale]/horoscope">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/horoscope", {
    title: t("horoscopeTitle"),
    description: t("webDescHoroscope"),
  });
}

export default async function Page(props: Props) {
  return <HoroscopePage sign={null} lang={await pageLocale(props)} />;
}
