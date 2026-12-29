"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useState, type KeyboardEvent } from "react";

import { TextButton } from "@/components/ui/buttons";
import { AppTextField } from "@/components/ui/fields";
import { LoadingView } from "@/components/ui/states";
import { searchPlaces, type Place } from "@/lib/birth-profiles";
import { mapError, type AppError } from "@/lib/errors";
import { useErrorText } from "@/lib/use-messages";

type Result = { query: string; places?: Place[]; error?: AppError };

/** Search box with a list to pick from. Editing the text clears the pick. */
export function PlaceField({
  value,
  onChange,
  error,
  disabled,
}: {
  value: Place | null;
  onChange: (place: Place | null) => void;
  error?: string;
  disabled?: boolean;
}) {
  const t = useTranslations();
  const errorText = useErrorText();
  const listId = useId();
  const [text, setText] = useState(value?.label ?? "");
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [active, setActive] = useState(-1);
  const open = query.length >= 2 && !disabled;
  const current = result?.query === query ? result : null;
  const places = current?.places ?? [];

  useEffect(() => {
    if (query.length < 2) return;
    let old = false;
    // Waits briefly, so it only searches when typing pauses.
    const timer = setTimeout(() => {
      searchPlaces(query).then(
        (found) => !old && setResult({ query, places: found }),
        (e) => !old && setResult({ query, error: mapError(e) }),
      );
    }, 300);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [query, attempt]);

  const pick = (place: Place) => {
    setText(place.label);
    setQuery("");
    onChange(place);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") setQuery("");
    else if (e.key === "Enter") {
      e.preventDefault();
      const place = places[Math.max(active, 0)];
      if (place) pick(place);
    } else if (places.length && /^Arrow(Up|Down)$/.test(e.key)) {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + places.length) % places.length);
    }
  };

  return (
    <div>
      <AppTextField
        label={t("placeLabel")}
        placeholder={t("placeHint")}
        prefixIcon="search"
        value={text}
        error={error}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onKeyDown={onKeyDown}
        onChange={(e) => {
          setText(e.target.value);
          setQuery(e.target.value.trim());
          setActive(-1);
          if (value) onChange(null);
        }}
      />
      {open && (
        <div className="mt-1 overflow-hidden rounded-card border border-border bg-surface shadow-soft">
          {!current ? (
            <LoadingView />
          ) : current.error ? (
            <div className="flex items-center justify-between pl-3.5">
              <p role="alert" className="t-caption text-text-secondary">
                {errorText(current.error)}
              </p>
              <TextButton
                label={t("commonRetry")}
                onClick={() => {
                  setResult(null);
                  setAttempt(attempt + 1);
                }}
              />
            </div>
          ) : places.length === 0 ? (
            <p role="status" className="t-caption p-3.5 text-text-secondary">
              {t("placeNone")}
            </p>
          ) : (
            <ul
              id={listId}
              role="listbox"
              aria-label={t("placeLabel")}
              className="divide-y divide-divider"
            >
              {places.map((place, i) => (
                <li
                  key={`${place.label} ${place.lat} ${place.lng}`}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onClick={() => pick(place)}
                  className={`flex min-h-11 cursor-pointer items-center px-3.5 py-2.5 text-text-primary hover:bg-accent-tint ${i === active ? "bg-accent-tint" : ""}`}
                >
                  {place.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {/* The credit is required by the GeoNames licence. */}
      <p className="t-caption-small mt-1.5 text-text-secondary">
        {t("placeNearest")} {t("placeCredit")}
      </p>
    </div>
  );
}
