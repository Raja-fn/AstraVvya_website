import { useTranslations } from "next-intl";

import { MandirRail, PackageRail } from "@/components/pooja/cards";
import { PoojaCategoryGrid } from "@/components/pooja/category-grid";
import { ProductCard } from "@/components/store/product";
import { Avatar } from "@/components/ui/avatar";
import { AppCard } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { SectionHeader } from "@/components/ui/misc";
import { OrbitRings } from "@/components/ui/night-sky";
import { Link } from "@/i18n/navigation";
import type { CommunityPost } from "@/lib/community";
import type { PoojaPackage, Temple } from "@/lib/pooja";
import type { HomeOffer } from "@/lib/services";
import type { StoreProduct } from "@/lib/store";

/** Pooja and Community, side by side. */
export function PoojaCommunityRow() {
  const t = useTranslations();
  const tiles: { icon: IconName; title: string; body: string; tint: string; href: string }[] = [
    {
      icon: "temple_hindu_outlined",
      title: t("poojaTitle"),
      body: t("poojaSubtitle"),
      tint: "bg-tile-peach text-icon-gold",
      href: "/poojas",
    },
    {
      icon: "play_circle_outline",
      title: t("communityTitle"),
      body: t("communitySubtitle"),
      tint: "bg-tile-lilac text-icon-violet",
      href: "/community",
    },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {tiles.map((x) => (
        <AppCard key={x.href} href={x.href}>
          <span className={`grid size-10 place-items-center rounded-xl ${x.tint}`}>
            <Icon name={x.icon} />
          </span>
          <span className="t-card-title mt-2.5 block text-text-primary">
            {x.title}
          </span>
          <span className="t-caption-small mt-0.5 block text-text-secondary">
            {x.body}
          </span>
        </AppCard>
      ))}
    </div>
  );
}

/** The categories, then mandirs, temple poojas and the popular ones. */
export function HomePoojas({
  packages,
  temples,
}: {
  packages: PoojaPackage[];
  temples: Temple[];
}) {
  const t = useTranslations();
  const listed = new Set(temples.map((m) => m.slug));
  const atTemples = packages.filter(
    (p) => p.kind === "temple" && !(p.templeSlug && listed.has(p.templeSlug)),
  );
  const others = packages.filter((p) => p.kind !== "temple");
  return (
    <section className="space-y-7">
      <div>
        <SectionHeader
          eyebrow={t("poojaSubtitle")}
          title={t("poojaTitle")}
          href="/poojas"
        />
        <div className="mt-3">
          <PoojaCategoryGrid />
        </div>
      </div>
      <MandirRail temples={temples} packages={packages} />
      <PackageRail packages={atTemples.slice(0, 10)} />
      <PackageRail
        packages={others.slice(0, 10)}
        title={t("poojaPopular")}
        subtitle={t("poojaPopularBody")}
        href="/poojas"
      />
    </section>
  );
}

/** The newest pandit posts. Hidden when there are none. */
export function CommunityStrip({ posts }: { posts: CommunityPost[] }) {
  const t = useTranslations();
  if (!posts.length) return null;
  return (
    <section>
      <SectionHeader title={t("communityLatest")} href="/community" />
      <ul className="rail -mx-5 mt-2.5 gap-3 px-5 pt-1 pb-4 lg:mx-0 lg:px-0">
        {posts.slice(0, 8).map((p) => (
          <li key={p.id} className="w-60">
            <AppCard href="/community" padded={false} className="h-[132px] p-3">
              <span className="flex items-center gap-2">
                <Avatar src={p.authorPhotoUrl} size={28} />
                <span className="t-body-strong flex-1 truncate text-text-primary">
                  {p.authorName}
                </span>
                {p.mediaUrl && (
                  <Icon
                    name="perm_media_outlined"
                    size={16}
                    className="text-text-secondary"
                  />
                )}
              </span>
              <span className="t-caption mt-2 line-clamp-3 text-text-secondary">
                {p.body}
              </span>
            </AppCard>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OfferBanner({ offer }: { offer: HomeOffer }) {
  return (
    <Link
      href="/chat"
      className="pressable flex items-center gap-3 rounded-card border border-border bg-surface p-3.5 shadow-soft hover:shadow-card"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-control bg-accent-soft text-accent">
        <Icon name="card_giftcard_rounded" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="t-eyebrow block tracking-[1px] text-success">
          {offer.label}
        </span>
        <span className="t-card-title mt-0.5 block text-text-primary">
          {offer.title}
        </span>
      </span>
      <span className="t-button-small inline-flex h-[38px] shrink-0 items-center gap-1 rounded-pill bg-accent-gradient px-3.5 text-white shadow-soft">
        {offer.button}
        <Icon name="arrow_forward_rounded" size={15} />
      </span>
    </Link>
  );
}

/** Store products. Hidden until the store has some. */
export function StoreStrip({ products }: { products: StoreProduct[] }) {
  const t = useTranslations();
  if (!products.length) return null;
  return (
    <section>
      <SectionHeader
        eyebrow={t("homeShop")}
        title={t("homeStoreTitle")}
        subtitle={t("homeStoreSubtitle")}
        href="/store"
      />
      <ul className="rail -mx-5 mt-3 gap-3.5 px-5 pt-1 pb-6 lg:mx-0 lg:px-0">
        {products.slice(0, 8).map((p) => (
          <li key={p.id} className="w-40 md:w-52">
            <ProductCard p={p} mini />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Invites pandits and astrologers to apply to be listed. */
export function JoinAsPandit() {
  const t = useTranslations();
  return (
    <Link
      href="/profile/pandit"
      className="pressable relative flex items-center gap-3.5 overflow-hidden rounded-card bg-gold-gradient p-4 text-ink shadow-soft"
    >
      <OrbitRings
        size={150}
        opacity={0.25}
        className="absolute -top-10 -right-10 brightness-50"
      />
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-gold">
        <Icon name="temple_hindu_outlined" />
      </span>
      <span className="relative flex-1">
        <span className="t-card-title block">{t("joinPanditTitle")}</span>
        <span className="t-caption-small mt-0.5 block text-ink/80">
          {t("joinPanditBody")}
        </span>
      </span>
      <Icon name="arrow_forward_rounded" className="relative" />
    </Link>
  );
}

/** A floating button that opens the AI Astrologer. */
export function AskAiButton() {
  const t = useTranslations();
  return (
    <Link
      href="/ai-astrologer"
      aria-label={t("homeAskAi")}
      title={t("homeAskAi")}
      className="pressable fixed right-5 bottom-[116px] z-30 grid size-14 animate-fade-slide place-items-center rounded-full border-[3px] border-surface bg-accent-gradient text-white shadow-glow md:right-8 md:bottom-8"
    >
      <Icon name="auto_awesome_rounded" />
      <span
        aria-hidden
        className="absolute -top-1.5 -right-1.5 rounded-pill bg-ink px-[5px] py-px text-[9px] font-extrabold text-gold"
      >
        AI
      </span>
    </Link>
  );
}
