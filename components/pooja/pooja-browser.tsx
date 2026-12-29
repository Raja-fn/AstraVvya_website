"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { AppChip } from "@/components/ui/chips";
import { Enter } from "@/components/ui/enter";
import { EmptyView } from "@/components/ui/states";
import {
  filterPackages,
  KIND_ICONS,
  KIND_LABELS,
  otherTemplePoojas,
  POOJA_KINDS,
  type PoojaCategory,
  type PoojaKind,
  type PoojaPackage,
  type Temple,
} from "@/lib/pooja";

import { MandirRail, PackageCard, PackageRail } from "./cards";
import { PoojaCategoryGrid } from "./category-grid";

/** Every approved package, filtered by what it's for and where it's done. */
export function PoojaBrowser({
  packages,
  temples,
  initialCategory = null,
  onePandit = false,
}: {
  packages: PoojaPackage[];
  temples: Temple[];
  initialCategory?: PoojaCategory | null;
  /** Only one pandit's poojas were asked for. */
  onePandit?: boolean;
}) {
  const t = useTranslations();
  const [category, setCategory] = useState(initialCategory);
  const [kind, setKind] = useState<PoojaKind | null>(null);
  const shown = filterPackages(packages, category, kind);
  const browsing = !category && !kind;
  return (
    <div className="page space-y-7 pt-2 pb-8">
      {!onePandit && (
        <>
          <PoojaCategoryGrid
            selected={category}
            onSelect={(c) => setCategory(c === category ? null : c)}
          />
          {(browsing || category === "temple") && (
            <MandirRail temples={temples} packages={packages} />
          )}
          {browsing && (
            <PackageRail packages={otherTemplePoojas(packages, temples)} />
          )}
        </>
      )}
      <section>
        <h2 className="t-section text-text-primary">
          {category ? t("poojaCategory", { category }) : t("poojaAllPoojas")}
        </h2>
        <div role="group" className="rail -mx-5 gap-2 px-5 py-3 md:mx-0 md:px-0">
          {[null, ...POOJA_KINDS].map((k) => (
            <AppChip
              key={k ?? "all"}
              label={k ? t(KIND_LABELS[k]) : t("poojaAll")}
              icon={k ? KIND_ICONS[k] : undefined}
              selected={kind === k}
              onClick={() => setKind(k)}
            />
          ))}
        </div>
        {shown.length ? (
          <ul className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((p, i) => (
              <li key={p.id}>
                <Enter index={i} className="h-full">
                  <PackageCard p={p} />
                </Enter>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyView
            title={t("poojaEmpty")}
            message={t("poojaEmptyBody")}
            actionLabel={onePandit ? t("poojaAllPandits") : undefined}
            actionHref="/poojas"
          />
        )}
      </section>
    </div>
  );
}
