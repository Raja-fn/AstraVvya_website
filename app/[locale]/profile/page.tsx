import { Suspense } from "react";

import { Profile } from "@/components/profile/profile";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("profileTitle");

export default async function Page(props: PageProps<"/[locale]/profile">) {
  await pageLocale(props);
  return (
    <Messages groups={["profile", "logout", "cartRemoved", "panditStatusShort", "adminOpen", "storeMyOrders", "poojaMyBookings"]}>
      <Suspense>
        <Profile />
      </Suspense>
    </Messages>
  );
}
