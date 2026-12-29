import type { SupabaseClient } from "@supabase/supabase-js";

import { fetchAppConfig } from "./app-config";

/** Contact details and legal texts, set by the admin in app_config. */
export interface SupportInfo {
  email?: string;
  phone?: string;
  hours?: string;
  terms?: string;
  privacy?: string;
}

const text = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

export function supportFromConfig(config: Record<string, unknown>): SupportInfo {
  const contact = (config.support ?? {}) as Record<string, unknown>;
  return {
    email: text(contact.email),
    phone: text(contact.phone),
    hours: text(contact.hours),
    terms: text(config.terms_text),
    privacy: text(config.privacy_text),
  };
}

export const fetchSupport = async (client: SupabaseClient) =>
  supportFromConfig(
    await fetchAppConfig(client, ["support", "terms_text", "privacy_text"]),
  );

/** The published pages the app links to. */
export const LEGAL_URLS = {
  terms: "https://raja-fn.github.io/terms.html",
  privacy: "https://raja-fn.github.io/privacy.html",
};
export const ADMIN_URL = "https://raja-fn.github.io/admin/";
