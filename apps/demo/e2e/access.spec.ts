import { expect, type Page, test } from "@playwright/test";
import { E2E } from "./fixtures";

async function enter(page: Page, code: string) {
  await page.getByLabel("Code d’invitation").fill(code);
  await page.getByRole("button", { name: "Entrer" }).click();
}

test("without a session every page leads to the access screen, which reveals nothing", async ({ page }, testInfo) => {
  await page.goto("/fr");
  await expect(page).toHaveURL(/\/fr\/acces\?next=%2Ffr$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Une invitation");
  const html = await page.content();
  for (const secret of ["Annecy", "Talloires", "2028", "Camille", "Sacha"]) expect(html).not.toContain(secret);
  expect((await page.request.get("/api/anything")).status()).toBe(401);
  await page.screenshot({ path: testInfo.outputPath("access.png"), fullPage: true });
});

test("a wrong code is refused; a test code opens the whole wedding and goes back where asked", async ({ page }) => {
  await page.goto("/fr");
  await enter(page, "pas-le-bon");
  await expect(page.getByTestId("gate-code").getByRole("alert")).toHaveText("Ce code n’est pas reconnu. Vérifiez votre invitation et réessayez.");
  await enter(page, E2E.code.toLowerCase());
  await expect(page).toHaveURL(/\/fr$/);
  await expect(page.getByTestId("celebrations").getByRole("heading")).toHaveText(["Mariage civil", "Cérémonie", "Réception"]);
  await expect(page.getByTestId("home-dates")).toHaveText("16 juin · 17 juin 2028");
  // With a session, the access screen sends home.
  await page.goto("/fr/acces");
  await expect(page).toHaveURL(/\/fr$/);
});

test("an access level only receives its celebrations, decided on the server", async ({ page }) => {
  await page.goto("/fr/acces");
  await enter(page, E2E.ceremonyCode);
  await expect(page.getByTestId("celebrations").getByRole("heading")).toHaveText(["Cérémonie"]);
  await expect(page.getByTestId("home-dates")).toHaveText("17 juin 2028");
  const html = await page.content();
  for (const hidden of ["Mariage civil", "Hôtel de Ville", "16 juin", "Réception"]) expect(html).not.toContain(hidden);
});

test("an ordinary collective code asks for a first and last name before opening", async ({ page }) => {
  await page.goto("/fr/acces");
  await enter(page, E2E.namedCode);
  const form = page.getByTestId("gate-name");
  await expect(form).toBeVisible();
  await form.getByRole("button", { name: "Entrer" }).click();
  await expect(form.getByRole("alert")).toHaveText("Indiquez votre prénom et votre nom.");
  await form.getByLabel("Prénom").fill("Léa");
  await form.getByLabel("Nom", { exact: true }).fill("Martin");
  await form.getByRole("button", { name: "Entrer" }).click();
  await expect(page.getByTestId("celebrations")).toBeVisible();
});

test("translated addresses and language switch; signing out closes the session", async ({ page }) => {
  await page.goto("/de");
  await expect(page).toHaveURL(/\/de\/zugang\?next=%2Fde$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Eine Einladung");
  await page.getByRole("link", { name: "en", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/access$/);
  await page.getByLabel("Invitation code").fill(E2E.code);
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByTestId("celebrations").getByRole("heading").first()).toHaveText("Civil ceremony");
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/en\/access$/);
  await page.goto("/en");
  await expect(page).toHaveURL(/\/en\/access/);
});
