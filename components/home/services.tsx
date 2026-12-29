import { useTranslations } from "next-intl";
import Image from "next/image";

import { Enter } from "@/components/ui/enter";
import { Icon } from "@/components/ui/icon";
import { OrbitRings, StarField } from "@/components/ui/night-sky";
import { Link } from "@/i18n/navigation";
import { SERVICES, type Service } from "@/lib/services";

function Art({ s, size, icon = 28 }: { s: Service; size: number; icon?: number }) {
  return s.image ? (
    <Image src={`/images/${s.image}.png`} alt="" width={size} height={size} className="size-full object-contain" />
  ) : (
    <Icon name={s.icon} size={icon} />
  );
}

/** Four services per row. */
export function ServicesGrid({ services }: { services: readonly Service[] }) {
  const t = useTranslations();
  return (
    <ul className="grid grid-cols-4 gap-x-1 md:grid-cols-8">
      {services.map((s) => (
        <li key={s.name}>
          <Link
            href={s.href}
            className="pressable flex flex-col items-center rounded-card px-0.5 py-2"
          >
            <span
              className={`grid size-16 place-items-center rounded-card border-2 border-surface p-2 shadow-soft ${s.tint}`}
            >
              <Art s={s} size={48} />
            </span>
            <span className="t-caption-small mt-2 text-center font-medium text-text-primary">
              {t(s.label)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const pick = (name: Service["name"]) => SERVICES.find((s) => s.name === name)!;
const ORBIT = (
  ["aiAstrologer", "horoscope", "panchang", "muhurat", "numerology"] as const
).map(pick);

/**
 * Home's services as a bento: a large Kundli tile with Matching and Wedding
 * beside it, then the rest as a row of round "planets".
 */
export function ServicesBento() {
  const t = useTranslations();
  return (
    <div className="lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-8">
      <div className="flex h-44 gap-3 md:h-52">
        <Link
          href="/kundli"
          className="pressable relative flex min-w-0 flex-[11] flex-col items-start overflow-hidden rounded-[22px] bg-header-gradient p-3.5 text-white shadow-card md:p-5"
        >
          <StarField />
          <OrbitRings size={140} opacity={0.5} className="absolute -top-7 -right-8 md:size-48" />
          <span className="relative grid size-11 place-items-center rounded-control border border-gold-soft bg-white/10 p-1.5">
            <Art s={pick("kundli")} size={32} />
          </span>
          <span className="relative mt-auto font-serif text-[19px] leading-tight font-semibold md:text-[24px]">
            {t("serviceKundli")}
          </span>
          <span className="t-caption-small relative mt-1 line-clamp-2 text-white/80">
            {t("homeBentoKundliBody")}
          </span>
          <span className="relative mt-2 grid size-[30px] place-items-center rounded-full bg-gold-gradient text-ink">
            <Icon name="arrow_forward_rounded" size={16} />
          </span>
        </Link>
        <div className="flex min-w-0 flex-[9] flex-col gap-3">
          {[pick("matching"), pick("wedding")].map((s) => (
            <Link
              key={s.name}
              href={s.href}
              className={`pressable flex flex-1 items-center gap-2 rounded-[20px] border-2 border-surface px-2.5 shadow-soft md:gap-4 md:px-5 ${s.tint}`}
            >
              <span className="grid size-10 shrink-0 place-items-center md:size-12">
                <Art s={s} size={48} icon={24} />
              </span>
              <span className="t-body-strong text-[13.5px] leading-tight text-text-primary md:text-[15px]">
                {t(s.label)}
              </span>
            </Link>
          ))}
        </div>
      </div>
      <ul className="mt-[18px] flex lg:mt-0">
        {ORBIT.map((s, i) => (
          <li key={s.name} className="min-w-0 flex-1">
            <Enter index={i}>
              <Link
                href={s.href}
                className="pressable flex flex-col items-center gap-1.5 rounded-control px-0.5 py-1"
              >
                <span className="rounded-full border-[1.2px] border-gold-deep p-[3px]">
                  <span
                    className={`grid size-[50px] place-items-center rounded-full p-[9px] md:size-16 md:p-3 ${s.tint}`}
                  >
                    <Art s={s} size={40} icon={22} />
                  </span>
                </span>
                <span className="max-w-full text-center text-[11.5px] leading-tight font-semibold text-text-primary md:text-[13px]">
                  {t(s.label)}
                </span>
              </Link>
            </Enter>
          </li>
        ))}
      </ul>
    </div>
  );
}
