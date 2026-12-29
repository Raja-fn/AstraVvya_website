import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Premium } from "@/components/premium/premium";
import { pageLocale, publicMeta } from "@/lib/page";

type Props = PageProps<"/[locale]/get-premium">;

/** The Premium tab opened from another page, so it has a way back. */
export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/premium", { title: t("premiumTitle") });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["premium"]}>
      <TopBar title={t("premiumTitle")} narrow />
      <Premium />
    </Messages>
  );
}
