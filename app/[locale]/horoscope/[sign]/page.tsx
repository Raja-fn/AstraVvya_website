import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { HoroscopePage } from "@/components/horoscope/horoscope-page";
import { signKey, SIGNS } from "@/lib/horoscope";
import { pageLocale, publicMeta } from "@/lib/page";

type Props = PageProps<"/[locale]/horoscope/[sign]">;

export const generateStaticParams = () => [];

/** 1 to 12, or 0 when there's no such sign. */
const signOf = async ({ params }: Props) =>
  (SIGNS as readonly string[]).indexOf((await params).sign) + 1;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  const sign = await signOf(props);
  if (!sign) return {};
  return publicMeta(locale, `/horoscope/${SIGNS[sign - 1]}`, {
    title: `${t(signKey(sign))}: ${t("horoscopeTitle")}`,
    description: `${t(signKey(sign))}. ${t("webDescHoroscope")}`,
  });
}

export default async function Page(props: Props) {
  const lang = await pageLocale(props);
  const sign = await signOf(props);
  if (!sign) notFound();
  return <HoroscopePage sign={sign} lang={lang} />;
}
