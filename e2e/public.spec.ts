import type { Page } from "@playwright/test";

import { expect, start, test } from "./helpers";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name });

test("public pages come from the server with real content", async ({ request }) => {
  const pages: [path: string, ...text: string[]][] = [
    ["", "Pandit Raj", "Somnath Temple", "Navratri Kit", "Om Namah Shivaya", "Your first 5 minutes are free"],
    ["/chat", "Pandit Raj", "Acharya Meera"],
    [`/pandit/${id(1)}`, "Pandit Raj", "Kundli reading", "Twenty years of guidance"],
    ["/poojas", "Rudrabhishek", "Vivah Sanskar"],
    ["/pooja/mandir/somnath", "Somnath Temple", "The first of the twelve Jyotirlingas.", "Laghu Rudra"],
    [`/pooja/package/${id(21)}`, "Rudrabhishek", "By AstraVvya Temple Seva"],
    ["/store", "Navratri Kit", "Rudraksha Mala"],
    [`/store/product/${id(41)}`, "Navratri Kit", "About the Navratri Kit."],
    ["/community", "Om Namah Shivaya to all."],
    ["/live", "Evening aarti"],
    ["/horoscope", "A steady day for sign 1."],
    ["/horoscope/leo", "A steady day for sign 5."],
    ["/panchang", "Panchang"], ["/muhurat", "Marriage"], ["/numerology", "Numerology"],
    ["/wedding", "Planning a wedding?", "Vivah Sanskar"],
  ];
  for (const [path, ...text] of pages) {
    const response = await request.get(`/en${path}`);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    for (const t of text) expect(html, `${path} has "${t}"`).toContain(t);
    expect(html, `${path} canonical`).toMatch(/<link rel="canonical" href="[^"]+\/en/);
    expect(html, `${path} hreflang`).toContain('hrefLang="gu"');
    for (const hidden of ["Not Listed", "Waiting for review", "Hidden by an admin"]) {
      expect(html).not.toContain(hidden);
    }
  }
  for (const missing of ["/pandit/nobody", `/pandit/${id(4)}`, "/pooja/mandir/none", "/pooja/package/x", "/store/product/x", "/horoscope/none", "/none"]) {
    expect((await request.get(`/en${missing}`)).status(), missing).toBe(404);
  }
});

test("Home search finds pandits, poojas and products", async ({ page }) => {
  await page.goto("/en");
  const search = page.getByRole("searchbox", { name: "Search services" });
  await search.fill("kit navr");
  await expect(page.getByRole("link", { name: /Navratri Kit/ })).toBeVisible();
  await expect(heading(page, "Famous mandirs")).toHaveCount(0);
  await search.fill("zzzz");
  await expect(heading(page, "Nothing found")).toBeVisible();
  await search.fill("raj");
  await page.getByRole("link", { name: /Pandit Raj/ }).first().click();
  await expect(page).toHaveURL(new RegExp(`/en/pandit/${id(1)}$`));
});

