import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "@/components/profile/legal-page";
import { pageLocale } from "@/lib/page";

export const revalidate = 300;

export async function generateMetadata(
  props: PageProps<"/[locale]/profile/terms">,
): Promise<Metadata> {
  const t = await getTranslations({ locale: await pageLocale(props) });
  return { title: t("profileTerms") };
}

export default async function Page(props: PageProps<"/[locale]/profile/terms">) {
  await pageLocale(props);
  return <LegalPage page="terms" />;
}
