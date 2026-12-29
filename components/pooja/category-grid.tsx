import { useTranslations } from "next-intl";

import { Icon } from "@/components/ui/icon";
import { Link } from "@/i18n/navigation";
import {
  CATEGORY_ICONS,
  POOJA_CATEGORIES,
  type PoojaCategory,
} from "@/lib/pooja";

/** The categories as tiles: links, or buttons when [onSelect] is given. */
export function PoojaCategoryGrid({
  selected = null,
  onSelect,
}: {
  selected?: PoojaCategory | null;
  onSelect?: (category: PoojaCategory) => void;
}) {
  const t = useTranslations();
  return (
    <ul className="grid grid-cols-4 gap-x-2 gap-y-2.5 md:grid-cols-7">
      {POOJA_CATEGORIES.map((c) => {
        const on = c === selected;
        const look =
          "pressable flex w-full flex-col items-center gap-1.5 rounded-control py-1";
        const content = (
          <>
            <span
              className={`grid size-14 place-items-center rounded-card shadow-soft transition-colors ${on ? "bg-accent text-white" : "bg-tile-peach text-accent"}`}
            >
              <Icon name={CATEGORY_ICONS[c]} />
            </span>
            <span className="t-caption-small text-center font-medium text-text-primary">
              {t("poojaCategory", { category: c })}
            </span>
          </>
        );
        return (
          <li key={c}>
            {onSelect ? (
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onSelect(c)}
                className={look}
              >
                {content}
              </button>
            ) : (
              <Link href={`/pooja?category=${c}`} className={look}>
                {content}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
