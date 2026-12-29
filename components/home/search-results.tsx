"use client";

import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { PanditPhoto } from "@/components/pandits/pandit-photo";
import { useAstrologers } from "@/components/pandits/use-astrologers";
import { AppCard } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { EmptyView, LoadingView } from "@/components/ui/states";
import { formatMoney } from "@/lib/money";
import { fetchPackages } from "@/lib/pooja";
import { searchMatches, SERVICES, SHORTCUTS } from "@/lib/services";
import { fetchProducts, productTitle } from "@/lib/store";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

import { ServicesGrid } from "./services";

const PER_SECTION = 4;

function Row({
  href,
  title,
  subtitle,
  children,
}: {
  href: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <li>
      <AppCard href={href} padded={false} className="flex items-center gap-3 p-2.5">
        {children}
        <span className="min-w-0 flex-1">
          <span className="t-card-title block truncate text-text-primary">
            {title}
          </span>
          {subtitle && (
            <span className="t-caption-small block truncate text-text-secondary">
              {subtitle}
            </span>
          )}
        </span>
        <Icon name="chevron_right" className="text-text-secondary" />
      </AppCard>
    </li>
  );
}

const IconBox = ({ name }: { name: IconName }) => (
  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tile-peach text-accent">
    <Icon name={name} />
  </span>
);

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const t = useTranslations();
  return count ? (
    <section>
      <h2 className="t-section text-text-primary">
        {count > PER_SECTION && title !== t("searchPages")
          ? t("searchMore", { section: title, count })
          : title}
      </h2>
      <ul className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">{children}</ul>
    </section>
  ) : null;
}

/** What Home's search finds: services, pandits, poojas, products and pages. */
export function HomeSearchResults({ query }: { query: string }) {
  const t = useTranslations();
  const lang = useLocale();
  const astrologers = useAstrologers();
  const packages = useQuery("public:packages", () => fetchPackages(supabase()));
  const products = useQuery("public:products", () => fetchProducts(supabase()));

  const services = SERVICES.filter((s) =>
    searchMatches(query, [t(s.label), ...s.keywords]),
  );
  const pages = SHORTCUTS.filter((s) => searchMatches(query, [t(s.label)]));
  const pandits = (astrologers.data ?? []).filter((a) =>
    searchMatches(query, [
      a.name,
      a.bio,
      ...a.skills,
      ...a.languages,
      ...a.languages.map((name) => t("languageName", { name })),
    ]),
  );
  const poojas = (packages.data ?? []).filter((p) =>
    searchMatches(query, [
      p.title, p.description, p.place, p.panditName, ...p.includes,
    ]),
  );
  const items = (products.data ?? []).filter((p) =>
    searchMatches(query, [
      p.name, p.nameHi, p.description, p.descriptionHi, ...p.includes,
    ]),
  );

  const loading =
    (!astrologers.data && astrologers.loading) ||
    (!packages.data && packages.loading) ||
    (!products.data && products.loading);
  const nothing = ![services, pages, pandits, poojas, items].some((l) => l.length);
  if (nothing) {
    return loading ? (
      <LoadingView />
    ) : (
      <AppCard>
        <EmptyView title={t("homeNoServices")} message={t("homeNoServicesBody")} />
      </AppCard>
    );
  }
  return (
    <div className="space-y-7">
      {services.length > 0 && <ServicesGrid services={services} />}
      <Section title={t("searchPandits")} count={pandits.length}>
        {pandits.slice(0, PER_SECTION).map((a) => (
          <Row
            key={a.id}
            href={`/pandit/${a.id}`}
            title={a.name}
            subtitle={a.skills
              .slice(0, 3)
              .map((name) => t("specialty", { name }))
              .join(", ")}
          >
            <PanditPhoto src={a.photoUrl} size={44} />
          </Row>
        ))}
      </Section>
      <Section title={t("searchPoojas")} count={poojas.length}>
        {poojas.slice(0, PER_SECTION).map((p) => (
          <Row
            key={p.id}
            href={`/pooja/package/${p.id}`}
            title={p.title}
            subtitle={[p.place, formatMoney(p.pricePaise)]
              .filter(Boolean)
              .join(" · ")}
          >
            <IconBox name="temple_hindu_outlined" />
          </Row>
        ))}
      </Section>
      <Section title={t("searchProducts")} count={items.length}>
        {items.slice(0, PER_SECTION).map((p) => (
          <Row
            key={p.id}
            href={`/store/product/${p.id}`}
            title={productTitle(p, lang)}
            subtitle={formatMoney(p.pricePaise)}
          >
            <IconBox name="shopping_bag_outlined" />
          </Row>
        ))}
      </Section>
      <Section title={t("searchPages")} count={pages.length}>
        {pages.map((p) => (
          <Row key={p.href} href={p.href} title={t(p.label)}>
            <IconBox name={p.icon} />
          </Row>
        ))}
      </Section>
    </div>
  );
}
