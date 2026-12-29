import { join } from "node:path";

import { expect, newPhone, save, signIn, start, startPandit, test } from "./helpers";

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
  await start(page, "/store");
  await page.getByRole("button", { name: "Add one Navratri Kit" }).click();
  await page.getByRole("button", { name: "Add one Rudraksha Mala" }).click();
  const address = { name: "Asha Rao", phone: "+919876543210", line1: "12 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001" };
  await save(page, "user_addresses", address);
  await save(page, "user_addresses", { ...address, name: "Office", line1: "Flat 402, Shree Ganesh Residency, near the old bus stand" });
  const items = [{ name: "Navratri Kit", quantity: 1 }, { name: "Rudraksha Mala", quantity: 2 }];
  for (const status of ["paid", "shipped", "delivered", "failed"]) {
    await save(page, "store_orders", { status, total_paise: 149850, store_order_items: items, tracking_url: status === "shipped" ? "https://example.com/t" : null });
  }
  const booking = { title: "Rudrabhishek", price_paise: 210000, scheduled_at: "2027-01-10T01:00:00Z", temple_name: "Somnath Temple", temple_city: "Veraval", kind: "temple" };
  await save(page, "pooja_bookings", { ...booking, status: "paid" });
  await save(page, "pooja_bookings", { ...booking, status: "completed", pandit_note: "May Mahadev bless your family.", proof_url: "https://example.com/v" });
  await save(page, "pooja_bookings", { ...booking, title: "Vivah Sanskar", kind: "home", temple_name: null, status: "declined", address, astrologers: { display_name: "Pandit Raj" } });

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

test("guidance pictures", async ({ page, browser }, info) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shot = async (name: string, on = page, fullPage = true) => {
    await on.waitForTimeout(500);
    const over = await on.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect.soft(over, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
    await on.screenshot({ path: join(out!, `${name}-${info.project.name}.png`), fullPage });
  };
  await start(page, "/kundli", "Priya Sharma");
  await expect(page.getByRole("img", { name: /^Lagna Cancer/ })).toBeVisible();
  const tabs = page.getByRole("tab");
  for (let i = 0; i < 9; i++) {
    await tabs.nth(i).click();
    await shot(`kundli-${i}`);
  }
  await page.goto("/hi/kundli");
  await expect(page.getByRole("tab").first()).toBeVisible();
  await page.getByRole("tab").first().click();
  await shot("kundli-hi");
  await page.goto("/en/kundli/reading/career");
  await expect(page.getByText("Simple remedies")).toBeVisible();
  await shot("reading");

  const own = { gender: "male", dob: "1993-01-05", tob: "08:15:00", place_name: "Pune, Maharashtra, India", lat: 18.5, lng: 73.8, tz: "Asia/Kolkata" };
  await save(page, "birth_profiles", { ...own, name: "Rohan Deshpande" });
  await save(page, "birth_profiles", { ...own, name: "No Time", tob: null });
  await page.goto("/en/matching");
  await page.getByRole("button", { name: /^Groom/i }).click();
  await shot("match-picker", page, false);
  await page.getByRole("dialog").getByRole("button", { name: /^Rohan/ }).click();
  await page.getByRole("button", { name: /^Bride/i }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Priya/ }).click();
  await shot("matching");
  await page.getByRole("link", { name: "Check match" }).click();
  await expect(page.getByText("Graha Maitri")).toBeVisible();
  await shot("match-result");

  await page.goto("/en/ai-astrologer");
  await expect(page.getByRole("heading", { name: "Ask Vidya" })).toBeVisible();
  await shot("ai", page, false);
  await page.getByRole("button", { name: "How will my career go this year?" }).click();
  await expect(page.getByText("Avoid haste in March.")).toBeVisible();
  await shot("ai-answer", page, false);

  const at = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
  await save(page, "notifications", { kind: "announcement", title: "Navratri begins", body: "Book your pooja early.", data: {}, created_at: at(30) });
  await save(page, "notifications", { kind: "pooja_declined", data: { title: "Rudrabhishek", note: "I'm travelling that day." }, created_at: at(3) });
  await save(page, "notifications", { kind: "order_shipped", data: {}, created_at: at(1) });
  await page.goto("/en/notifications");
  await expect(page.getByText("Navratri begins")).toBeVisible();
  await shot("notifications");

  await page.goto("/en/live/00000000-0000-4000-8000-000000000071");
  await expect(page.getByText("Fake video")).toBeAttached();
  await page.getByLabel("Say something…").fill("Jai Shri Ram");
  await page.keyboard.press("Enter");
  await shot("live-room", page, false);

  const other = await (await browser.newContext({ ...info.project.use })).newPage();
  const name = info.project.name === "phone" ? "Acharya Meera" : "Acharya Leela";
  await startPandit(other, name);
  await page.goto("/en/chat");
  await page.getByRole("button", { name: `Chat: ${name}` }).click();
  await page.getByRole("button", { name: "Start chat", exact: true }).click();
  await page.waitForURL(/chat\/session/);
  await expect(page.getByText(`Waiting for ${name} to accept…`)).toBeVisible();
  await shot("chat-waiting");
  await other.goto(page.url());
  await expect(other.getByText("Priya Sharma wants to chat")).toBeVisible();
  await shot("chat-request", other);
  await other.getByRole("button", { name: "Accept" }).click();
  for (const [who, text] of [
    [page, "Namaste, will my new job go well?"], [other, "Namaste Priya ji. Saturn supports steady work this year, so yes: keep going patiently."],
  ] as const) {
    await who.getByLabel("Type a message").fill(text);
    await who.getByRole("button", { name: "Send", exact: true }).click();
    await expect(page.getByText(text)).toBeVisible();
  }
  await shot("chat", page, false);
  await page.getByRole("button", { name: "End chat" }).click();
  await shot("chat-end", page, false);
  await page.getByRole("dialog").getByRole("button", { name: "End chat" }).click();
  await expect(page.getByText("Chat summary")).toBeVisible();
  await shot("chat-summary");
  await other.context().close();
});

