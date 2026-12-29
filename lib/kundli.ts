import { invoke } from "./backend";
import { supabase } from "./supabase/client";

/** The raw chart for a birth profile, from the server's calculation. */
export const fetchKundliRaw = (birthProfileId: string) =>
  invoke<unknown>(supabase(), "compute-kundli", {
    birth_profile_id: birthProfileId,
  });
