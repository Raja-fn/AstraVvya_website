"use client";

import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";

import { Icon } from "@/components/ui/icon";
import type { BirthProfile } from "@/lib/birth-profiles";
import { formatDob } from "@/lib/dates";

const ROW =
  "flex min-h-14 w-full items-center gap-3 rounded-control px-3 py-2 text-left hover:bg-accent-tint";

/** Saved people to choose from, and a way to add another. */
export function PersonList({
  people,
  selectedId,
  problemWith,
  onPick,
  addLabel,
  addNext,
  onAdd,
}: {
  people: BirthProfile[];
  selectedId?: string;
  /** Why someone can't be picked, or null. */
  problemWith?: (p: BirthProfile) => string | null;
  onPick: (p: BirthProfile) => void;
  addLabel: string;
  /** The page to come back to after adding someone. */
  addNext: string;
  onAdd: () => void;
}) {
  const lang = useLocale();
  const router = useRouter();
  return (
    <div className="-mx-3">
      <ul>
        {people.map((p) => {
          const problem = problemWith?.(p) ?? null;
          const on = p.id === selectedId;
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={problem !== null}
                aria-pressed={on}
                onClick={() => onPick(p)}
                className={`${ROW} disabled:hover:bg-transparent`}
              >
                <span className="min-w-0 flex-1">
                  <span
                    className={`t-card-title block truncate ${problem ? "text-text-tertiary" : "text-text-primary"}`}
                  >
                    {p.name}
                  </span>
                  <span className="t-caption-small block text-text-secondary">
                    {problem ?? `${formatDob(p.dob, lang)} · ${p.placeName}`}
                  </span>
                </span>
                {on && <Icon name="check" className="text-accent" />}
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => {
          onAdd();
          router.push(`/birth-profiles/new?next=${encodeURIComponent(addNext)}`);
        }}
        className={`${ROW} t-card-title mt-1 border-t border-divider text-accent`}
      >
        <Icon name="add" />
        {addLabel}
      </button>
    </div>
  );
}
