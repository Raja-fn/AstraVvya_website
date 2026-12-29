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

test("paying pictures", async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shot = async (name: string, fullPage = true) => {
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect.soft(over, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: join(out!, `${name}-${info.project.name}.png`), fullPage });
  };
  const save = (key: string, row: object) =>
    page.evaluate(([k, r]) => {
      const cookie = document.cookie.split("; ").filter((c) => c.startsWith("sb-"))
        .map((c) => decodeURIComponent(c.split("=").slice(1).join("="))).join("").replace(/^base64-/, "");
      const token = JSON.parse(atob(cookie.replace(/-/g, "+").replace(/_/g, "/"))).access_token;
      return fetch(`http://localhost:54399/rest/v1/${k}`, {
        method: "POST", headers: { authorization: `Bearer ${token}` }, body: r as string,
      }).then((x) => x.status);
    }, [key, JSON.stringify(row)] as const);

  await start(page, "/store");
  await page.getByRole("button", { name: "Add one Navratri Kit" }).click();
  await page.getByRole("button", { name: "Add one Rudraksha Mala" }).click();
  const address = { name: "Asha Rao", phone: "+919876543210", line1: "12 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001" };
  expect(await save("user_addresses", address)).toBe(201);
  await save("user_addresses", { ...address, name: "Office", line1: "Flat 402, Shree Ganesh Residency, near the old bus stand" });
  const items = [{ name: "Navratri Kit", quantity: 1 }, { name: "Rudraksha Mala", quantity: 2 }];
  for (const status of ["paid", "shipped", "delivered", "failed"]) {
    await save("store_orders", { status, total_paise: 149850, store_order_items: items, tracking_url: status === "shipped" ? "https://example.com/t" : null });
  }
  const booking = { title: "Rudrabhishek", price_paise: 210000, scheduled_at: "2027-01-10T01:00:00Z", temple_name: "Somnath Temple", temple_city: "Veraval", kind: "temple" };
  await save("pooja_bookings", { ...booking, status: "paid" });
  await save("pooja_bookings", { ...booking, status: "completed", pandit_note: "May Mahadev bless your family.", proof_url: "https://example.com/v" });
  await save("pooja_bookings", { ...booking, title: "Vivah Sanskar", kind: "home", temple_name: null, status: "declined", address, astrologers: { display_name: "Pandit Raj" } });

  for (const [name, path, ready] of [
    ["cart", "/en/store/cart", "₹999 each"],
    ["checkout", "/en/store/checkout", "Asha Rao"],
    ["checkout-hi", "/hi/store/checkout", "Asha Rao"],
    ["placed", "/en/store/order-placed", "Order placed!"],
    ["orders", "/en/store/orders", "Shipped"],
    ["bookings", "/en/pooja/bookings", "Done"],
    ["book", `/en/pooja/package/${id(23)}/book`, "Asha Rao"],
    ["premium", "/en/premium", "Unlimited guidance"],
  ] as const) {
    await page.goto(path);
    await expect(page.getByText(ready).first()).toBeVisible();
    await shot(name);
  }
  await page.getByRole("link", { name: "Home" }).first().waitFor();
  await page.goto("/en/store/checkout");
  await page.getByRole("button", { name: "Add a new address" }).click();
  await page.getByRole("button", { name: "Save address" }).click();
  await shot("address", false);
  await page.goto(`/en/pandit/${id(1)}`);
  await page.getByRole("button", { name: "Chat: Pandit Raj" }).click();
  await expect(page.getByText("Or pay for this chat only")).toBeVisible();
  await shot("start-chat", false);
});
