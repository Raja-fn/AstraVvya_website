import { getTranslations } from "next-intl/server";

import { HomeShell } from "@/components/home/home-shell";
import { TodayHoroscope, TopAstrologers } from "@/components/home/live-sections";
import {
  AskAiButton,
  CommunityStrip,
  HomePoojas,
  JoinAsPandit,
  OfferBanner,
  PoojaCommunityRow,
  StoreStrip,
} from "@/components/home/sections";
import { ServicesBento } from "@/components/home/services";
import { JsonLd } from "@/components/json-ld";
import { LiveNowStrip } from "@/components/live/live-cards";
import { Messages } from "@/components/messages";
import { SectionHeader } from "@/components/ui/misc";
import { fetchAppConfig } from "@/lib/app-config";
import { fetchAstrologers } from "@/lib/astrologers";
import { fetchFeed } from "@/lib/community";
import { istToday } from "@/lib/dates";
import { fetchLives } from "@/lib/lives";
import { pageLocale, publicMeta } from "@/lib/page";
import { fetchPackages, fetchTemples } from "@/lib/pooja";
import { homeOffer } from "@/lib/services";
import { fetchProducts } from "@/lib/store";
import { organization } from "@/lib/structured-data";
import { supabasePublic } from "@/lib/supabase/server";

type Props = PageProps<"/[locale]">;

export async function generateMetadata({ params }: Props) {
  return publicMeta((await params).locale, "/");
}

/** One part that can't load is left out; the rest of Home still shows. */
const optional = <T,>(load: Promise<T>, fallback: T): Promise<T> =>
  load.catch((e) => {
    console.error("Home:", e);
    return fallback;
  });

export default async function HomePage(props: Props) {
  await pageLocale(props);
  const t = await getTranslations();
  const db = supabasePublic();
  const [config, astrologers, packages, temples, products, posts, lives] =
    await Promise.all([
      optional(fetchAppConfig(db, ["home_offer", "free_chat_minutes"]), {}),
      optional(fetchAstrologers(db), undefined),
      optional(fetchPackages(db), []),
      optional(fetchTemples(db), []),
      optional(fetchProducts(db), []),
      optional(fetchFeed(db), []),
      optional(fetchLives(db), []),
    ]);
  const offer = homeOffer(config);
  return (
    <Messages
      groups={[
        "home", "service", "services", "search", "live", "horoscope", "sign",
        "astro", "pandit", "specialty", "premium", "store",
      ]}
    >
      <JsonLd data={organization()} />
      <HomeShell title={t("webTitle")}>
        <div className="space-y-7 md:space-y-10">
          <ServicesBento />
          <LiveNowStrip initial={lives} />
          <PoojaCommunityRow />
          <HomePoojas packages={packages} temples={temples} />
          <CommunityStrip posts={posts} />
          {offer && <OfferBanner offer={offer} />}
          <section>
            <SectionHeader
              eyebrow={t("homeForYourSign")}
              title={t("homeTodaysHoroscope")}
              className="mb-3.5"
            />
            <TodayHoroscope today={istToday()} />
          </section>
          <section>
            <SectionHeader
              eyebrow={t("homeOnlineNow")}
              title={t("homeTalkToAstrologer")}
              subtitle={t("homeVerifiedExperts")}
              href="/chat"
              className="mb-3.5"
            />
            <TopAstrologers initial={astrologers} />
          </section>
          <StoreStrip products={products} />
          <JoinAsPandit />
        </div>
      </HomeShell>
      <AskAiButton />
    </Messages>
  );
}
