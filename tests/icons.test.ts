import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

/** A missing icon shows as an empty space, which nothing else would notice. */
it("has every icon the site uses (npm run icons)", () => {
  const known = new Set(readFileSync("scripts/icon-names.txt", "utf8").split(/\s+/));
  const sprite = readFileSync("public/icons.svg", "utf8");
  const missing = new Set<string>();
  for (const dir of ["app", "components", "lib"]) {
    for (const f of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
      if (!/\.tsx?$/.test(f) || f.endsWith("icon-names.ts")) continue;
      for (const [, name = ""] of readFileSync(join(dir, f), "utf8").matchAll(/["']([a-z0-9_]+)["']/g)) {
        if (known.has(name) && !sprite.includes(`id="${name}"`)) missing.add(name);
      }
    }
  }
  expect([...missing]).toEqual([]);
});
