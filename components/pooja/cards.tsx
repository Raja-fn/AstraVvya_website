import { useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/misc";
import { Photo } from "@/components/ui/photo";
import { Link } from "@/i18n/navigation";
import { photoCredit } from "@/lib/mandir-photos";
import { formatMoney } from "@/lib/money";
import {
  KIND_ICONS,
  KIND_LABELS,
  packagesAt,
  type PoojaPackage,
  type Temple,
} from "@/lib/pooja";

/** A picture for a package, or a soft placeholder with the kind's icon. */
export function PackageImage({
  p,
  className,
  sizes,
  eager,
  iconSize = 42,
}: {
  p: PoojaPackage;
  className: string;
  sizes: string;
  eager?: boolean;
  iconSize?: number;
}) {
  return (
    <Photo src={p.imageUrl} sizes={sizes} eager={eager} className={className}>
      <div className="grid size-full place-items-center bg-gold-gradient text-ink/60">
        <Icon name={KIND_ICONS[p.kind]} size={iconSize} />
      </div>
    </Photo>
  );
}

/** A mandir's photo, or a night-sky card with a temple when there's none. */
export function MandirImage({
  temple,
  className,
  sizes,
  eager,
  iconSize = 42,
}: {
  temple: Temple;
  className: string;
  sizes: string;
  eager?: boolean;
  iconSize?: number;
}) {
  return (
    <Photo src={temple.imageUrl} sizes={sizes} eager={eager} className={className}>
      <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-night-card text-gold">
        <Icon name="temple_hindu" size={iconSize} />
        {temple.deity && (
          <span className="t-caption-small max-w-full truncate px-3 text-gold/85">
            {temple.deity}
          </span>
        )}
      </div>
    </Photo>
  );
}

/** Who took one of our mandir photos. Nothing for any other picture. */
export function PhotoCredit({ slug, imageUrl }: { slug: string | null; imageUrl: string | null }) {
  const t = useTranslations();
  const credit = photoCredit(slug, imageUrl);
  if (!credit) return null;
  return (
    <p className="t-caption-small mt-5 text-text-secondary">
      <a href={credit.url} target="_blank" rel="noreferrer" className="underline">
        {t("webPhotoCredit", { author: credit.author, licence: credit.licence })}
      </a>
    </p>
  );
}

export function PackagePills({ p }: { p: PoojaPackage }) {
  const t = useTranslations();
  return (
    <div className="flex flex-wrap gap-1.5">
      <Pill icon={KIND_ICONS[p.kind]}>{t(KIND_LABELS[p.kind])}</Pill>
      <Pill icon="schedule" tone="muted">
        {t("poojaMinutes", { count: p.durationMinutes })}
      </Pill>
    </div>
  );
}

const CARD =
  "pressable flex h-full flex-col overflow-hidden rounded-card border bg-surface shadow-soft transition-shadow hover:shadow-card";

/** A package in the list people browse. */
export function PackageCard({ p }: { p: PoojaPackage }) {
  const t = useTranslations();
  return (
    <Link href={`/pooja/package/${p.id}`} className={`${CARD} border-border`}>
      <PackageImage
        p={p}
        className="h-[120px] md:h-40"
        sizes="(min-width: 1024px) 380px, (min-width: 768px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col p-4">
        <PackagePills p={p} />
        <h3 className="t-card-title mt-2 text-text-primary">{p.title}</h3>
        {p.place && (
          <p className="t-caption mt-0.5 text-text-secondary">{p.place}</p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <span className="t-caption-small truncate text-text-secondary">
            {!p.astrologerId
              ? t("templeSevaBy")
              : p.panditName && t("poojaBy", { name: p.panditName })}
          </span>
          <span className="t-price text-accent">{formatMoney(p.pricePaise)}</span>
        </div>
      </div>
    </Link>
  );
}

const RAIL =
  "rail -mx-5 mt-2.5 scroll-px-5 gap-3 px-5 pt-1 pb-4 lg:mx-0 lg:scroll-px-0 lg:px-0";

/** Poojas as a sideways row of cards. */
export function PackageRail({
  packages,
  title,
  subtitle,
  href,
}: {
  packages: PoojaPackage[];
  title?: string;
  subtitle?: string;
  href?: string;
}) {
  const t = useTranslations();
  if (!packages.length) return null;
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h2 className="t-section text-text-primary">
          {title ?? t("poojaTempleTitle")}
        </h2>
        {href && (
          <Link
            href={href}
            className="t-button-small -my-2 inline-flex min-h-11 shrink-0 items-center text-accent hover:underline"
          >
            {t("poojaAllPoojas")}
          </Link>
        )}
      </div>
      <p className="t-caption-small mt-1 text-text-secondary">
        {subtitle ?? t("poojaTempleBody")}
      </p>
      <ul className={RAIL}>
        {packages.map((p) => (
          <li key={p.id} className="w-[220px] md:w-[260px]">
            <Link
              href={`/pooja/package/${p.id}`}
              className={`${CARD} border-gold-soft`}
            >
              <PackageImage p={p} className="h-[110px] md:h-[140px]" sizes="260px" />
              <div className="p-2.5">
                <h3 className="t-card-title truncate text-text-primary">
                  {p.title}
                </h3>
                {p.place && (
                  <p className="t-caption-small truncate text-text-secondary">
                    {p.place}
                  </p>
                )}
                <p className="t-body-strong mt-1 text-accent">
                  {formatMoney(p.pricePaise)}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Famous mandirs. Those without any pooja yet are left out. */
export function MandirRail({
  temples,
  packages,
}: {
  temples: Temple[];
  packages: PoojaPackage[];
}) {
  const t = useTranslations();
  const shown = temples.flatMap((m) => {
    const cheapest = packagesAt(m.slug, packages)[0];
    return cheapest ? [{ m, from: cheapest.pricePaise }] : [];
  });
  if (!shown.length) return null;
  return (
    <section>
      <h2 className="t-section text-text-primary">{t("mandirTitle")}</h2>
      <p className="t-caption-small mt-1 text-text-secondary">
        {t("mandirSubtitle")}
      </p>
      <ul className={RAIL}>
        {shown.map(({ m, from }) => (
          <li key={m.slug} className="w-[200px] md:w-[240px]">
            <Link
              href={`/pooja/mandir/${m.slug}`}
              className={`${CARD} border-gold-soft`}
            >
              <MandirImage temple={m} className="h-[110px] md:h-[140px]" sizes="240px" />
              <div className="p-2.5">
                <h3 className="t-card-title truncate text-text-primary">
                  {m.name}
                </h3>
                <p className="t-caption-small truncate text-text-secondary">
                  {m.place}
                </p>
                <p className="t-body-strong mt-1 text-accent">
                  {t("mandirFrom", { price: formatMoney(from) })}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
