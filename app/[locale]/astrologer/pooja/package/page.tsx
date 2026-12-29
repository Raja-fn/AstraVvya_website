import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { PackageForm } from "@/components/pandit-area/package-form";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("packageFormNew");

export default async function Page(props: PageProps<"/[locale]/astrologer/pooja/package">) {
  await pageLocale(props);
  const t = await getTranslations();
  const { id } = await props.searchParams;
  const editing = typeof id === "string" ? id : null;
  return (
    <Messages groups={["package", "pooja", "communityVideoError", "mediaTooBig"]}>
      <TopBar
        narrow
        backTo="/astrologer/pooja"
        title={t(editing ? "packageFormEdit" : "packageFormNew")}
      />
      <div className="page-narrow pt-2 pb-16">
        <PackageForm key={editing} id={editing} />
      </div>
    </Messages>
  );
}
