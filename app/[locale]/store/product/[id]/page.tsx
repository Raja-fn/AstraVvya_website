import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { BackButton } from "@/components/layout/back-button";
import { JsonLd } from "@/components/json-ld";
import { Messages } from "@/components/messages";
import { BuyBar } from "@/components/store/buy-bar";
import { CartIconButton } from "@/components/store/cart-bar";
import { ProductGallery } from "@/components/store/gallery";
import { DiscountBadge, PriceRow, RatingRow } from "@/components/store/product";
import { Icon } from "@/components/ui/icon";
import { formatMoney } from "@/lib/money";
import { pageLocale, publicMeta } from "@/lib/page";
import {
  fetchProducts,
  fetchShippingRule,
  inTheBox,
  productDetails,
  productTitle,
} from "@/lib/store";
import { productData } from "@/lib/structured-data";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/store/product/[id]">;

export const generateStaticParams = () => [];

const find = async (id: string) =>
  (await fetchProducts(supabasePublic())).find((p) => p.id === id);

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = await find(id);
  if (!p) return { title: t("storeProductMissing"), robots: { index: false } };
  return publicMeta(locale, `/store/product/${id}`, {
    title: productTitle(p, locale),
    description: productDetails(p, locale) || t("storeSubtitle"),
    image: p.imageUrls[0],
  });
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-6">
    <h2 className="t-section mb-2.5 text-[18px] text-text-primary">{title}</h2>
    {children}
  </section>
);

export default async function Page(props: Props) {
  const lang = await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = await find(id);
  if (!p) notFound();
  const shipping = await fetchShippingRule(supabasePublic());
  const saving = (p.mrpPaise ?? 0) - p.pricePaise;
  const included = inTheBox(p, lang);
  const about = productDetails(p, lang).trim();
  const promises = [
    [
      "local_shipping_outlined",
      t("storeFreeDeliveryFrom", { amount: formatMoney(shipping.freeFromPaise) }),
    ],
    ["verified_outlined", t("storeAuthentic")],
    ["lock_outline_rounded", t("storeSecurePay")],
  ] as const;
  const glass =
    "absolute z-10 bg-white/90 shadow-soft hover:bg-white md:static md:bg-transparent md:shadow-none";
  return (
    <Messages groups={["store"]}>
      <JsonLd data={productData(p, lang)} />
      <div className="relative pb-28 md:page md:pt-6 md:pb-16">
        <div className="md:mb-3 md:flex md:justify-between">
          <BackButton
            backTo="/store"
            className={`${glass} top-1.5 left-1.5 text-text-primary`}
          />
          <CartIconButton className={`${glass} top-1.5 right-1.5`} />
        </div>
        <div className="gap-10 md:grid md:grid-cols-2 md:items-start">
          <ProductGallery urls={p.imageUrls} name={productTitle(p, lang)} />
          <div className="px-5 pt-[18px] md:px-0 md:pt-0">
            <h1 className="t-screen-title mb-1.5 text-[22px] text-text-primary lg:text-[28px]">
              {productTitle(p, lang)}
            </h1>
            <RatingRow p={p} />
            <div className="mt-2.5 flex items-end justify-between gap-3">
              <PriceRow p={p} large />
              <DiscountBadge p={p} />
            </div>
            <p
              className={`t-caption-small mt-1 ${saving > 0 ? "font-semibold text-success" : "text-text-secondary"}`}
            >
              {saving > 0 && `${t("storeYouSave", { amount: formatMoney(saving) })} · `}
              {t("storeInclusive")}
            </p>
            <ul className="mt-5 space-y-2.5 rounded-card border border-border bg-surface p-3.5">
              {promises.map(([icon, text]) => (
                <li key={icon} className="t-caption flex items-center gap-2.5 text-text-primary">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                    <Icon name={icon} size={17} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
            <div className="md:mt-5">
              <BuyBar p={p} />
            </div>
            {included.length > 0 && (
              <Section title={t("storeInTheBox")}>
                <ul className="flex flex-wrap gap-2">
                  {included.map((item) => (
                    <li
                      key={item}
                      className="t-caption-small flex items-center gap-1.5 rounded-pill border border-accent-soft bg-accent-tint px-3 py-[7px] text-text-primary"
                    >
                      <Icon
                        name="check_circle_rounded"
                        size={15}
                        className="text-accent-light"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            {about && (
              <Section title={t("storeAbout")}>
                <p className="t-body whitespace-pre-line">{about}</p>
              </Section>
            )}
          </div>
        </div>
      </div>
    </Messages>
  );
}
