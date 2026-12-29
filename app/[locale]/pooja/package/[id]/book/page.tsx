import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { BookPooja } from "@/components/pooja/book-pooja";
import { istToday } from "@/lib/dates";
import { pageLocale, privateMeta } from "@/lib/page";
import { fetchPackage } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/pooja/package/[id]/book">;

export const generateStaticParams = () => [];
export const generateMetadata = privateMeta("poojaBookTitle");

export default async function Page(props: Props) {
  await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = /^[0-9a-f-]{36}$/i.test(id)
    ? await fetchPackage(supabasePublic(), id)
    : null;
  if (!p) notFound();
  return (
    <Messages groups={["pooja", "address", "checkout", "pay"]}>
      <TopBar title={t("poojaBookTitle")} backTo={`/pooja/package/${id}`} narrow />
      <BookPooja p={p} today={istToday()} />
    </Messages>
  );
}
