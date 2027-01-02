import type { Page } from "@playwright/test";

import { expect, start, test } from "./helpers";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** Stands in for checkout.razorpay.com: a box with a button per outcome. */
const FAKE = `
window.Razorpay = class {
  constructor(options) { this.o = options; this.on_ = {}; window.opened = options; }
  on(event, fn) { this.on_[event] = fn; }
  open() {
    const box = document.createElement("div");
    box.style = "position:fixed;inset:0;z-index:99;background:#fff";
    const paid = () => fetch("http://localhost:54399/rest/v1/rpc/fake_webhook", { method: "POST", body: JSON.stringify({ order_id: this.o.order_id }) });
    const add = (name, run, close = true) => {
      const b = document.createElement("button");
      b.textContent = name;
      b.onclick = async () => { if (close) box.remove(); await run(); };
      box.append(b);
    };
    add("Fake: pay", async () => { await paid(); this.o.handler({}); });
    add("Fake: pay, server slow", () => this.o.handler({}));
    add("Fake: decline", () => this.on_["payment.failed"]({}), false);
    add("Fake: close", () => this.o.modal.ondismiss());
    add("Fake: paid, then closed", async () => { await paid(); this.o.modal.ondismiss(); });
    document.body.append(box);
  }
};`;

test.beforeEach(async ({ page }) => {
  await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: FAKE }));
});
const razorpay = (page: Page, outcome: string) =>
  page.getByRole("button", { name: `Fake: ${outcome}`, exact: true }).click();
const opened = (page: Page) =>
  page.evaluate(() => (window as unknown as { opened: Record<string, unknown> }).opened);

