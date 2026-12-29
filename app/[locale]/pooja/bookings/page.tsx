import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Bookings } from "@/components/orders/bookings";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("poojaMyBookings");

export default async function Page(props: PageProps<"/[locale]/pooja/bookings">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["pooja"]}>
      <TopBar title={t("poojaMyBookings")} backTo="/poojas" />
      <Bookings />
    </Messages>
  );
}
