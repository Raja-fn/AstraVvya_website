/**
 * Converts the app's translations (lib/l10n/app_<lang>.arb) to
 * messages/<lang>.json for next-intl. Keys and ICU plurals stay the same.
 *
 *   npm run import-arb                      # from E:\Astrologer_app
 *   npm run import-arb -- <path to the app>
 *
 * Don't edit messages/<lang>.json by hand: change the app's .arb files and
 * run this again. Web-only strings live in messages/web-<lang>.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { arbToMessages } from "../lib/arb";

const app = process.argv[2] ?? "E:\\Astrologer_app";
const LANGS = ["en", "hi", "mr", "gu"] as const;

const all = LANGS.map((lang) => {
  const arb = JSON.parse(
    readFileSync(join(app, "lib", "l10n", `app_${lang}.arb`), "utf8"),
  ) as Record<string, unknown>;
  return { lang, messages: arbToMessages(arb) };
});

const wanted = Object.keys(all[0]!.messages);
for (const { lang, messages } of all) {
  const missing = wanted.filter((k) => !(k in messages));
  if (missing.length) {
    throw new Error(`app_${lang}.arb is missing: ${missing.join(", ")}`);
  }
  writeFileSync(
    join("messages", `${lang}.json`),
    JSON.stringify(messages, null, 2) + "\n",
  );
  console.log(`messages/${lang}.json: ${Object.keys(messages).length} strings`);
}
