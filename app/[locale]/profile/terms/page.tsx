import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LegalPage } from "@/components/profile/legal-page";
import { pageLocale, publicMeta } from "@/lib/page";

export const revalidate = 300;

export async function generateMetadata(
  props: PageProps<"/[locale]/profile/terms">,
): Promise<Metadata> {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/profile/terms", { title: t("profileTerms") });
}

export default async function Page(props: PageProps<"/[locale]/profile/terms">) {
  await pageLocale(props);
  return <LegalPage page="terms" />;
}
