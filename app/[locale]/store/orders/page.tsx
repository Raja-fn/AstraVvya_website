import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Orders } from "@/components/orders/orders";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("ordersTitle");

export default async function Page(props: PageProps<"/[locale]/store/orders">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["order", "orders"]}>
      <TopBar title={t("ordersTitle")} backTo="/store" />
      <Orders />
    </Messages>
  );
}
