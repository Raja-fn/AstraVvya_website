import type { routing } from "./i18n/routing";
import type app from "./messages/en.json";
import type web from "./messages/web-en.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof app & typeof web;
  }
}
