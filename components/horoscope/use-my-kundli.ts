"use client";

import { useKundli } from "@/components/kundli/use-kundli";
import { useBirthProfiles } from "@/components/session/profiles";
import { kundliSummary } from "@/lib/kundli";

/** The signed-in user's own chart: Lagna and Moon sign. */
export function useMyKundli() {
  const profiles = useBirthProfiles();
  const me = profiles.data?.find((p) => p.isPrimary);
  const kundli = useKundli(me?.id);
  return {
    ...kundli,
    data: kundli.data && kundliSummary(kundli.data),
    me,
    // Without a primary profile there is nothing to wait for.
    loading: kundli.loading && (!!me || profiles.data === undefined) && !profiles.error,
  };
}