test("pandit pictures", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shot = async (name: string, fullPage = true) => {
    await page.waitForTimeout(500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect.soft(over, `${name} scrolls sideways`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: join(out!, `${name}-${info.project.name}.png`), fullPage });
  };
  await start(page, "/profile/pandit");
  await expect(page.getByText("Join as a pandit")).toBeVisible();
  await page.getByRole("button", { name: "Send for review" }).click();
  await page.waitForTimeout(4500); // The message goes away.
  await shot("apply");
  await page.getByRole("button", { name: "Add a service" }).click();
  await shot("apply-service", false);
  await save(page, "pandit_applications", {
    status: "rejected", admin_note: "Please add a clearer photo.", display_name: "Acharya Dev", phone: "+919876543210", city: "Pune",
    bio: "Trained in Kashi for ten years in Vedic ritual.", photo_url: null, skills: ["Vedic", "Puja"], languages: ["Hindi"], experience_years: 12,
    services: [{ kind: "puja", title: "Griha Pravesh", description: "At your home, with all samagri.", duration_minutes: 90 }],
  });
  await page.goto("/hi/profile/pandit");
  await expect(page.getByText(/Please add a clearer photo/)).toBeVisible();
  await shot("apply-hi");

  await page.context().clearCookies();
  const id = await startPandit(page, "Acharya Dev");
  const chat = {
    astrologer_id: id, rate_paise: 1500, free_seconds: 300, billing: "wallet", payout_paise: 0, billed_paise: 0, billed_seconds: 0,
  };
  const now = new Date().toISOString();
  await save(page, "consultations", { ...chat, user_id: "u1", status: "requested", requested_at: now, birth_details_json: { name: "Asha Rao" } });
  await save(page, "consultations", {
    ...chat, user_id: "u2", status: "ended", started_at: now, ended_at: new Date(Date.now() + 600_000).toISOString(), requested_at: now, billed_seconds: 600,
    billed_paise: 15000, payout_paise: 9000, birth_details_json: { name: "Rohan Deshpande" },
  });
  for (const lang of ["en", "hi"]) {
    await page.goto(`/${lang}/astrologer`);
    await expect(page.getByText("Rohan Deshpande")).toBeVisible();
    await shot(lang === "en" ? "dashboard" : "dashboard-hi");
  }
  const booking = {
    user_id: "u1", astrologer_id: id, kind: "home", temple_name: null, price_paise: 210_000, scheduled_at: new Date(Date.now() + 4 * 86_400_000).toISOString(),
    address: { line1: "12 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001" }, devotee_name: "Asha Rao", phone: "9876543210",
    gotra: "Kashyap", notes: "Ground floor", pandit_note: null, proof_url: null, title: "Griha Pravesh",
  };
  await save(page, "pooja_bookings", { ...booking, status: "paid" });
  await save(page, "pooja_bookings", { ...booking, status: "confirmed", title: "Havan" });
  await save(page, "pooja_packages", {
    kind: "temple", category: "temple", title: "Rudrabhishek", description: "", includes: ["Samagri"], duration_minutes: 90, price_paise: 110_000,
    temple_slug: "somnath", temple_name: "Somnath Temple", temple_city: "Veraval", image_url: null, is_active: false, status: "rejected", admin_note: "Please add a photo.",
  });
  await page.goto("/en/astrologer/pooja");
  await expect(page.getByText("Havan")).toBeVisible();
  await shot("my-bookings");
  await page.getByRole("button", { name: "Mark as done" }).click();
  await shot("booking-done", false);
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.getByRole("tab", { name: "Packages" }).click();
  await expect(page.getByText("Rudrabhishek")).toBeVisible();
  await shot("my-packages");
  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("Pooja name")).toHaveValue("Rudrabhishek");
  await shot("package-form");
  await page.goto("/en/community");
  await expect(page.getByRole("link", { name: "New post" })).toBeVisible();
  await shot("community-pandit", false);
  await page.goto("/en/community/new");
  await page.getByTestId("pick-photo").setInputFiles("public/images/horoscope_hero.webp");
  await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
  await shot("new-post");
  await page.goto("/en/live");
  await page.getByRole("button", { name: "Go live" }).click();
  await shot("go-live", false);
  await page.getByLabel("What is this live about?").fill("Evening satsang");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("My camera (user)")).toBeVisible();
  await shot("hosting", false);
  await page.getByRole("button", { name: "Close" }).click();
  await shot("hosting-end", false);
  await page.getByRole("dialog").getByRole("button", { name: "End live" }).click();
  await expect(page.getByText("This live has ended")).toBeVisible();
});