test("filters pandits, and asks visitors to sign in before a chat", async ({ page }) => {
  await page.goto("/en/chat");
  await page.getByRole("button", { name: "Tarot" }).click();
  await expect(page.getByRole("link", { name: "Acharya Meera" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Pandit Raj" })).toHaveCount(0);
  await page.getByRole("button", { name: "Online", exact: true }).click();
  await expect(heading(page, "No astrologers match")).toBeVisible();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("button", { name: "Chat: Pandit Raj" }).click();
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fpandit%2F/);
});

test("follows a pandit and opens their poojas", async ({ page }) => {
  await start(page, `/pandit/${id(1)}`);
  await expect(page.getByText(/^\d+ followers$/)).toBeVisible();
  await page.getByRole("button", { name: "Follow: Pandit Raj" }).click();
  await expect(page.getByRole("button", { name: "Following: Pandit Raj" })).toBeEnabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Following: Pandit Raj" })).toBeVisible();
  await page.getByRole("button", { name: /Griha shanti/ }).click();
  await page.getByRole("link", { name: "See pooja packages" }).click();
  await expect(heading(page, "Poojas by Pandit Raj")).toBeVisible();
  await expect(page.getByRole("link", { name: /Lakshmi Puja/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rudrabhishek/ })).toHaveCount(0);
});

test("browses poojas by category, mandir and package", async ({ page }) => {
  await page.goto("/en/poojas");
  await expect(page.getByRole("link", { name: /Empty Mandir/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Wedding rituals" }).click();
  await expect(heading(page, "Vivah Sanskar")).toBeVisible();
  await expect(heading(page, "Lakshmi Puja")).toHaveCount(0);
  await page.getByRole("button", { name: "Wedding rituals" }).click();
  await page.getByRole("link", { name: /Somnath Temple.*From ₹1,100/ }).click();
  await expect(heading(page, "Somnath Temple")).toBeVisible();
  await page.getByRole("link", { name: /Rudrabhishek/ }).click();
  await expect(page).toHaveURL(/\/pooja\/package\//);
  await expect(page.getByText("₹2,100")).toBeVisible();
  await expect(page.getByRole("link", { name: "Somnath Temple, Veraval" })).toBeVisible();
});

test("fills the cart, up to what's in stock", async ({ page }) => {
  await page.goto("/en/store");
  await page.getByRole("button", { name: "Malas" }).click();
  await expect(heading(page, "Navratri Kit")).toHaveCount(0);
  await page.getByRole("button", { name: "All Products" }).click();
  await expect(page.getByText("20% OFF")).toBeVisible();
  await expect(page.getByText("Out of stock")).toBeVisible();
  const add = page.getByRole("button", { name: "Add one Navratri Kit" });
  await add.click();
  await add.click();
  await expect(page.getByRole("link", { name: /2 items.*₹1,998.*View cart/ })).toBeVisible();
  await add.click();
  await expect(page.getByText("That's the most you can order of this item.")).toBeVisible();
  // It's still there on the product's page and after a reload.
  await page.getByRole("link", { name: "Navratri Kit" }).click();
  await expect(page).toHaveURL(/\/store\/product\//);
  await page.reload();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Go to cart" })).toBeVisible();
});

test("likes a post and sees posts from people followed", async ({ page }) => {
  await page.goto("/en/community");
  await page.getByRole("button", { name: "Like" }).first().click();
  await expect(page).toHaveURL(/\/en\/login\?next=%2Fcommunity$/);
  await start(page, "/community");
  const post = page.getByRole("article").first();
  await post.getByRole("button", { name: "Like" }).click();
  await expect(post.getByText("4", { exact: true })).toBeVisible();
  await expect(post.getByRole("button", { name: "Like" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Play video" }).click();
  await expect(page.getByText("This video can't be played.")).toBeVisible();
  await page.getByRole("button", { name: "Following", exact: true }).click();
  await page.getByRole("link", { name: "Pandits to follow" }).last().click();
  await page.getByRole("button", { name: "Follow: Pandit Raj" }).click();
  await expect(page.getByRole("button", { name: "Following: Pandit Raj" })).toBeEnabled();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Following", exact: true }).click();
  await expect(page.getByText("Om Namah Shivaya to all.")).toBeVisible();
});

test("shows saved horoscopes to visitors and the Moon sign's to users", async ({ page }) => {
  await page.goto("/en/horoscope");
  await expect(page.getByText("A steady day for sign 1.")).toBeVisible();
  await page.getByRole("link", { name: "Pisces" }).click();
  await expect(page).toHaveURL(/\/horoscope\/pisces$/);
  await expect(page.getByText("Sign in to get this reading.")).toBeVisible();
  await start(page, "/horoscope");
  await expect(page.getByText("Written for you: daily, sign 5.")).toBeVisible();
  await page.getByRole("tab", { name: "Yearly" }).click();
  await expect(page.getByText("Written for you: yearly, sign 5.")).toBeVisible();
  await page.goto("/en");
  await expect(page.getByText("Cancer Lagna · Leo Moon")).toBeVisible();
  await expect(page.getByText("Written for you: daily, sign 5.")).toBeVisible();
});

test("shows the Panchang and Muhurat after signing in", async ({ page }) => {
  await page.goto("/en/panchang");
  await expect(heading(page, "Sign in to see the Panchang")).toBeVisible();
  await start(page, "/panchang");
  await expect(page.getByText("Panchami, Krishna paksha")).toBeVisible();
  await expect(page.getByText("until 1:05 AM (next day)")).toBeVisible();
  await expect(page.getByText("Pune, Maharashtra, India")).toBeVisible();
  await page.getByLabel("Choose a date").fill("2027-01-01");
  await expect(page.getByText("Friday, 1 January 2027")).toBeVisible();
  await page.getByRole("button", { name: "Next day" }).click();
  await expect(page.getByText("Saturday, 2 January 2027")).toBeVisible();
  await page.getByRole("link", { name: "Find a Muhurat" }).click();
  await expect(page.getByText("2 good days for Pune, Maharashtra, India")).toBeVisible();
  await expect(page.getByText("Best time: 12:09 PM – 12:51 PM")).toBeVisible();
  await page.getByRole("button", { name: "Business start" }).click();
  await expect(heading(page, "No good days found")).toBeVisible();
});

test("works out numbers from a name and birth date", async ({ page }) => {
  await page.goto("/en/numerology");
  await page.getByLabel("Name (in English letters)").fill("Asha");
  await page.getByLabel("Choose your date of birth").fill("1995-03-29");
  // 29 and 38 both come down to 2.
  await expect(page.getByText("Ruled by Moon · Lucky day: Monday")).toHaveCount(2);
  await expect(heading(page, "Naamank (name number)")).toBeVisible();
});
