"use client";

import { useUserId } from "@/components/session/session-provider";
import { fetchPremium } from "@/lib/premium";
import { supabase } from "@/lib/supabase/client";
import { useQuery } from "@/lib/use-query";

/** The signed-in user's Premium. */
export function usePremium() {
  const userId = useUserId();
  return useQuery(userId && `premium:${userId}`, () => fetchPremium(supabase()));
}

/** Whether the signed-in user has Premium now. */
export const useIsPremium = (): boolean => usePremium().data?.active ?? false;
