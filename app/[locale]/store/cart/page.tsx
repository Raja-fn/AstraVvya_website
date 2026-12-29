import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Cart } from "@/components/store/cart";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("cartTitle");

export default async function Page(props: PageProps<"/[locale]/store/cart">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["cart", "store"]}>
      <TopBar title={t("cartTitle")} backTo="/store" />
      <Cart />
    </Messages>
  );
}
