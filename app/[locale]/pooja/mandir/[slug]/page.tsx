import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";

import { TopBar } from "@/components/layout/top-bar";
import { MandirImage, PackageCard, PhotoCredit } from "@/components/pooja/cards";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/misc";
import { EmptyView } from "@/components/ui/states";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchPackages, fetchTemples, packagesAt } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/pooja/mandir/[slug]">;

export const generateStaticParams = () => [];

const find = async (slug: string) =>
  (await fetchTemples(supabasePublic())).find((m) => m.slug === slug);

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const { slug } = await props.params;
  const t = await getTranslations();
  const m = await find(slug);
  if (!m) return { title: t("mandirNotFound"), robots: { index: false } };
  return publicMeta(locale, `/pooja/mandir/${slug}`, {
    title: `${m.name}, ${m.place}`,
    description: m.about || t("webDescMandir", { name: m.name, place: m.place }),
    image: m.imageUrl,
  });
}

/** One mandir: what it is, and the poojas to book there. */
export default async function Page(props: Props) {
  await pageLocale(props);
  const { slug } = await props.params;
  const t = await getTranslations();
  const temple = await find(slug);
  if (!temple) notFound();
  const here = packagesAt(slug, await fetchPackages(supabasePublic()));
  return (
    <div className="pb-16">
      <TopBar titleNode={<p className="t-app-bar flex-1 text-text-primary">{t("mandirTitle")}</p>} backTo="/poojas" />
      <div className="md:page md:pt-3">
        <MandirImage
          temple={temple}
          eager
          iconSize={72}
          sizes="(min-width: 1200px) 1160px, 100vw"
          className="h-[190px] md:h-[280px] md:rounded-card"
        />
      </div>
      <div className="page pt-5">
        <div className="lg:max-w-3xl">
          {temple.deity && <Pill icon="temple_hindu_outlined">{temple.deity}</Pill>}
          <h1 className="t-screen-title mt-2 text-text-primary">{temple.name}</h1>
          <p className="t-caption mt-1 flex items-center gap-1 text-text-secondary">
            <Icon name="place_outlined" size={16} />
            {temple.place}
          </p>
          {temple.about && (
            <section className="mt-5">
              <h2 className="t-section text-text-primary">{t("mandirAbout")}</h2>
              <p className="t-body mt-1.5 whitespace-pre-line">{temple.about}</p>
            </section>
          )}
        </div>
        <section className="mt-5">
          <h2 className="t-section text-text-primary">{t("mandirPoojas")}</h2>
          <p className="t-caption-small mt-1 mb-3 text-text-secondary lg:max-w-3xl">
            {t("mandirSevaNote")}
          </p>
          {here.length ? (
            <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {here.map((p, i) => (
                <li key={p.id}>
                  <Enter index={i} className="h-full">
                    <PackageCard p={p} />
                  </Enter>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyView title={t("mandirNoPoojas")} />
          )}
        </section>
        <PhotoCredit slug={temple.slug} imageUrl={temple.imageUrl} />
      </div>
    </div>
  );
}
