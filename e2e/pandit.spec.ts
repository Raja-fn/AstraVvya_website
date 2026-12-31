import type { Page } from "@playwright/test";

import { change, expect, newPhone, read, save, signIn, start, startPandit, test, userId } from "./helpers";

const PHOTO = "public/images/horoscope_hero.webp";
const later = new Date(Date.now() + 5 * 86_400_000).toISOString();

async function fillPayout(page: Page) {
  await page.getByLabel("Account holder's name").fill("Dev Sharma");
  await page.getByLabel("Bank account number", { exact: true }).fill("123456789012");
  await page.getByLabel("Account number again").fill("123456789012");
  await page.getByLabel("IFSC code").fill("sbin0001234");
  await page.getByLabel("PAN number").fill("abcpe1234f");
  await page.getByLabel("Aadhaar: last 4 digits").fill("4321");
}

test("applies to be a pandit, then changes it", async ({ page }) => {
  test.setTimeout(60_000);
  await start(page, "/profile");
  await page.getByRole("link", { name: "Register as a pandit" }).click();
  await expect(page.getByText("Our team calls you to verify you and agree your rates")).toBeVisible();
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Please fix the fields marked in red.")).toBeVisible();
  await expect(page.getByText("Add at least one service.")).toBeVisible();

  await expect(page.getByText("Enter the 11-character IFSC, like SBIN0001234.")).toBeVisible();

  await page.getByTestId("pick-photo").setInputFiles(PHOTO);
  await expect(page.getByText("Add a clear photo of yourself.")).toHaveCount(0);
  await page.getByLabel("Name shown to users").fill("Acharya Dev");
  await page.getByLabel("Mobile number").fill("98765 43210");
  await page.getByLabel("Years of exp.").fill("12");
  await page.getByLabel("About your practice").fill("Trained in Kashi for ten years in Vedic ritual.");
  await page.getByRole("button", { name: "Hindi", exact: true }).click();
  await page.getByRole("button", { name: "Vedic", exact: true }).click();
  await page.getByRole("button", { name: "Add a service" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Puja", exact: true }).click();
  await sheet.getByLabel("Minutes (optional)").fill("700");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("1 to 600 minutes.")).toBeVisible();
  await sheet.getByLabel("Minutes (optional)").fill("90");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Puja · 90 min")).toBeVisible();
  // Nothing is sent without the bank details.
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Enter your PAN, like ABCPE1234F.")).toBeVisible();
  expect(await read(page, "pandit_applications")).toEqual([]);
  await fillPayout(page);
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Sent! Our team will call you to verify your details.")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/profile$/);
  await expect(page.getByRole("link", { name: /Register as a pandit.*In review/ })).toBeVisible();

  const saved = (await read(page, "pandit_applications"))[0]!;
  expect(saved).toMatchObject({ display_name: "Acharya Dev", phone: "+919876543210", skills: ["Vedic"], status: "pending" });
  const photo = await page.request.get(saved.photo_url);
  expect(photo.ok()).toBe(true);

  await change(page, "pandit_applications", saved.id, { status: "rejected", admin_note: "Please add your city." });
  await page.goto("/en/profile");
  await page.getByRole("link", { name: /Register as a pandit.*Not approved/ }).click();
  await expect(page.getByText("Note from our team: Please add your city.")).toBeVisible();
  await expect(page.getByText("•••• 9012")).toBeVisible();
  await page.getByLabel("City").fill("Pune");
  await page.getByRole("button", { name: "Send changes" }).click();
  await expect(page.getByText("Changes sent for review.")).toBeVisible();
  expect((await read(page, "pandit_applications"))[0]).toMatchObject({ city: "Pune", status: "pending" });

  await change(page, "pandit_applications", saved.id, { status: "approved" });
  await page.goto("/en/profile/pandit");
  await expect(page.getByLabel("City")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Send changes" })).toBeDisabled();
});

test("a pandit adds bank details later and sees their share", async ({ page }) => {
  const id = await startPandit(page, "Acharya Dev");
  await save(page, "pooja_bookings", {
    astrologer_id: id, kind: "home", title: "Havan", price_paise: 210_000, payout_paise: 147_000, status: "completed",
    scheduled_at: new Date().toISOString(), completed_at: new Date().toISOString(), devotee_name: "Asha", phone: "9876543210",
  });
  await page.goto("/en/astrologer");
  await expect(page.getByText("₹1,470")).toBeVisible();
  await expect(page.getByText("You get 70% of every paid chat and pooja. AstraVvya keeps 30%.")).toBeVisible();
  await page.getByRole("button", { name: "Add details" }).click();
  await fillPayout(page);
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("XXXXX1234F")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add details" })).toHaveCount(0);
});

test("a pandit goes online, hears about a request and takes it", async ({ page, browser }, info) => {
  test.setTimeout(60_000);
  const id = await startPandit(page, "Acharya Dev", { status: "offline" });
  await page.getByRole("link", { name: "Pandit dashboard" }).click();
  await expect(page.getByText("You're offline")).toBeVisible();
  await expect(page.getByText("No requests")).toBeVisible();
  await page.getByRole("button", { name: "Go online" }).click();
  await expect(page.getByText("You're online")).toBeVisible();

  const user = await (await browser.newContext({ ...info.project.use })).newPage();
  await start(user, "/profile", "Asha Rao");
  const ask = () =>
    save(user, "consultations", {
      astrologer_id: id, status: "requested", rate_paise: 1500, free_seconds: 300, billed_paise: 0, billed_seconds: 0,
      payout_paise: 0, billing: "wallet", requested_at: new Date().toISOString(), birth_details_json: { name: "Asha Rao" },
    });
  await ask();
  await expect(page.getByText("Wants to chat · ₹15/min · first 5 min free for them")).toBeVisible();
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.getByText("No requests")).toBeVisible();

  // Anywhere else on the site too.
  await page.getByRole("link", { name: "Use the app (Kundli, AI, store)" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await ask();
  await expect(page.getByText("New chat request from Asha Rao")).toBeVisible();
  await page.getByRole("button", { name: "Open dashboard" }).click();
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(page).toHaveURL(/\/en\/chat\/session\//);
  await page.getByRole("button", { name: "End chat" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "End chat" }).click();
  await expect(page.getByText("You ended the chat.")).toBeVisible();
  await page.goto("/en/astrologer");
  await expect(page.getByRole("link", { name: /Asha Rao.*₹0/ })).toBeVisible();
  await page.getByRole("button", { name: "Go offline" }).click();
  await expect(page.getByText("You're offline")).toBeVisible();

  await user.goto("/en/astrologer");
  await expect(user.getByText("No astrologer profile")).toBeVisible();
  await user.context().close();
});

test("answers bookings and offers poojas", async ({ page }) => {
  test.setTimeout(60_000);
  const id = await startPandit(page, "Acharya Dev");
  const booking = {
    user_id: crypto.randomUUID(), astrologer_id: id, kind: "home", temple_name: null, temple_city: null, price_paise: 210_000, scheduled_at: later,
    address: { line1: "12 MG Road", city: "Pune", state: "Maharashtra", pincode: "411001" }, devotee_name: "Asha Rao",
    phone: "9876543210", gotra: "Kashyap", notes: "Ground floor", pandit_note: null, proof_url: null, status: "paid",
  };
  await save(page, "pooja_bookings", { ...booking, title: "Griha Pravesh" });
  await save(page, "pooja_bookings", { ...booking, title: "Havan" });
  await save(page, "pooja_bookings", { ...booking, title: "Never paid", status: "created" });
  await page.goto("/en/astrologer/pooja");
  const card = (title: string) => page.getByRole("listitem").filter({ hasText: title });
  await expect(card("Griha Pravesh")).toContainText(/For Asha Rao.*9876543210.*Gotra: Kashyap.*Ground floor/);
  await expect(page.getByText("Never paid")).toHaveCount(0);

  await card("Havan").getByRole("button", { name: "Decline" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("button", { name: "Decline" })).toBeDisabled();
  await sheet.getByLabel("Why can't you do it?").fill("Travelling");
  await sheet.getByRole("button", { name: "Decline" }).click();
  await expect(card("Havan")).toContainText("Travelling");

  await card("Griha Pravesh").getByRole("button", { name: "Accept" }).click();
  await card("Griha Pravesh").getByRole("button", { name: "Mark as done" }).click();
  await sheet.getByTestId("pick-photo").setInputFiles(PHOTO);
  await sheet.getByLabel("Message for the devotee (optional)").fill("Blessings");
  await sheet.getByRole("button", { name: "Mark as done" }).click();
  await expect(card("Griha Pravesh")).toContainText("Blessings");
  const done = (await read(page, "pooja_bookings")).find((b) => b.title === "Griha Pravesh")!;
  expect(done.status).toBe("completed");
  expect((await page.request.get(done.proof_url as string)).ok()).toBe(true);

  await page.getByRole("tab", { name: "Packages" }).click();
  await expect(page.getByText("No packages yet")).toBeVisible();
  await page.getByRole("link", { name: "Add a package" }).click();
  await page.getByLabel("Pooja name").fill("Rudrabhishek");
  await page.getByRole("button", { name: "Save package" }).click();
  await expect(page.getByText("Enter a price of ₹51 or more.")).toBeVisible();
  await page.getByLabel("Price in rupees").fill("1100");
  await page.getByRole("button", { name: "At a temple" }).click();
  await page.getByLabel("Mandir").selectOption({ label: "Somnath Temple, Veraval" });
  await expect(page.getByLabel("Temple name")).toHaveCount(0);
  await page.getByLabel("What's included (one per line)").fill("Samagri\nPrasad");
  await page.getByTestId("pick-photo").setInputFiles(PHOTO);
  await expect(page.getByRole("button", { name: "Change photo" })).toBeEnabled();
  await page.getByRole("button", { name: "Save package" }).click();
  await expect(page.getByText("Saved. It will show once an admin approves it.")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/astrologer\/pooja$/);
  await page.getByRole("tab", { name: "Packages" }).click();
  await expect(card("Rudrabhishek")).toContainText(/₹1,100.*Waiting for approval.*At a temple/);

  await page.getByRole("link", { name: "Edit" }).click();
  await expect(page.getByLabel("What's included (one per line)")).toHaveValue("Samagri\nPrasad");
  await page.getByLabel("Show this package to users").uncheck();
  await page.getByRole("button", { name: "Save package" }).click();
  await page.getByRole("tab", { name: "Packages" }).click();
  await expect(card("Rudrabhishek")).toContainText("Paused");
  await page.getByRole("button", { name: "Delete" }).click();
  await sheet.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No packages yet")).toBeVisible();
});

test("posts in the community and takes it down again", async ({ page }) => {
  await startPandit(page, "Acharya Dev");
  await page.goto("/en/community");
  await page.getByRole("link", { name: "New post" }).click();
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Write something, or add a photo or video.")).toBeVisible();
  const text = `Shubh prabhat ${Date.now()}`;
  await page.getByLabel("Share something with devotees").fill(text);
  await page.getByTestId("pick-photo").setInputFiles(PHOTO);
  await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Posted", { exact: true })).toBeVisible();
  const post = page.getByRole("article").filter({ hasText: text });
  await expect(post).toContainText("Acharya Dev");
  expect((await read(page, "community_posts", `body=eq.${text}`))[0]).toMatchObject({ kind: "photo" });
  // Only their own can be deleted.
  await expect(page.getByRole("button", { name: "Delete" })).toHaveCount(1);
  await post.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(post).toHaveCount(0);
});

test("only listed pandits can post or go live", async ({ page }) => {
  await start(page, "/community");
  await expect(page.getByRole("article").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "New post" })).toHaveCount(0);
  await page.goto("/en/community/new");
  await expect(page.getByText("No astrologer profile")).toBeVisible();
  await page.context().clearCookies();
  await page.goto("/en/login?next=/profile");
  await signIn(page, newPhone("99"));
  await expect(page.getByRole("link", { name: "Pandit dashboard" })).toBeVisible();
  await save(page, "astrologers", { id: await userId(page), display_name: "New Pandit", chat_rate_paise: 1500, status: "offline", is_verified: false });
  await page.goto("/en/astrologer");
  await expect(page.getByText(/Your profile isn't verified yet/)).toBeVisible();
  await page.goto("/en/live");
  await expect(page.getByRole("heading", { name: "Live", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Go live" })).toHaveCount(0);
});

test("a pandit goes live", async ({ page, browser }, info) => {
  test.setTimeout(75_000);
  const id = await startPandit(page, "Acharya Dev");
  const goLive = async (title: string) => {
    await page.goto("/en/live");
    await page.getByRole("button", { name: "Go live" }).click();
    await page.getByLabel("What is this live about?").fill(title);
    await page.getByRole("dialog").getByRole("button", { name: "Start" }).click();
  };
  const lives = (query = "") => read(page, "live_sessions", `astrologer_id=eq.${id}${query}`);
  await goLive("Sandhya puja");
  await expect(page).toHaveURL(/\/en\/live\/[0-9a-f-]{36}$/);
  await expect(page.getByText("My camera (user)")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Follow/ })).toHaveCount(0);

  const viewer = await (await browser.newContext({ ...info.project.use })).newPage();
  await start(viewer, "/live", "Asha Rao");
  await viewer.getByRole("link", { name: /Sandhya puja/ }).click();
  await expect(page.getByTestId("viewers")).toHaveText("2");
  await page.getByLabel("Say something…").fill("Namaste");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(viewer.getByRole("log")).toHaveText(/Acharya Dev\s*Namaste/);
  await page.getByRole("button", { name: "Mute", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unmute" })).toBeVisible();
  await page.getByRole("button", { name: "Switch camera" }).click();
  await expect(page.getByText("My camera (environment)")).toBeVisible();

  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "End live" }).click();
  for (const p of [page, viewer]) await expect(p.getByText("This live has ended")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Follow/ })).toHaveCount(0);
  await viewer.context().close();

  // A live left running by a closed app is cleared when the list opens.
  const old = await save(page, "live_sessions", { title: "Left running" });
  await page.goto("/en/live");
  await expect.poll(async () => (await lives(`&id=eq.${old.id}`))[0]!.status).toBe("ended");

  // One at a time.
  const other = await save(page, "live_sessions", { title: "On my phone" });
  await goLive("Second");
  await expect(page.getByText("You're already live. End that live first.")).toBeVisible();
  await change(page, "live_sessions", other.id, { status: "ended" });

  // Leaving the page ends it, by the back button or by closing the tab.
  await goLive("Going back");
  await expect(page.getByText("My camera (user)")).toBeVisible();
  await page.goBack();
  await expect.poll(async () => (await lives("&status=eq.live")).length).toBe(0);
  await goLive("Closing");
  await expect(page.getByText("My camera (user)")).toBeVisible();
  page.on("dialog", (d) => void d.accept());
  await page.reload();
  await expect.poll(async () => (await lives("&status=eq.live")).length).toBe(0);

  await page.addInitScript(() => Object.assign(window, { noCamera: true }));
  await goLive("No camera");
  await expect(page.getByText("Allow the camera and microphone in Settings to go live.")).toBeVisible();
  await expect.poll(async () => (await lives("&status=eq.live")).length).toBe(0);
});
