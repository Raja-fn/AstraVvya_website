import { join } from "node:path";

import { expect, newPhone, signIn, start, test } from "./helpers";

// Pictures to look over by hand: SHOTS=<folder> npx playwright test looks
const out = process.env.SHOTS;
test.skip(!out, "Set SHOTS to a folder to take pictures.");

test("pictures", async ({ page }, info) => {
  const shot = async (name: string) => {
    await page.waitForTimeout(700);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(over, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: join(out!, `${name}-${info.project.name}.png`), fullPage: true });
  };
  await page.goto("/hi/login");
  await shot("login-hi");
  await page.goto("/en/login");
  await page.getByLabel("Mobile number").fill(newPhone());
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible();
  await shot("code");
  await page.goto("/en/login");
  await signIn(page, newPhone());
  await expect(page.getByRole("heading", { name: "Enter your birth details" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await shot("birth");
  await page.context().clearCookies();
  await start(page, "/profile");
  await shot("profile");
});

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
test("public pictures", async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const pages: Record<string, string> = {
    "home-hi": "/hi", chat: "/en/chat", pandit: `/en/pandit/${id(1)}`, poojas: "/en/poojas",
    mandir: "/en/pooja/mandir/somnath", package: `/en/pooja/package/${id(21)}`, store: "/en/store",
    product: `/en/store/product/${id(41)}`, community: "/en/community", follow: "/en/community/pandits",
    live: "/en/live", horoscope: "/en/horoscope/leo", numerology: "/en/numerology", wedding: "/gu/wedding",
  };
  const shot = async (name: string) => {
    await page.waitForLoadState("load");
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect.soft(over, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: join(out!, `${name}-${info.project.name}.png`), fullPage: true });
  };
  for (const [name, path] of Object.entries(pages)) {
    await page.goto(path);
    await shot(name);
  }
  await start(page, "/panchang");
  await expect(page.getByText("Krishna paksha")).toBeVisible();
  await shot("panchang");
  await page.goto("/en/muhurat");
  await expect(page.getByText("Rohini")).toBeVisible();
  await shot("muhurat");
  await page.goto("/en");
  await expect(page.getByText("Written for you")).toBeVisible();
  await shot("home");
});
