import { getTranslations } from "next-intl/server";

import { PrimaryButton, SecondaryButton } from "@/components/ui/buttons";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("orderPlacedTitle");

export default async function Page(props: PageProps<"/[locale]/store/order-placed">) {
  await pageLocale(props);
  const t = await getTranslations();
  return (
    <div className="page-narrow flex min-h-[80dvh] flex-col items-center justify-center py-10 text-center">
      <span className="grid size-[150px] animate-bump place-items-center rounded-full bg-success-soft">
        <span className="grid size-[90px] place-items-center rounded-full bg-success text-white">
          <Icon name="check_rounded" size={52} />
        </span>
      </span>
      <Enter index={2}>
        <h1 className="t-screen-title mt-7 text-text-primary">{t("orderPlacedTitle")}</h1>
        <p className="t-body mt-2.5 text-text-body">{t("webOrderPlacedBody")}</p>
      </Enter>
      <Enter index={4} className="mt-10 w-full max-w-sm space-y-2.5">
        <PrimaryButton
          label={t("orderViewOrders")}
          trailingIcon="arrow_forward_rounded"
          href="/store/orders"
        />
        <SecondaryButton label={t("orderKeepShopping")} href="/store" />
      </Enter>
    </div>
  );
}
