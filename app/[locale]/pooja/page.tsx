import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PoojaBrowser } from "@/components/pooja/pooja-browser";
import { IconButton } from "@/components/ui/buttons";
import { fetchAstrologers } from "@/lib/astrologers";
import { pageLocale, publicMeta } from "@/lib/page";
import { categoryOf, fetchPackages, fetchTemples } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/pooja">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  const category = categoryOf((await props.searchParams).category);
  // The same list as the Pooja tab, already filtered.
  return publicMeta(locale, "/poojas", {
    title: category ? t("poojaCategory", { category }) : t("poojaTitle"),
  });
}

/** Poojas of one category (?category=) or one pandit (?pandit=). */
export default async function Page(props: Props) {
  await pageLocale(props);
  const { pandit, category } = await props.searchParams;
  const t = await getTranslations();
  const db = supabasePublic();
  const [all, temples, astrologers] = await Promise.all([
    fetchPackages(db),
    fetchTemples(db),
    pandit ? fetchAstrologers(db) : [],
  ]);
  const name = astrologers.find((a) => a.id === pandit)?.name;
  return (
    <Messages groups={["pooja", "mandir", "temple"]}>
      <TopBar
        title={name ? t("poojaByPandit", { name }) : t("poojaTitle")}
        backTo="/poojas"
        actions={
          <IconButton
            icon="receipt_long_outlined"
            label={t("poojaMyBookings")}
            href="/pooja/bookings"
          />
        }
      />
      <PoojaBrowser
        key={`${pandit} ${category}`}
        packages={pandit ? all.filter((p) => p.astrologerId === pandit) : all}
        temples={temples}
        initialCategory={categoryOf(category)}
        onePandit={!!pandit}
      />
    </Messages>
  );
}
