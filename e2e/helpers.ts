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

const API = "http://localhost:54399/rest/v1/";
/** The signed-in user's id and token. */
const session = (page: Page) =>
  page.evaluate(() => {
    const cookie = document.cookie.split("; ").filter((c) => c.startsWith("sb-"))
      .map((c) => decodeURIComponent(c.split("=").slice(1).join("="))).join("").replace(/^base64-/, "");
    const token: string = JSON.parse(atob(cookie.replace(/-/g, "+").replace(/_/g, "/"))).access_token;
    return { token, id: JSON.parse(atob(token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))).sub as string };
  });
export const userId = async (page: Page) => (await session(page)).id;

/** Adds a row as the signed-in user. */
export async function save(page: Page, table: string, row: object) {
  const { token } = await session(page);
  const headers = { authorization: `Bearer ${token}`, accept: "application/vnd.pgrst.object+json" };
  const r = await page.request.post(API + table, { headers, data: row });
  expect(r.status()).toBe(201);
  return r.json();
}
/** The rows of a table that the signed-in user may see. */
export async function read(page: Page, table: string, query = "") {
  const { token } = await session(page);
  const r = await page.request.get(`${API}${table}?${query}`, { headers: { authorization: `Bearer ${token}` } });
  return (await r.json()) as Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
}
/** Changes a row the signed-in user may see, as an admin would. */
export async function change(page: Page, table: string, id: string, row: object) {
  const { token } = await session(page);
  const r = await page.request.patch(`${API}${table}?id=eq.${id}`, { headers: { authorization: `Bearer ${token}` }, data: row });
  expect(r.ok()).toBe(true);
}

/** Signs in a new pandit who takes chats. */
export async function startPandit(page: Page, name: string, more: object = {}) {
  await page.goto("/en/login?next=/profile");
  await signIn(page, newPhone("99"));
  await expect(page.getByRole("link", { name: "Pandit dashboard" })).toBeVisible();
  const id = await userId(page);
  await save(page, "astrologers", {
    id, display_name: name, status: "online", bio: "", photo_url: null, skills: ["Vastu"], languages: ["Hindi"],
    experience_years: 5, chat_rate_paise: 1500, rating_avg: 0, rating_count: 0, orders_count: 0, busy_until: null,
    is_verified: true, can_post: true, ...more,
  });
  return id;
}
