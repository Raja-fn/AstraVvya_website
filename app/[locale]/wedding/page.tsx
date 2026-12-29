import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { PackageCard } from "@/components/pooja/cards";
import { AppCard } from "@/components/ui/card";
import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchPackages } from "@/lib/pooja";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]/wedding">;

export async function generateMetadata(props: Props) {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/wedding", {
    title: t("serviceWedding"),
    description: `${t("weddingTitle")} ${t("weddingIntro")}`,
  });
}

/** Everything for a wedding in one place. */
export default async function Page(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const poojas = (await fetchPackages(supabasePublic()))
    .filter((p) => p.category === "wedding")
    .slice(0, 5);
  const steps = [
    ["favorite_outline", t("weddingMatching"), t("weddingMatchingBody"), "/matching"],
    ["event_available_outlined", t("weddingMuhurat"), t("weddingMuhuratBody"), "/muhurat?event=marriage"],
    ["temple_hindu_outlined", t("weddingRituals"), t("weddingRitualsBody"), "/pooja?category=wedding"],
    ["auto_stories_outlined", t("weddingReading"), t("weddingReadingBody"), "/kundli/reading/marriage"],
    ["chat_bubble_outline", t("weddingPandit"), t("weddingPanditBody"), "/chat"],
  ] as const;
  return (
    <>
      <TopBar title={t("serviceWedding")} />
      <div className="page pt-2 pb-16">
        <div className="flex items-center gap-3.5 rounded-card bg-header-gradient p-[18px] text-white shadow-card">
          <Icon name="diversity_1" size={40} className="text-gold" />
          <div>
            <h2 className="t-section">{t("weddingTitle")}</h2>
            <p className="t-caption mt-1 text-white/85">{t("weddingIntro")}</p>
          </div>
        </div>
        <ul className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {steps.map(([icon, title, body, href], i) => (
            <li key={href}>
              <Enter index={i} className="h-full">
                <AppCard href={href} className="flex! h-full items-center gap-3.5">
                  <span className="grid size-[46px] shrink-0 place-items-center rounded-control bg-tile-pink text-icon-rose">
                    <Icon name={icon} />
                  </span>
                  <span className="flex-1">
                    <span className="t-card-title block text-text-primary">{title}</span>
                    <span className="t-caption-small mt-0.5 block text-text-secondary">
                      {body}
                    </span>
                  </span>
                  <Icon name="chevron_right" className="text-text-secondary" />
                </AppCard>
              </Enter>
            </li>
          ))}
        </ul>
        {poojas.length > 0 && (
          <section className="mt-7">
            <h2 className="t-section mb-3 text-text-primary">{t("weddingRituals")}</h2>
            <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
              {poojas.map((p) => (
                <li key={p.id}>
                  <PackageCard p={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
