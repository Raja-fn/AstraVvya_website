"use client";

import { useActiveProfile, useBirthProfiles } from "@/components/session/profiles";
import { useSession } from "@/components/session/session-provider";
import { DELHI, type PanchangPlace } from "@/lib/panchang";

/**
 * Where to work the Panchang out for: the active person's birth place
 * (usually where they live), else New Delhi. Null until that's known, and
 * for visitors, whom the server doesn't answer yet.
 */
export function usePanchangPlace(): PanchangPlace | null {
  const { status } = useSession();
  const profiles = useBirthProfiles();
  const p = useActiveProfile();
  if (status !== "signedIn" || (!profiles.data && !profiles.error)) return null;
  return p ? { name: p.placeName, lat: p.lat, lng: p.lng, tz: p.tz } : DELHI;
}
