import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { TopBar } from "@/components/layout/top-bar";
import { EmptyView } from "@/components/ui/states";
import { pageLocale } from "@/lib/page";
import { isUpcoming } from "@/lib/upcoming";

type Props = PageProps<"/[locale]/[...rest]">;

export const metadata = { robots: { index: false } };

/** Pages built in a later phase say so; anything else isn't found. */
export default async function Page(props: Props) {
  await pageLocale(props);
  if (!isUpcoming((await props.params).rest.join("/"))) notFound();
  const t = await getTranslations();
  return (
    <>
      <TopBar />
      <EmptyView title={t("homeComingSoon")} />
    </>
  );
}
