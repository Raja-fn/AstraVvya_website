"use client";

import { useLocale, useTranslations } from "next-intl";

import { Photo } from "@/components/ui/photo";
import { inHindi, initials, type AiPersona } from "@/lib/ai";

/** A round photo, or initials on gold when there's no photo. */
export function PersonaAvatar({ persona, size = 48 }: { persona: AiPersona; size?: number }) {
  return (
    <span
      aria-hidden
      className="block shrink-0 overflow-hidden rounded-full bg-gold-gradient"
      style={{ width: size, height: size }}
    >
      <Photo src={persona.photoUrl} sizes={`${size}px`} className="size-full">
        <span
          className="grid size-full place-items-center font-bold text-ink"
          style={{ fontSize: size * 0.36 }}
        >
          {initials(persona.name)}
        </span>
      </Photo>
    </span>
  );
}

/** A sideways row of AI astrologers; each keeps its own conversation. */
export function PersonaPicker({
  personas,
  selected,
  busy,
  onChoose,
}: {
  personas: AiPersona[];
  selected: AiPersona | null;
  /** While a question is being answered, the choice stays put. */
  busy: boolean;
  onChoose: (id: string) => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  return (
    <section className="border-y border-divider bg-surface py-2.5">
      <h2
        id="choose-persona"
        className="t-caption-small mx-auto max-w-[860px] px-5 font-semibold text-text-secondary"
      >
        {t("aiChoose")}
      </h2>
      <div
        role="group"
        aria-labelledby="choose-persona"
        className="rail mx-auto mt-2 max-w-[860px] gap-2.5 px-5 py-0.5"
      >
        {personas.map((p) => {
          const on = p.id === selected?.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              disabled={busy && !on}
              onClick={() => onChoose(p.id)}
              className={`flex w-28 flex-col items-center rounded-card p-2 text-center transition-colors disabled:opacity-60 ${on ? "bg-accent-soft ring-2 ring-accent" : "bg-surface ring-1 ring-border"}`}
            >
              <PersonaAvatar persona={p} size={44} />
              <span className="t-caption-small mt-1.5 w-full truncate font-bold text-text-primary">
                {inHindi(p.nameHi, p.name, lang)}
              </span>
              <span className="line-clamp-2 text-[11px] leading-tight text-text-secondary">
                {inHindi(p.specialtyHi, p.specialty, lang)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
