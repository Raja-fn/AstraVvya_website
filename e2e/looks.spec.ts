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
