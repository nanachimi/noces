import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { contextOptions, E2E, weddingUrl } from "./fixtures";

/*
 * Two weddings on one platform: each at its own address, with its own languages, colours, codes,
 * sessions, accounts and data; nothing of one ever reaches the other.
 */

const noa = weddingUrl(E2E.otherHost);

async function enter(page: Page, code: string, label = "Invitation code", button = "Enter") {
  await page.getByLabel(label).fill(code);
  await page.getByRole("button", { name: button }).click();
}

async function signInAdmin(page: Page, base: string, email: string) {
  await page.goto(`${base}/admin/login?lang=en`);
  const form = page.getByTestId("admin-login");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password").fill(E2E.adminPassword);
  await form.getByRole("button").click();
}

/** A cookie of one wedding, copied by hand to the other's address. */
async function carryCookie(context: BrowserContext, name: string) {
  const cookie = (await context.cookies(weddingUrl(E2E.host))).find((c) => c.name === name);
  expect(cookie, name).toBeDefined();
  await context.addCookies([{ name, value: cookie!.value, domain: E2E.otherHost, path: "/" }]);
}

test("each wedding at its own address, with its own languages and colours; no wedding elsewhere", async ({ page }) => {
  await page.goto(`${noa}/`);
  await expect(page).toHaveURL(`${noa}/en/access?next=%2Fen`);
  await expect(page).toHaveTitle("Access · N&E");
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim());
  expect(primary).toBe("#2f4a3a");
  await expect(page.getByRole("navigation", { name: "Language" }).getByRole("link")).toHaveText(["en", "fr"]);
  // German is not one of its languages: its home in English.
  await page.goto(`${noa}/de/zugang`);
  await expect(page).toHaveURL(`${noa}/en/access?next=%2Fen`);
  for (const secret of ["Camille", "Sacha", "Annecy"]) expect(await page.content()).not.toContain(secret);

  const unknown = await page.request.get(`${weddingUrl("nobody.localhost")}/fr`, { maxRedirects: 0 });
  expect(unknown.status()).toBe(404);
  // The wedding comes from the address only: a header naming another changes nothing.
  const spoofed = await (await page.request.get("/fr/acces", { headers: { "x-noces-wedding": "noa-eli", "x-forwarded-host": E2E.otherHost } })).text();
  expect(spoofed).toContain("C&amp;S");
  expect(spoofed).not.toContain("N&amp;E");
});

test("a code opens only its own wedding", async ({ page }) => {
  await page.goto(`${noa}/en`);
  await enter(page, E2E.code);
  await expect(page.getByTestId("gate-code").getByRole("alert")).toHaveText("This code is not recognised. Please check your invitation and try again.");
  await enter(page, E2E.otherCode);
  await expect(page).toHaveURL(`${noa}/en`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Noa & Eli");
  await expect(page.getByTestId("celebrations").getByRole("heading")).toHaveText(["Party"]);
  for (const secret of ["Camille", "Sacha", "Annecy", "Talloires"]) expect(await page.content()).not.toContain(secret);
  // Its own pages only: the demo's gallery does not exist here.
  expect((await page.request.get(`${noa}/en/gallery`)).status()).toBe(404);
});

test("a guest session of one wedding opens nothing at another, even copied there", async ({ page, context }) => {
  await page.goto("/fr/acces");
  await enter(page, E2E.code, "Code d’invitation", "Entrer");
  await expect(page).toHaveURL(/\/fr$/);
  await page.goto(`${noa}/en`);
  await expect(page).toHaveURL(`${noa}/en/access?next=%2Fen`);
  await carryCookie(context, "noces_session");
  await page.goto(`${noa}/en`);
  await expect(page).toHaveURL(`${noa}/en/access?next=%2Fen`);
  expect((await page.request.get(`${noa}/api/calendar/party`)).status()).toBe(401);
});

test("an account manages only its weddings; its session is worth nothing elsewhere", async ({ browser }) => {
  // An account of the demo wedding is refused at the other's back-office, with the usual message.
  const context = await browser.newContext({ ...contextOptions(), locale: "en-GB" });
  const page = await context.newPage();
  await signInAdmin(page, noa, E2E.adminEmail);
  await expect(page.getByTestId("admin-login").getByRole("alert")).toHaveText("Incorrect email or password.");
  // Signed in at the demo wedding, its session copied to the other's address: sign-in page.
  await signInAdmin(page, weddingUrl(E2E.host), E2E.adminEmail);
  await expect(page).toHaveURL(/\/admin$/);
  await carryCookie(context, "noces_admin");
  await page.goto(`${noa}/admin/invitations`);
  await expect(page).toHaveURL(`${noa}/admin/login`);
  await context.close();

  // The other wedding's own account sees only its own invitations.
  const other = await browser.newContext({ ...contextOptions(E2E.otherHost), locale: "en-GB" });
  const otherPage = await other.newPage();
  await signInAdmin(otherPage, noa, E2E.otherAdminEmail);
  await expect(otherPage).toHaveURL(`${noa}/admin`);
  await otherPage.goto(`${noa}/admin/invitations`);
  await expect(otherPage.getByRole("heading", { level: 1 })).toHaveText("Invitations");
  await expect(otherPage.getByTestId("invitation-row")).toHaveCount(0);
  await otherPage.goto(`${noa}/admin/codes`);
  await expect(otherPage.getByTestId("code-row")).toHaveCount(1);
  await expect(otherPage.getByTestId("code-row")).toContainText("E2E Noa");
  await other.close();
});
