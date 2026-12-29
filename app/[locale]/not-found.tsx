import { getTranslations } from "next-intl/server";

import { EmptyView } from "@/components/ui/states";

export default async function NotFound() {
  const t = await getTranslations();
  return (
    <div className="page py-16">
      <EmptyView
        heading="h1"
        title={t("webNotFoundTitle")}
        message={t("webNotFoundBody")}
        actionLabel={t("webGoHome")}
        actionHref="/"
      />
    </div>
  );
}
