"use client";

import { useEffect } from "react";

import { usePathname, useRouter } from "@/i18n/navigation";
import { isPrivatePath } from "@/lib/private-paths";

import { useBirthProfiles } from "./profiles";
import { useSession } from "./session-provider";

/** Pages a new user may open before entering their birth details. */
const OPEN = /^\/(login|onboarding\/.+|profile\/(help|terms|privacy)|gallery)$/;

/**
 * Sends people where the app would: signed-out visitors leave private pages,
 * and new users enter their birth details first. Pandits skip that step.
 */
export function SessionGate() {
  const { status, role } = useSession();
  const profiles = useBirthProfiles();
  const path = usePathname();
  const router = useRouter();

  const needsDetails =
    status === "signedIn" &&
    role !== undefined &&
    role !== "astrologer" &&
    profiles.data !== undefined &&
    !profiles.data.some((p) => p.isPrimary);

  useEffect(() => {
    const next = encodeURIComponent(path + window.location.search);
    if (status === "signedOut" && isPrivatePath(path)) {
      router.replace(`/login?next=${next}`);
    } else if (needsDetails && !OPEN.test(path)) {
      router.replace(`/onboarding/birth-details?next=${next}`);
    }
  }, [status, needsDetails, path, router]);
  return null;
}
