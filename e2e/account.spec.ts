import { expect, fillBirthDetails, newPhone, signIn, start, test } from "./helpers";

test("signs in by phone, enters birth details and returns to the page", async ({ page }) => {
  await page.goto("/en/profile");
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fprofile$/);

  await page.getByLabel("Mobile number").fill("12345");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText("Enter a valid mobile number.")).toBeVisible();

  await page.getByLabel("Mobile number").fill(newPhone());
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("000000");
  await expect(page.getByText("That code is wrong or has expired.")).toBeVisible();
  await page.getByLabel("6-digit code").fill("123456");

  await expect(page.getByRole("heading", { name: "Enter your birth details" })).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Choose a place from the list.")).toBeVisible();
  await fillBirthDetails(page, "Priya Sharma");
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/en\/profile$/);
  await expect(page.getByText("21 Mar 1995 · 10:30 AM")).toBeVisible();
});

test("adds, edits and removes another person", async ({ page }) => {
  await start(page, "/profile");
  await page.getByRole("link", { name: "Add a person" }).click();
  await fillBirthDetails(page, "Asha");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Edit: Asha" }).click();
  await page.getByLabel("I don't know the exact birth time").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("21 Mar 1995 · Time not known")).toBeVisible();
  await page.getByRole("button", { name: "Remove: Asha" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Asha removed")).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit: Asha" })).toHaveCount(0);
});

test("changes language and logs out", async ({ page }) => {
  await start(page, "/profile");
  await page.locator("main").getByRole("button", { name: /Language/ }).click();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page).toHaveURL(/\/hi\/profile$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByRole("button", { name: "लॉग आउट" }).click();
  await expect(page).toHaveURL(/\/hi\/login/);
});

test("deletes the account after asking", async ({ page }) => {
  await start(page, "/profile");
  await page.getByRole("button", { name: "Delete account" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete account" }).click();
  await expect(page).toHaveURL(/\/en\/login/);
});

test("pandits skip birth details", async ({ page }) => {
  await page.goto("/en/login?next=/profile");
  await signIn(page, newPhone("99"));
  await expect(page.getByRole("link", { name: "Pandit dashboard" })).toBeVisible();
});

test("help and terms work signed out", async ({ page }) => {
  await page.goto("/en/profile/help");
  await expect(page.getByRole("link", { name: "help@example.com" })).toBeVisible();
  await page.goto("/en/profile/terms");
  await expect(page.getByText("Second paragraph.")).toBeVisible();
});
