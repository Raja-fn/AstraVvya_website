/**
 * Screenshots pages at phone and desktop size, and reports console errors
 * and sideways overflow. The site must be running.
 *
 *   npx tsx scripts/shots.mts <out folder> en/gallery hi/store ...
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [out = "test-results/shots", ...paths] = process.argv.slice(2);
const base = process.env.BASE ?? "http://localhost:3100";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const sizes = { phone: [390, 844], desktop: [1280, 900] } as const;
const jobs = paths.flatMap((path) =>
  (Object.keys(sizes) as (keyof typeof sizes)[]).map((size) => ({ path, size })),
);
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const [width, height] = sizes[job.size];
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text().slice(0, 300)));
    page.on("pageerror", (e) => problems.push(String(e).slice(0, 300)));
    const response = await page.goto(`${base}/${job.path}`, { waitUntil: "load" });
    await page.waitForLoadState("networkidle", { timeout: 6000 }).catch(() => {});
    // Scroll through once so lazy images load.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 700) {
        scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      scrollTo(0, 0);
    });
    await page.waitForTimeout(300);
    const over = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    const name = `${job.path.replace(/[^a-z0-9]+/gi, "_").replace(/^_/, "")}-${job.size}.png`;
    await page.screenshot({ path: join(out, name), fullPage: true });
    console.log(
      `${response?.status()} ${name}${over > 0 ? ` OVERFLOW ${over}px` : ""}${problems.length ? `\n   ${problems.join("\n   ")}` : ""}`,
    );
    await page.close();
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
await browser.close();
