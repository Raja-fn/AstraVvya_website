import type { Page } from "@playwright/test";

import { change, expect, save, start, startPandit, test, userId } from "./helpers";

const write = async (page: Page, text: string) => {
  await page.getByLabel("Type a message").fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
};

// Each test has two people: one in their own browser window.
test("a user and a pandit chat, live on both sides", async ({ page, browser }, info) => {
  test.setTimeout(60_000);
  const pandit = await (await browser.newContext({ ...info.project.use })).newPage();
  // The list keeps the other window size's pandit.
  const name = info.project.name === "phone" ? "Acharya Kiran" : "Acharya Arjun";
  await startPandit(pandit, name);

  await start(page, "/chat");
  await page.getByRole("button", { name: `Chat: ${name}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Start chat", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/chat\/session\/[0-9a-f-]{36}$/);
  await expect(page.getByText(`Waiting for ${name} to accept…`)).toBeVisible();
  const url = page.url();

  // Leaving is fine: the Chat page leads back.
  await page.goto("/en/chat");
  await expect(page.getByText("Waiting for the astrologer to accept.")).toBeVisible();
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page).toHaveURL(url);

  await pandit.goto(url);
  await expect(pandit.getByText("Priya Sharma wants to chat")).toBeVisible();
  await pandit.getByRole("button", { name: "Accept" }).click();
  // Nobody reloads anything from here on.
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByText(/^Birth details: Priya Sharma/)).toBeVisible();

  await page.getByLabel("Type a message").pressSequentially("Na");
  await expect(pandit.getByText("Priya Sharma is typing…")).toBeVisible();
  await write(page, "Namaste 🙏");
  await expect(pandit.getByText("Namaste 🙏")).toBeVisible();
  await write(pandit, "Namaste, tell me");
  await expect(page.getByText("Namaste, tell me")).toBeVisible();
  await expect(page.getByLabel("Type a message")).toHaveValue("");

  // Enter sends with a real keyboard, and starts a new line on a phone.
  const box = page.getByLabel("Type a message");
  await box.fill("One");
  await box.press("Shift+Enter");
  await box.pressSequentially("Two");
  await box.press("Enter");
  if (info.project.name === "desktop") {
    await expect(pandit.getByText("One\nTwo")).toBeVisible();
  } else {
    await expect(box).toHaveValue("One\nTwo\n");
    await box.fill("");
  }

  // A photo, seen by both.
  await page.locator("input[type=file]").setInputFiles("public/images/horoscope_hero.webp");
  for (const p of [page, pandit]) {
    const photo = p.getByRole("img", { name: "Photo sent in the chat" });
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(100);
  }

  await pandit.getByRole("button", { name: "End chat" }).click();
  await pandit.getByRole("dialog").getByRole("button", { name: "End chat" }).click();
  await expect(pandit.getByText("You ended the chat.")).toBeVisible();
  await expect(page.getByText(`${name} ended the chat.`)).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit rating" })).toBeDisabled();
  await page.getByRole("button", { name: "5 stars" }).click();
  await page.getByLabel("Add a comment (optional)").fill("Very kind");
  await page.getByRole("button", { name: "Submit rating" }).click();
  await expect(page.getByText("Thanks for your rating.")).toBeVisible();

  // Someone else can't open it.
  await page.context().clearCookies();
  await start(page, new URL(url).pathname.slice(3));
  await expect(page.getByText("Chat not found")).toBeVisible();
  await pandit.context().close();
});

test("a request can be declined or withdrawn", async ({ page, browser }, info) => {
  const pandit = await (await browser.newContext({ ...info.project.use })).newPage();
  const panditId = await startPandit(pandit, "Acharya Mohan");
  await start(page, "/profile");
  const ask = () =>
    save(page, "consultations", {
      astrologer_id: panditId, status: "requested", rate_paise: 1500, birth_details_json: { name: "Priya" },
    });
  const first = await ask();
  await page.goto(`/en/chat/session/${first.id}`);
  await pandit.goto(`/en/chat/session/${first.id}`);
  await pandit.getByRole("button", { name: "Decline" }).click();
  await expect(pandit.getByText(/You declined this request/)).toBeVisible();
  await expect(page.getByText("Acharya Mohan couldn't take your chat right now. You weren't charged.")).toBeVisible();

  const second = await ask();
  await page.goto(`/en/chat/session/${second.id}`);
  await page.getByRole("button", { name: "Cancel request" }).click();
  await expect(page.getByText(/You cancelled this request/)).toBeVisible();
  await pandit.context().close();
});

test("watches a live with comments, until it ends", async ({ page, browser }, info) => {
  test.setTimeout(60_000);
  await start(page, "/live", "Priya Sharma");
  const live = await save(page, "live_sessions", {
    astrologer_id: "00000000-0000-4000-8000-000000000001", title: "Morning puja", status: "live",
    started_at: new Date().toISOString(), ended_at: null, astrologers: { display_name: "Pandit Raj", photo_url: null },
  });
  const friend = await (await browser.newContext({ ...info.project.use })).newPage();
  await start(friend, `/live/${live.id}`, "Asha Rao");
  await page.goto(`/en/live/${live.id}`);
  for (const p of [page, friend]) {
    await expect(p.getByRole("heading", { name: "Morning puja" })).toBeVisible();
    await expect(p.getByText("Fake video")).toBeVisible();
    await expect(p.getByTestId("viewers")).toHaveText("2");
  }
  // The top row isn't under the site's menu.
  await page.getByRole("button", { name: "Close" }).click({ trial: true });
  await page.getByRole("button", { name: "Unmute" }).click();
  await expect(page.getByRole("button", { name: "Unmute" })).toHaveCount(0);

  await page.getByLabel("Say something…").fill("Jai Shri Ram");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  for (const p of [page, friend]) await expect(p.getByRole("log")).toHaveText(/Priya Sharma\s*Jai Shri Ram/);
  await friend.getByRole("button", { name: "Like" }).click();
  for (const p of [page, friend]) await expect(p.getByTestId("hearts")).toHaveText("1");
  await friend.context().close();
  await expect(page.getByTestId("viewers")).toHaveText("1");

  await change(page, "live_sessions", live.id, { status: "ended" });
  await expect(page.getByText("This live has ended")).toBeVisible();
  await expect(page.getByRole("button", { name: "Follow: Pandit Raj" })).toBeVisible();

  const off = await save(page, "live_sessions", { ...live, id: undefined, title: "Not set up" });
  await page.goto(`/en/live/${off.id}`);
  await expect(page.getByText(/Live video isn't switched on yet/)).toBeVisible();
  await change(page, "live_sessions", off.id, { status: "ended" });
  await page.goto("/en/live/nonsense");
  await expect(page.getByText("This live has ended")).toBeVisible();
});

test("notifications arrive while the site is open", async ({ page }) => {
  await start(page, "/");
  const bell = page.getByRole("link", { name: /^Notifications/ }).first();
  await expect(bell).toBeVisible();
  const mine = { user_id: await userId(page) };
  await save(page, "notifications", { ...mine, kind: "order_shipped", data: {} });
  await expect(page.getByRole("link", { name: "Notifications, unread" }).first()).toBeVisible();
  await page.getByRole("link", { name: "Notifications, unread" }).first().click();
  const list = page.locator("main li");
  await expect(list.filter({ hasText: "Your order is on its way" })).toContainText("New");
  await save(page, "notifications", {
    ...mine, kind: "pooja_confirmed", data: { title: "Rudrabhishek", scheduled_at: "2027-01-10T01:00:00Z" },
  });
  await expect(list.first()).toContainText(/The pandit confirmed Rudrabhishek on .*6:30 AM/);
  await list.filter({ hasText: "Your order is on its way" }).click();
  await expect(page).toHaveURL(/\/en\/store\/orders$/);
  await page.goto("/en/notifications");
  await expect(list).toHaveCount(2);
  // The older one was seen; the newer arrived while the list was open.
  await expect(list.last()).not.toContainText("New");
});
