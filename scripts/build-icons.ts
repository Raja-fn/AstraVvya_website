/**
 * Builds public/icons.svg, a sprite of the Material icons the site uses.
 *
 * Names are the Flutter ones (Icons.arrow_forward_rounded in the app is
 * "arrow_forward_rounded" here), so screens can be copied icon for icon.
 * Any string in app/, components/ or lib/ that is an icon name is included.
 *
 *   npm run icons
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SVG = join("node_modules", "@material-design-icons", "svg");

/** Flutter names whose Material file is called something else. */
const ALIASES: Record<string, string> = {
  copy_outlined: "outlined/content_copy",
  play_circle_fill: "filled/play_circle",
  radio_button_off: "filled/radio_button_unchecked",
  radio_button_off_rounded: "round/radio_button_unchecked",
};

function file(name: string): string {
  const alias = ALIASES[name];
  if (alias) return join(SVG, `${alias}.svg`);
  const [, base = name, style] =
    /^(.*?)(?:_(outlined|rounded|sharp))?$/.exec(name) ?? [];
  const folder =
    { outlined: "outlined", rounded: "round", sharp: "sharp" }[style ?? ""] ??
    "filled";
  const path = join(SVG, folder, `${base}.svg`);
  // Older names such as info_outline are now "info" in the outlined set.
  return existsSync(path)
    ? path
    : join(SVG, "outlined", `${base.replace(/_outline$/, "")}.svg`);
}

const names = new Set<string>();
const allNames = new Set(
  readFileSync(join("scripts", "icon-names.txt"), "utf8").split(/\s+/).filter(Boolean),
);

function scan(dir: string) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, e.name);
    if (e.isDirectory()) scan(path);
    else if (/\.tsx?$/.test(e.name) && e.name !== "icon-names.ts") {
      for (const m of readFileSync(path, "utf8").matchAll(/["']([a-z0-9_]+)["']/g)) {
        if (allNames.has(m[1]!)) names.add(m[1]!);
      }
    }
  }
}
["app", "components", "lib"].forEach(scan);

const symbols = [...names].sort().map((name) => {
  const path = file(name);
  if (!existsSync(path)) throw new Error(`No icon file for "${name}" (${path})`);
  const svg = readFileSync(path, "utf8");
  const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  const box = /viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 24 24";
  return `<symbol id="${name}" viewBox="${box}">${inner}</symbol>`;
});
writeFileSync(
  join("public", "icons.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg">${symbols.join("")}</svg>\n`,
);
writeFileSync(
  join("components", "ui", "icon-names.ts"),
  `// Made by scripts/build-icons.ts from scripts/icon-names.txt.\nexport type IconName =\n${[...allNames].sort().map((n) => `  | "${n}"`).join("\n")};\n`,
);
console.log(`public/icons.svg: ${names.size} icons`);
