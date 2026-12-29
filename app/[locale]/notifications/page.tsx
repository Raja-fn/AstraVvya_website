import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { Notifications } from "@/components/notifications/notifications";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("notificationsTitle");

export default async function Page(props: PageProps<"/[locale]/notifications">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <Messages groups={["notif", "notifications"]}>
      <TopBar title={t("notificationsTitle")} narrow />
      <div className="page-narrow pt-2 pb-12">
        <Notifications />
      </div>
    </Messages>
  );
}
