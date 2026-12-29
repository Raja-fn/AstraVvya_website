import { expect, test as base, type Page } from "@playwright/test";

/** Fails a test on page errors or a missing translation. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (e) => problems.push(String(e)));
      page.on("console", (m) => {
        if (m.type() === "error" && /MISSING_MESSAGE|FORMATTING_ERROR|hydrat|Minified React/i.test(m.text())) {
          problems.push(m.text());
        }
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

let n = 0;
/** A fresh number per test, so tests never share data. */
export const newPhone = (ending = "10") =>
  `9${String(Date.now()).slice(-5)}${process.env.TEST_PARALLEL_INDEX ?? 0}${n++ % 10}${ending}`;

export async function signIn(page: Page, phone: string) {
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByLabel("6-digit code").fill("123456");
}

export async function fillBirthDetails(page: Page, name: string) {
  await page.getByLabel("Full name").fill(name);
  await page.getByText("Female", { exact: true }).click();
  await page.getByLabel("Date of birth").fill("1995-03-21");
  await page.getByLabel("Time of birth").fill("10:30");
  await page.getByLabel("Place of birth").fill("Pun");
  await page.getByRole("option", { name: "Pune, Maharashtra, India" }).click();
}

/** Signs in a new user with birth details, ending at [path]. */
export async function start(page: Page, path: string, name = "Priya Sharma") {
  await page.goto(`/en/login?next=${encodeURIComponent(path)}`);
  await signIn(page, newPhone());
  await expect(page.getByRole("heading", { name: "Enter your birth details" })).toBeVisible();
  await fillBirthDetails(page, name);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL((u) => u.pathname + u.search === `/en${path === "/" ? "" : path}`);
}
