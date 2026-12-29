import { expect, fillBirthDetails, save, start, test } from "./helpers";

test("shows the Kundli, tab by tab", async ({ page }) => {
  await start(page, "/kundli");
  await expect(page.getByRole("heading", { name: "Priya Sharma" })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Lagna Cancer\. Sun in Leo, house 2\./ })).toBeVisible();
  await expect(page.getByText(/^Without a birth time/)).toHaveCount(0);
  const tab = (name: string) => page.getByRole("tab", { name, exact: true }).click();
  const panel = page.getByRole("tabpanel");
  for (const [name, text] of [
    ["Basic", "Avkahada Chakra"], ["Planets", "KP lords"], ["Dasha", "Vimshottari dasha"], ["Dosha", "Kaal Sarp"],
    ["Bhava", "Chalit table"], ["Ashtakvarga", "Sarvashtakvarga"], ["Friendship", "Five-fold"], ["Transit", "Planets today"],
  ] as const) {
    await tab(name);
    await expect(panel.getByText(text).first()).toBeVisible();
  }
  await tab("Charts");
  await page.getByRole("link", { name: "Ask a question about this chart" }).click();
  await expect(page).toHaveURL(/\/en\/ai-astrologer\?profile=/);
  await expect(page.getByText("Answers for Priya Sharma's chart")).toBeVisible();
});

test("adds someone without a birth time to the Kundli", async ({ page }) => {
  await start(page, "/kundli");
  await page.getByRole("button", { name: "Change" }).click();
  await page.getByRole("button", { name: "Add a person" }).click();
  await fillBirthDetails(page, "Asha Rao");
  await page.getByLabel("I don't know the exact birth time").check();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/en\/kundli$/);
  await expect(page.getByRole("heading", { name: "Asha Rao" })).toBeVisible();
  // No guesses: what needs the time says so.
  await expect(page.getByText("Birth time needed").first()).toBeVisible();
  await page.getByRole("tab", { name: "Planets" }).click();
  await expect(page.getByText(/^Without a birth time/)).toBeVisible();
  await page.getByRole("button", { name: "Change" }).click();
  await page.getByRole("dialog").getByRole("button", { name: /^Priya Sharma/ }).click();
  await expect(page.getByRole("heading", { name: "Priya Sharma" })).toBeVisible();
});

test("reads one part of life", async ({ page, request }) => {
  await start(page, "/kundli");
  await page.getByRole("link", { name: "Career" }).click();
  await expect(page.getByRole("heading", { name: "Career reading" })).toBeVisible();
  await expect(page.getByText("Your career chart is strong (en).")).toBeVisible();
  await expect(page.getByText("Offer water to the Sun at sunrise.")).toBeVisible();
  await page.goto("/hi/kundli/reading/career");
  await expect(page.getByText("Your career chart is strong (hi).")).toBeVisible();
  expect((await request.get("/en/kundli/reading/lottery", { maxRedirects: 0 })).status()).not.toBe(200);
});

test("reports are part of Premium, and print from the browser", async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      const text = document.querySelector<HTMLElement>(".print-report")?.textContent;
      Object.assign(window, { printed: { title: document.title, text } });
    };
  });
  await start(page, "/kundli");
  const pdf = page.getByRole("button", { name: "Download Kundli PDF" });
  await pdf.click();
  await expect(page.getByText("Downloading and sharing PDF reports is part of Premium.")).toBeVisible();
  await page.getByRole("button", { name: "Get Premium" }).click();
  await expect(page).toHaveURL(/\/en\/(get-)?premium$/);

  await save(page, "premium", { active: true, expires_at: "2027-12-01T00:00:00Z", platform: "android" });
  await page.goto("/en/kundli");
  await pdf.click();
  const printed = () => page.evaluate(() => (window as unknown as { printed?: { title: string; text: string } }).printed);
  await expect.poll(async () => (await printed())?.title).toBe("AstraVvya_Kundli_Priya_Sharma");
  expect((await printed())!.text).toContain("Vimshottari dasha");
  // On paper there's only the report.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("heading", { name: "Lagna chart (North Indian)" })).toBeVisible();
  await expect(page.getByRole("tab").first()).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator(".print-report")).toBeHidden();
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".print-report")).toHaveCount(0);
  await expect(page).toHaveTitle(/^Kundli/);
});

test("matches two people", async ({ page }) => {
  await start(page, "/matching");
  const groom = page.getByRole("button", { name: /^Groom/i });
  const bride = page.getByRole("button", { name: /^Bride/i });
  const sheet = page.getByRole("dialog");
  await bride.click();
  await sheet.getByRole("button", { name: /^Priya/ }).click();
  await expect(page.getByRole("link", { name: "Check match" })).toHaveCount(0);
  await groom.click();
  await expect(sheet.getByRole("button", { name: /^Priya/ })).toBeDisabled();
  await sheet.getByRole("button", { name: "Enter new details" }).click();
  await fillBirthDetails(page, "Rohan");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/en\/matching$/);
  await expect(groom).toContainText("Rohan");
  await expect(bride).toContainText("Priya Sharma");
  const sent = page.waitForRequest((r) => /match-kundli/.test(r.url()) && r.method() === "POST");
  await page.getByRole("link", { name: "Check match" }).click();
  expect(Object.keys((await sent).postDataJSON()).sort()).toEqual(["bride_id", "groom_id"]);
  await expect(page.getByRole("img", { name: "Score 18 out of 36" })).toBeVisible();
  await expect(page.getByRole("row", { name: /Graha Maitri/ })).toContainText("5 / 5");
  await expect(page.getByText("Rohan")).toBeVisible();
});

test("asks the AI astrologer, up to the limit", async ({ page }) => {
  await start(page, "/ai-astrologer");
  const box = page.getByLabel("Ask about your chart…");
  await expect(page.getByText("1 free left")).toBeVisible();
  await page.getByRole("button", { name: "How will my career go this year?" }).click();
  await expect(page.getByText("Reading your chart…")).toBeVisible();
  await expect(page.getByText("Saturn supports patient work.")).toBeVisible();
  await expect(page.getByText("Answered by Vidya (AI)")).toBeVisible();
  await expect(page.getByText("₹5/question")).toBeVisible();
  await page.getByRole("button", { name: "Helpful", exact: true }).click();

  // Refused: the question comes back, and nothing is lost.
  await box.fill("Is premium better?");
  await box.press("Enter");
  await expect(page.getByText("You've used your free questions. Get Premium to keep asking.")).toBeVisible();
  await expect(box).toHaveValue("Is premium better?");
  await box.fill("Are you busy?");
  await box.press("Enter");
  await expect(page.getByText("Your last question is still being answered.")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Saturn supports patient work.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Helpful", exact: true })).toHaveAttribute("aria-pressed", "true");
  for (let i = 2; i <= 5; i++) {
    await box.fill(`Question ${i}`);
    await box.press("Enter");
    await expect(page.getByText(`About "Question ${i}"`, { exact: false })).toBeVisible();
  }
  await expect(page.getByText("You've reached today's question limit.", { exact: false })).toBeVisible();
  await expect(box).toBeDisabled();
  await page.getByRole("button", { name: "New conversation" }).click();
  await expect(page.getByRole("heading", { name: "Ask Vidya" })).toBeVisible();
});
