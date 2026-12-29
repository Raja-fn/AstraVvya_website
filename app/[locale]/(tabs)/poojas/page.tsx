import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PoojaBrowser } from "@/components/pooja/pooja-browser";
import { IconButton } from "@/components/ui/buttons";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchPackages, fetchTemples } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/poojas">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/poojas", {
    title: t("poojaTitle"),
    description: `${t("poojaSubtitle")}. ${t("mandirSubtitle")}`,
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const db = supabasePublic();
  const [packages, temples] = await Promise.all([
    fetchPackages(db),
    fetchTemples(db),
  ]);
  return (
    <Messages groups={["pooja", "mandir", "temple"]}>
      <TopBar
        title={t("poojaTitle")}
        showBack={false}
        actions={
          <IconButton
            icon="receipt_long_outlined"
            label={t("poojaMyBookings")}
            href="/pooja/bookings"
          />
        }
      />
      <PoojaBrowser packages={packages} temples={temples} />
    </Messages>
  );
}
