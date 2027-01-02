import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ActionBar } from "@/components/layout/action-bar";
import { TopBar } from "@/components/layout/top-bar";
import { PackageImage, PackagePills, PhotoCredit } from "@/components/pooja/cards";
import { Avatar } from "@/components/ui/avatar";
import { PrimaryButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { PaymentPlan } from "@/components/pooja/payment-plan";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchPackage } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/pooja/package/[id]">;

export const generateStaticParams = () => [];

const find = cache(async (id: string) =>
  /^[0-9a-f-]{36}$/i.test(id) ? fetchPackage(supabasePublic(), id) : null,
);

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = await find(id);
  if (!p) return { title: t("poojaNotFound"), robots: { index: false } };
  return publicMeta(locale, `/pooja/package/${id}`, {
    title: p.title,
    description: p.description || [p.place, t("poojaTempleBody")].filter(Boolean).join(". "),
    image: p.imageUrl,
  });
}

/** One package in full, with a button to book it. */
export default async function Page(props: Props) {
  await pageLocale(props);
  const { id } = await props.params;
  const t = await getTranslations();
  const p = await find(id);
  if (!p) notFound();
  return (
    <div className="pb-28 md:pb-16">
      <TopBar titleNode={<p className="t-app-bar flex-1 text-text-primary">{t("poojaTitle")}</p>} backTo="/poojas" />
      <div className="gap-8 md:page md:grid md:grid-cols-[1.1fr_1fr] md:items-start md:pt-3">
        <PackageImage
          p={p}
          eager
          iconSize={72}
          sizes="(min-width: 768px) 600px, 100vw"
          className="h-[200px] md:h-[380px] md:rounded-card"
        />
        <div className="px-5 pt-5 md:px-0 md:pt-0">
          <PackagePills p={p} />
          <h1 className="t-screen-title mt-2.5 text-text-primary">{p.title}</h1>
          {p.place && (
            <p className="t-caption mt-1 flex items-center gap-1 text-text-secondary">
              <Icon name="place_outlined" size={16} />
              {p.templeSlug ? (
                <Link
                  href={`/pooja/mandir/${p.templeSlug}`}
                  className="py-1 text-accent underline"
                >
                  {p.place}
                </Link>
              ) : (
                p.place
              )}
            </p>
          )}
          {!p.astrologerId ? (
            <div className="mt-4 flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <Icon name="verified" size={20} />
              </span>
              <div>
                <p className="t-body-strong text-text-primary">{t("templeSevaBy")}</p>
                <p className="t-caption-small text-text-secondary">
                  {t("mandirSevaNote")}
                </p>
              </div>
            </div>
          ) : (
            p.panditName && (
              <Link
                href={`/pandit/${p.astrologerId}`}
                className="mt-3 flex min-h-11 items-center gap-2.5 rounded-control hover:bg-accent-tint"
              >
                <Avatar src={p.panditPhotoUrl} size={36} />
                <span className="t-body-strong flex-1 text-text-primary">
                  {t("poojaBy", { name: p.panditName })}
                </span>
                <Icon name="chevron_right" className="text-text-tertiary" />
              </Link>
            )
          )}
          {p.description && (
            <section className="mt-5">
              <h2 className="t-section text-text-primary">{t("poojaAbout")}</h2>
              <p className="t-body mt-1.5 whitespace-pre-line">{p.description}</p>
            </section>
          )}
          {p.includes.length > 0 && (
            <section className="mt-5">
              <h2 className="t-section text-text-primary">{t("poojaIncludes")}</h2>
              <ul className="mt-2 space-y-1.5">
                {p.includes.map((item) => (
                  <li key={item} className="t-body flex gap-2">
                    <Icon
                      name="check_circle_outline"
                      size={18}
                      className="mt-0.5 text-success"
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <PhotoCredit slug={p.templeSlug} imageUrl={p.imageUrl} />
          {p.advancePaise < p.pricePaise && (
            <div className="mt-5">
              <PaymentPlan now={p.advancePaise} later={p.pricePaise - p.advancePaise} />
            </div>
          )}
          <div className="md:mt-6">
            <ActionBar>
              <p className="t-price pr-2 text-[22px] text-accent">
                {formatMoney(p.pricePaise)}
              </p>
              <PrimaryButton
                label={t("poojaBookNow")}
                href={`/pooja/package/${p.id}/book`}
              />
            </ActionBar>
          </div>
        </div>
      </div>
    </div>
  );
}
