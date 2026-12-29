import { getTranslations } from "next-intl/server";

import { Messages } from "@/components/messages";
import { CartIconButton } from "@/components/store/cart-bar";
import { StoreBrowser } from "@/components/store/store-browser";
import { IconButton } from "@/components/ui/buttons";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchCategories, fetchProducts } from "@/lib/store";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/store">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/store", {
    title: t("storeTitle"),
    description: `${t("storeSubtitle")}. ${t("storeAuthentic")}.`,
  });
}

export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const db = supabasePublic();
  const [products, categories] = await Promise.all([
    fetchProducts(db),
    fetchCategories(db),
  ]);
  return (
    <Messages groups={["store"]}>
      <div className="page flex items-center pt-2 pb-2 md:pt-6">
        <div className="min-w-0 flex-1">
          <h1 className="t-screen-title text-text-primary">{t("storeTitle")}</h1>
          <p className="t-caption mt-0.5 text-text-secondary">
            {t("storeSubtitle")}
          </p>
        </div>
        <IconButton
          icon="receipt_long_outlined"
          label={t("storeMyOrders")}
          href="/store/orders"
          className="text-text-primary"
        />
        <CartIconButton />
      </div>
      <StoreBrowser products={products} categories={categories} />
    </Messages>
  );
}
