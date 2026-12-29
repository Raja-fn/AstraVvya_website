import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Checkout } from "@/components/store/checkout";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("checkoutTitle");

export default async function Page(props: PageProps<"/[locale]/store/checkout">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["cart", "checkout", "address", "pay", "store"]}>
      <TopBar title={t("checkoutTitle")} backTo="/store/cart" />
      <Checkout />
    </Messages>
  );
}
