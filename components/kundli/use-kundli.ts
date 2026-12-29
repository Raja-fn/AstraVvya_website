"use client";

import { fetchKundli } from "@/lib/kundli";
import { useQuery } from "@/lib/use-query";

/** A birth profile's chart. Kept until the details change or the tab closes. */
export const useKundli = (profileId: string | null | undefined) =>
  useQuery(
    profileId ? `kundli:${profileId}` : null,
    () => fetchKundli(profileId!),
    undefined,
    Infinity,
  );
