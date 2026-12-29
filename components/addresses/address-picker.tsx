"use client";

import { useState } from "react";

import { useUserId } from "@/components/session/session-provider";
import { SecondaryButton } from "@/components/ui/buttons";
import { Icon } from "@/components/ui/icon";
import { QueryView, Shimmer } from "@/components/ui/states";
import { addressLine, fetchAddresses, type Address } from "@/lib/addresses";
import { supabase } from "@/lib/supabase/client";
import { setQuery, useQuery } from "@/lib/use-query";

import { AddressSheet } from "./address-sheet";

/** The user's addresses and the chosen one: the newest until they pick. */
export function useAddresses(wanted = true) {
  const userId = useUserId();
  const key = wanted && userId ? `addresses:${userId}` : null;
  const query = useQuery(key, () => fetchAddresses(supabase()));
  const [id, setId] = useState<string | null>(null);
  return {
    query,
    chosen: query.data?.find((a) => a.id === id) ?? query.data?.[0] ?? null,
    choose: setId,
    added(a: Address) {
      if (key) setQuery<Address[]>(key, (old) => [a, ...(old ?? [])]);
      setId(a.id);
    },
  };
}

export function AddressPicker({
  addresses,
  label,
  addLabel,
  emptyNote,
  disabled = false,
}: {
  addresses: ReturnType<typeof useAddresses>;
  label: string;
  addLabel: string;
  emptyNote?: string;
  disabled?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const { query, chosen, choose, added } = addresses;
  return (
    <div>
      <QueryView query={query} loading={<Shimmer className="h-24 rounded-card" />}>
        {(list) =>
          list.length ? (
            <div role="radiogroup" aria-label={label} className="space-y-2.5">
              {list.map((a) => {
                const on = a.id === chosen?.id;
                return (
                  <label
                    key={a.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-card border p-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${on ? "border-accent-light bg-accent-tint ring-1 ring-accent-light" : "border-border bg-surface"}`}
                  >
                    <input
                      type="radio"
                      name="address"
                      className="sr-only"
                      checked={on}
                      disabled={disabled}
                      onChange={() => choose(a.id)}
                    />
                    <Icon
                      name={on ? "radio_button_checked_rounded" : "radio_button_off_rounded"}
                      className={on ? "text-accent" : "text-text-tertiary"}
                    />
                    <span className="min-w-0 flex-1 wrap-break-word">
                      <span className="t-card-title block text-text-primary">{a.name}</span>
                      <span className="t-caption mt-0.5 block text-text-secondary">
                        {addressLine(a)}
                      </span>
                      <span className="t-caption-small mt-0.5 block text-text-secondary">
                        {a.phone}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            emptyNote && <p className="t-caption text-text-secondary">{emptyNote}</p>
          )
        }
      </QueryView>
      <SecondaryButton
        className="mt-2.5"
        label={addLabel}
        icon="add_location_alt_outlined"
        tone="accent"
        disabled={disabled}
        onClick={() => setAdding(true)}
      />
      {adding && (
        <AddressSheet
          onClose={() => setAdding(false)}
          onSaved={(a) => {
            added(a);
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}
