"use client";

import { useBirthProfiles } from "@/components/session/profiles";
import { fetchKundliRaw, kundliSummary } from "@/lib/kundli";
import { useQuery } from "@/lib/use-query";

/** The signed-in user's own chart: Lagna and Moon sign. */
export function useMyKundli() {
  const profiles = useBirthProfiles();
  const me = profiles.data?.find((p) => p.isPrimary);
  const kundli = useQuery(me ? `kundli-summary:${me.id}` : null, async () =>
    kundliSummary(await fetchKundliRaw(me!.id)),
  );
  return {
    ...kundli,
    me,
    // Without a primary profile there is nothing to wait for.
    loading: kundli.loading && (!!me || profiles.data === undefined) && !profiles.error,
  };
}