async function addAddress(page: Page) {
  await page.getByRole("button", { name: /^Add an? (new )?address$/ }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Save address" }).click();
  await expect(sheet.getByText("Enter a 6-digit pincode")).toBeVisible();
  await sheet.getByLabel("Full name").fill("Asha Rao");
  await sheet.getByLabel("Mobile number").fill("98765 43210");
  await sheet.getByLabel("House no., building, street").fill("12 MG Road");
  await sheet.getByLabel("City").fill("Pune");
  await sheet.getByLabel("Pincode").fill("411001");
  await sheet.getByLabel("State").fill("Maharashtra");
  await sheet.getByRole("button", { name: "Save address" }).click();
  await expect(page.getByRole("radio", { name: /Asha Rao.*12 MG Road, Pune, Maharashtra 411001/ })).toBeChecked();
}

/** Puts one mala (₹499.50) in the cart, signs in and gets to Checkout. */
async function toCheckout(page: Page) {
  await start(page, `/store/product/${id(42)}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "Go to cart" }).click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await addAddress(page);
}

test("a cart survives signing in; removing can be undone", async ({ page }) => {
  await page.goto("/en/store/cart");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
  await page.goto("/en/store");
  await page.getByRole("button", { name: "Add one Navratri Kit" }).click();
  await page.getByRole("link", { name: /View cart/ }).click();
  await expect(page.getByText("You've unlocked free delivery")).toBeVisible();
  await page.getByRole("button", { name: "Remove Navratri Kit" }).click();
  await expect(page.getByText("Your cart is empty")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("₹999 each")).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fstore%2Fcheckout$/);
  await start(page, "/store/checkout");
  await expect(page.getByText("Navratri Kit ×1")).toBeVisible();
});

test("buys from the store", async ({ page }) => {
  await toCheckout(page);
  const sent = page.waitForRequest(/create-store-order/);
  await page.getByRole("button", { name: "Pay ₹499.50" }).click();
  // Ids and quantities only: a price from the browser must never be used.
  const body = (await sent).postDataJSON();
  expect(Object.keys(body).sort()).toEqual(["address_id", "items", "phone"]);
  expect(body.items).toEqual([{ product_id: id(42), quantity: 1 }]);
  await expect(page.getByRole("button", { name: "Fake: pay", exact: true })).toBeVisible();
  expect(await opened(page)).toMatchObject({
    key: "rzp_test_fake", amount: 49950, currency: "INR", name: "AstraVvya",
    prefill: { name: "Asha Rao", contact: "+919876543210" },
  });
  await razorpay(page, "pay");
  await expect(page.getByRole("heading", { name: "Order placed!" })).toBeVisible();
  await page.getByRole("link", { name: "View my orders" }).click();
  await expect(page.getByText("Rudraksha Mala ×1")).toBeVisible();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await page.goto("/en/store/cart");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});

test("orders with cash on delivery, up to the limit", async ({ page }) => {
  await toCheckout(page);
  await page.getByRole("radio", { name: /Cash on delivery/ }).check();
  const sent = page.waitForRequest(/place_cod_order/);
  await page.getByRole("button", { name: "Place order, pay ₹499.50 on delivery" }).click();
  expect((await sent).postDataJSON().p_items).toEqual([{ product_id: id(42), quantity: 1 }]);
  await expect(page.getByRole("heading", { name: "Order placed!" })).toBeVisible();
  await page.getByRole("link", { name: "View my orders" }).click();
  await expect(page.getByText("Pay ₹499.50 in cash on delivery")).toBeVisible();
  // Three malas are over the test limit of ₹1,000.
  await page.goto(`/en/store/product/${id(42)}`);
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.goto("/en/store/cart");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Add one Rudraksha Mala" }).click();
  await page.getByRole("link", { name: "Checkout" }).click();
  await expect(page.getByText("Only for orders up to ₹1,000")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Cash on delivery/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Pay ₹1,498.50" })).toBeEnabled();
});

test("keeps the cart when a payment is closed or declined", async ({ page }) => {
  await toCheckout(page);
  const payButton = page.getByRole("button", { name: "Pay ₹499.50" });
  await payButton.click();
  await razorpay(page, "close");
  await expect(page.getByText("Payment cancelled. You weren't charged.")).toBeVisible();
  await payButton.click();
  await razorpay(page, "decline");
  // Razorpay lets people try another way, so nothing is decided yet.
  await expect(page.getByText("The payment didn't go through.")).toHaveCount(0);
  await razorpay(page, "close");
  await expect(page.getByText("The payment didn't go through. You weren't charged.")).toBeVisible();
  await expect(page.getByText("Rudraksha Mala ×1")).toBeVisible();
  // The window was closed, but the server says the money arrived.
  await payButton.click();
  await razorpay(page, "paid, then closed");
  await expect(page.getByRole("heading", { name: "Order placed!" })).toBeVisible();
});

test("doesn't call an order paid until the server does", async ({ page }) => {
  await toCheckout(page);
  await page.clock.install();
  await page.getByRole("button", { name: "Pay ₹499.50" }).click();
  await razorpay(page, "pay, server slow");
  await expect(page.getByText("Confirming your payment…")).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page).toHaveURL(/\/en\/store\/orders$/);
  await expect(page.getByText(/still confirming your payment/)).toBeVisible();
  await expect(page.getByText("No orders yet")).toBeVisible();
  // The cart is empty, so the same things aren't paid for twice.
  await page.goto("/en/store/cart");
  await expect(page.getByText("Your cart is empty")).toBeVisible();
});

test("books a pooja at home", async ({ page }) => {
  await start(page, `/pooja/package/${id(23)}/book`);
  const payButton = page.getByRole("button", { name: "Pay ₹3,300" });
  await expect(page.getByText("₹7,700")).toBeVisible();
  await payButton.click();
  await expect(page.getByLabel("Choose a date")).toBeFocused();
  const day = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  await page.getByLabel("Choose a date").fill(day);
  await page.getByLabel("Choose a time").fill("06:30");
  await payButton.click();
  await expect(page.getByLabel("Devotee's name")).toBeFocused();
  await page.getByLabel("Devotee's name").fill("Asha Rao");
  await page.getByLabel("Phone number").fill("98765 43210");
  await payButton.click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose an address." })).toBeVisible();
  await addAddress(page);
  await page.getByLabel(/Anything the pandit should know/).fill("payments off");
  await payButton.click();
  await expect(page.getByText("Payments aren't set up yet.")).toBeVisible();
  await page.getByLabel(/Anything the pandit should know/).fill("");
  const sent = page.waitForRequest(/create-pooja-order/);
  await payButton.click();
  const body = (await sent).postDataJSON();
  expect(Object.keys(body).sort()).toEqual(["address_id", "devotee_name", "package_id", "phone", "scheduled_at"]);
  expect(body.scheduled_at).toBe(`${day}T01:00:00.000Z`);
  await expect(page.getByRole("button", { name: "Fake: pay", exact: true })).toBeVisible();
  expect(await opened(page)).toMatchObject({ amount: 330_000 });
  await razorpay(page, "pay");
  await expect(page.getByText("Pooja booked! The pandit will confirm soon.")).toBeVisible();
  await expect(page.getByText("Waiting for the pandit")).toBeVisible();
  await expect(page.getByText("₹3,300 paid online, ₹7,700 to the pandit after the pooja")).toBeVisible();
  await expect(page.getByText(/, 6:30 AM$/)).toBeVisible();
  await expect(page.getByText("12 MG Road, Pune, Maharashtra, 411001")).toBeVisible();
});

test("starts a free chat, or pays for one", async ({ page }) => {
  await start(page, `/pandit/${id(1)}`);
  const chat = page.getByRole("button", { name: "Chat: Pandit Raj" });
  const sheet = page.getByRole("dialog");
  await chat.click();
  await expect(sheet.getByText("Your first chat is free for 5 minutes.")).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Pay ₹300 and start" })).toBeVisible();

  await sheet.getByRole("button", { name: "10 min · ₹150" }).click();
  await sheet.getByRole("button", { name: "Pay ₹150 and start" }).click();
  await expect(page.getByText("Payments are being updated, please try again later.")).toBeVisible();

  await chat.click();
  await sheet.getByRole("button", { name: "30 min · ₹450" }).click();
  await sheet.getByRole("button", { name: "Pay ₹450 and start" }).click();
  const phone = page.getByRole("dialog", { name: "Mobile number for payment" });
  await phone.getByRole("textbox").fill("123");
  await phone.getByRole("button", { name: "Continue" }).click();
  await expect(phone.getByText("Enter a 10-digit mobile number")).toBeVisible();
  await phone.getByRole("textbox").fill("98765 43210");
  await phone.getByRole("button", { name: "Continue" }).click();
  await razorpay(page, "pay");
  await expect(page).toHaveURL(/\/en\/chat\/session\/[0-9a-f-]{36}$/);
});

test("a paid chat that wasn't used is offered again", async ({ page }) => {
  await start(page, `/pandit/${id(1)}`);
  const chat = page.getByRole("button", { name: "Chat: Pandit Raj" });
  await chat.click();
  await page.clock.install();
  await page.getByRole("button", { name: "Pay ₹300 and start" }).click();
  await razorpay(page, "pay, server slow");
  await expect(page.getByText("Confirming your payment…")).toBeVisible();
  await page.clock.fastForward(61_000);
  await expect(page.getByText(/Your chat will be ready in a moment/)).toBeVisible();
  // The server hears about it a little later.
  await page.evaluate(() =>
    fetch("http://localhost:54399/rest/v1/rpc/fake_webhook", {
      method: "POST",
      body: JSON.stringify({ order_id: (window as unknown as { opened: { order_id: string } }).opened.order_id }),
    }),
  );
  await chat.click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("You've paid for a 20-minute chat.")).toBeVisible();
  await expect(sheet.getByRole("button", { name: /^Pay/ })).toHaveCount(0);
  await sheet.getByRole("button", { name: "Start chat" }).click();
  await expect(page).toHaveURL(/\/en\/chat\/session\//);
});

test("Premium sends people to the Android app", async ({ page }) => {
  await page.goto("/en/premium");
  await expect(page.getByText("₹299 a month, renews automatically")).toBeVisible();
  await expect(page.getByRole("link", { name: "Get Premium in the AstraVvya Android app" })).toHaveAttribute(
    "href", "https://play.google.com/store/apps/details?id=com.astravvya.app");
  // The label must fit on a small phone in every language.
  await page.setViewportSize({ width: 360, height: 740 });
  for (const lang of ["en", "hi", "mr", "gu"]) {
    await page.goto(`/${lang}/premium`);
    const label = page.locator('main a[href*="play.google.com"] span').first();
    expect(await label.evaluate((e) => e.scrollWidth - e.clientWidth), lang).toBeLessThanOrEqual(0);
  }
});
