"use client";

import { useSession } from "@/components/session/session-provider";
import {
  askHoroscope,
  readHoroscope,
  type Horoscope,
  type HoroscopeQuery,
} from "@/lib/horoscope";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

/**
 * Signed-in people get a reading written when there's none yet; visitors
 * see the ones already saved. [rendered] are readings from the server.
 */
export function useHoroscope(
  q: HoroscopeQuery | null,
  rendered: Horoscope[] = [],
) {
  const { status } = useSession();
  const asked = status === "signedIn";
  return useQuery(
    q && status !== "loading"
      ? `public:horoscope:${asked}:${q.lang}:${q.sign}:${q.period}:${q.start}`
      : null,
    () => (asked ? askHoroscope : readHoroscope)(supabase(), q!),
    rendered.find(
      (h) =>
        h.sign === q?.sign && h.period === q.period && h.start === q.start,
    ),
  );
}
