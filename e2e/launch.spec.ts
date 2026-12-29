import axe from "axe-core";
import type { Page } from "@playwright/test";

import { expect, newPhone, save, signIn, start, startPandit, test } from "./helpers";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** WCAG 2.1 AA, as far as a program can tell. */
async function check(page: Page, name: string) {
  await page.evaluate(axe.source);
  const found = await page.evaluate(async () => {
    const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly: { type: "tag", values: tags },
      rules: { "heading-order": { enabled: true } },
    });
    return violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => `${n.target.join(" ")} (${n.any[0]?.message ?? n.all[0]?.message ?? ""})`).join(" | ")}`);
  });
  expect.soft(found, name).toEqual([]);
}
async function visit(page: Page, paths: string[]) {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeAttached();
    // Until nothing is loading any more.
    // The browser sometimes misses the end of a cancelled request.
    await page.waitForLoadState("networkidle", { timeout: 4_000 }).catch(() => {});
    await expect(page.getByRole("status").filter({ hasText: /^Loading/ })).toHaveCount(0);
    await check(page, path);
  }
}
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("public pages are accessible", async ({ page }) => {
  test.setTimeout(120_000);
  await visit(page, [
    "/en", "/hi", "/en/chat", "/en/poojas", "/en/store", "/en/premium", "/en/horoscope", "/en/horoscope/aries", "/en/panchang",
    "/en/muhurat", "/en/numerology", "/en/wedding", "/en/community", "/en/community/pandits", "/en/live", "/en/profile/help",
    "/en/profile/terms", "/en/login", "/en/nothing-here", `/en/pandit/${id(1)}`, "/en/pooja/mandir/somnath",
    `/en/pooja/package/${id(21)}`, `/en/store/product/${id(41)}`, "/en/store/cart",
  ]);
});

test("signed-in pages are accessible", async ({ page }) => {
  test.setTimeout(120_000);
  await start(page, "/profile");
  await save(page, "notifications", { kind: "order_shipped", data: {} });
  await visit(page, [
    "/en", "/en/profile", "/en/birth-profiles/new", "/en/kundli", "/en/kundli/reading/career", "/en/matching", "/en/ai-astrologer",
    "/en/notifications", "/en/store/orders", "/en/pooja/bookings", `/en/pooja/package/${id(21)}/book`, "/en/profile/pandit", "/en/panchang",
    `/en/live/${id(71)}`,
  ]);
  await page.goto("/en/kundli");
  for (const tab of ["Charts", "Planets", "Dasha", "Bhava", "Ashtakvarga", "Friendship", "Transit"]) {
    await page.getByRole("tab", { name: tab, exact: true }).click();
    await check(page, `kundli ${tab}`);
  }
  await page.getByRole("button", { name: "Change" }).click();
  await check(page, "sheet");
});

test("chat and pandit pages are accessible", async ({ page }) => {
  test.setTimeout(90_000);
  const me = await startPandit(page, "Acharya Dev");
  const chat = {
    user_id: "u1", astrologer_id: me, rate_paise: 1500, free_seconds: 300, billing: "wallet", billed_paise: 0, billed_seconds: 60, payout_paise: 0,
    requested_at: new Date().toISOString(), birth_details_json: { name: "Asha Rao" },
  };
  const now = new Date().toISOString();
  const active = await save(page, "consultations", { ...chat, status: "active", started_at: now });
  await save(page, "messages", { consultation_id: active.id, body: "Namaste" });
  const asked = await save(page, "consultations", { ...chat, status: "requested" });
  const ended = await save(page, "consultations", { ...chat, status: "ended", started_at: now, ended_at: now });
  await visit(page, [
    "/en/astrologer", `/en/chat/session/${active.id}`, `/en/chat/session/${asked.id}`, `/en/chat/session/${ended.id}`,
    "/en/astrologer/pooja", "/en/astrologer/pooja/package", "/en/community/new", "/en/live",
  ]);
});

test("onboarding and checkout are accessible", async ({ page }) => {
  await page.goto("/en/login?next=/profile");
  await signIn(page, newPhone());
  await expect(page.getByRole("heading", { name: "Enter your birth details" })).toBeVisible();
  await check(page, "birth details");
});

test("search engines find the public pages", async ({ page, request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(/Sitemap: http.*\/sitemap\.xml/);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/en", "/hi/horoscope/leo", `/en/pandit/${id(1)}`, "/gu/pooja/mandir/somnath", `/mr/pooja/package/${id(21)}`, `/en/store/product/${id(41)}`]) {
    expect(sitemap).toContain(`${path}</loc>`);
  }
  // Each address opens, says it's the real one, and may be listed.
  const paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/en[^<]*)<\/loc>/g)].map((m) => m[1]!);
  expect(paths.length).toBeGreaterThan(25);
  for (const path of paths) {
    const r = await request.get(path);
    const html = await r.text();
    expect.soft(r.status(), path).toBe(200);
    expect.soft(html, path).toMatch(new RegExp(`<link rel="canonical" href="[^"]*${path}"`));
    expect.soft(html, path).not.toContain("noindex");
    expect.soft((html.match(/<meta name="description" content="[^"]{20,}/) ?? []).length, `${path} has no description`).toBe(1);
  }
  await page.goto(`/en/store/product/${id(41)}`);
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
  expect(data).toMatchObject({ "@type": "Product", offers: { priceCurrency: "INR" } });
});

test("works from a keyboard", async ({ page }) => {
  const key = (k: string) => page.keyboard.press(k);
  // The first Tab offers to skip the menu.
  await page.goto("/en/store");
  await key("Tab");
  const skip = page.locator('a[href="#main"]');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await key("Enter");
  await key("Tab");
  expect(await page.evaluate(() => !!document.activeElement?.closest("#main"))).toBe(true);
  // What has focus always shows it, and is on the screen, also in carousels.
  await page.goto("/en");
  await page.waitForLoadState("networkidle");
  const problems = [];
  for (let i = 0; i < 60; i++) {
    await key("Tab");
    const at = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      if (el === document.body) return null;
      const s = getComputedStyle(el);
      const after = getComputedStyle(el, "::after");
      const r = el.getBoundingClientRect();
      // A search field has the ring around its whole box.
      const box = el.closest('[class*="focus-within:ring"]');
      const ring = (box && getComputedStyle(box).boxShadow !== "none") || [s, after].some((c) => c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0) || s.boxShadow !== "none";
      const seen = r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
      return { name: (el.ariaLabel || el.textContent || el.tagName).slice(0, 40), ok: ring && seen };
    });
    if (!at) break;
    if (!at.ok) problems.push(at.name);
  }
  expect(problems).toEqual([]);
  // A sheet takes the focus, keeps it, and gives it back.
  await start(page, "/kundli");
  const change = page.getByRole("button", { name: "Change" });
  await change.focus();
  await key("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await key("Tab");
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest("dialog"))).toBe(true);
  }
  await key("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(change).toBeFocused();
});
