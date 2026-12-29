import { useLocale, useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { Photo } from "@/components/ui/photo";
import { Link } from "@/i18n/navigation";
import { formatMoney } from "@/lib/money";
import { discountPercent, productTitle, type StoreProduct } from "@/lib/store";

import { CartStepper } from "./cart-stepper";

export function ProductImage({
  src,
  alt,
  sizes,
  className,
  eager,
}: {
  src: string | null | undefined;
  alt?: string;
  sizes: string;
  className: string;
  eager?: boolean;
}) {
  return (
    <Photo
      src={src ?? null}
      alt={alt}
      sizes={sizes}
      className={className}
      eager={eager}
    >
      <div className="grid size-full place-items-center bg-accent-tint text-accent-light">
        <Icon name="local_florist_outlined" size={40} />
      </div>
    </Photo>
  );
}

export function DiscountBadge({ p }: { p: StoreProduct }) {
  const t = useTranslations();
  const percent = discountPercent(p);
  return percent > 0 ? (
    <span className="rounded-pill bg-[#c62828] px-2.5 py-1 text-[11px] leading-tight font-extrabold text-white shadow-soft">
      {t("storeDiscount", { percent })}
    </span>
  ) : null;
}

/** ₹999 ₹1,249 (struck out) */
export function PriceRow({
  p,
  large = false,
}: {
  p: StoreProduct;
  large?: boolean;
}) {
  return (
    <p className="flex flex-wrap items-end gap-x-1.5">
      <span
        className={`t-price text-text-primary ${large ? "text-[26px]" : "text-[17px]"}`}
      >
        {formatMoney(p.pricePaise)}
      </span>
      {discountPercent(p) > 0 && (
        <s
          className={`text-text-secondary ${large ? "text-[15px]" : "text-[12px]"}`}
        >
          {formatMoney(p.mrpPaise!)}
        </s>
      )}
    </p>
  );
}

export function RatingRow({ p }: { p: StoreProduct }) {
  const t = useTranslations();
  return p.ratingCount ? (
    <p className="t-caption-small flex items-center gap-[3px] text-text-secondary">
      <Icon name="star_rounded" size={16} className="text-busy" />
      <b className="text-text-primary">{p.ratingAvg.toFixed(1)}</b>
      {t("storeRatingCount", { count: p.ratingCount })}
    </p>
  ) : null;
}

export function ProductCard({
  p,
  mini = false,
}: {
  p: StoreProduct;
  mini?: boolean;
}) {
  const lang = useLocale();
  // The small ones sit under a section title.
  const Heading = mini ? "h3" : "h2";
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-card bg-surface shadow-card">
      <ProductImage
        src={p.imageUrls[0]}
        sizes={
          mini ? "200px" : "(min-width: 1024px) 280px, (min-width: 768px) 33vw, 50vw"
        }
        className="aspect-[1/0.92]"
      />
      <div className="absolute top-2 left-2">
        <DiscountBadge p={p} />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3 pt-2.5">
        <Heading
          className={`t-card-title line-clamp-2 text-text-primary ${mini ? "text-[13px]" : "text-[14px]"}`}
        >
          <Link
            href={`/store/product/${p.id}`}
            className="after:absolute after:inset-0 after:rounded-card"
          >
            {productTitle(p, lang)}
          </Link>
        </Heading>
        {!mini && <RatingRow p={p} />}
        <div className="mt-auto flex items-end justify-between gap-1">
          <PriceRow p={p} />
          <CartStepper p={p} />
        </div>
      </div>
    </article>
  );
}
