import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", ".next-e2e/**", "out/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "next/link", message: "Use Link from @/i18n/navigation." },
            {
              name: "next/navigation",
              importNames: ["useRouter", "usePathname", "redirect"],
              message: "Use @/i18n/navigation, which keeps the language.",
            },
          ],
        },
      ],
    },
  },
]);
