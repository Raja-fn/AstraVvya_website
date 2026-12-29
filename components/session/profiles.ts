"use client";

import { useSyncExternalStore } from "react";

import { fetchBirthProfiles, type BirthProfile } from "@/lib/birth-profiles";
import { useQuery } from "@/lib/use-query";

import { useUserId } from "./session-provider";

export const profilesKey = (userId: string) => `birth-profiles:${userId}`;

/** The signed-in user's birth profiles, primary first. */
export function useBirthProfiles() {
  const userId = useUserId();
  return useQuery<BirthProfile[]>(
    userId && profilesKey(userId),
    fetchBirthProfiles,
  );
}

export function usePrimaryProfile(): BirthProfile | undefined {
  return useBirthProfiles().data?.find((p) => p.isPrimary);
}

/** The person picked with "Change", kept until the page is closed. */
let picked: string | null = null;
const listeners = new Set<() => void>();
export function pickProfile(id: string): void {
  picked = id;
  listeners.forEach((l) => l());
}

export function useActiveProfile(): BirthProfile | undefined {
  const id = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => picked,
    () => null,
  );
  const { data } = useBirthProfiles();
  return (
    data?.find((p) => p.id === id) ??
    data?.find((p) => p.isPrimary) ??
    data?.[0]
  );
}
