import { expect, type Page, test } from "@playwright/test";
import { E2E } from "./fixtures";

// The sign-in page follows the browser language: French here.
test.use({ locale: "fr-FR" });

async function signIn(page: Page, email: string = E2E.adminEmail) {
  await page.goto("/admin/login?lang=fr");
  const form = page.getByTestId("admin-login");
  await form.getByLabel(/E-mail|E-Mail/).fill(email);
  await form.getByLabel(/Mot de passe|Passwort/).fill(E2E.adminPassword);
  await form.getByRole("button").click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("the back-office needs its own session: guest session or nothing → sign-in page; wrong password refused", async ({ page }) => {
  await page.goto("/admin/codes");
  await expect(page).toHaveURL(/\/admin\/login$/);
  const form = page.getByTestId("admin-login");
  await form.getByLabel("E-mail").fill(E2E.adminEmail);
  await form.getByLabel("Mot de passe").fill("wrong-password-1234");
  await form.getByRole("button", { name: "Se connecter" }).click();
  await expect(form.getByRole("alert")).toHaveText("E-mail ou mot de passe incorrect.");
});

test("collective codes: create, then the code opens the site; rename, change, disable; journal", async ({ page, browser, baseURL }, testInfo) => {
  const label = `Groupe ${testInfo.project.name} ${Math.random().toString(36).slice(2, 6)}`;
  const value = `G-${testInfo.project.name}-${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
  await signIn(page);
  await expect(page.getByTestId("dashboard")).toBeVisible();
  await page.goto("/admin/codes/new");
  const form = page.getByTestId("code-form");
  await form.getByLabel("Pour qui").fill(label);
  await form.getByLabel(/Code à communiquer/).fill("court");
  await form.getByRole("button", { name: "Créer le code" }).click();
  await expect(form.getByRole("alert")).toContainText("6 caractères au moins");
  await form.getByLabel(/Code à communiquer/).fill(value);
  await form.getByLabel("Cérémonie seule").check();
  await form.getByRole("button", { name: "Créer le code" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(label);
  await expect(page.getByRole("status")).toHaveText("Code créé : communiquez-le au groupe.".replace(" :", " :"));
  await expect(page.getByTestId("code-value")).toHaveText(value);

  // A guest enters with it: name asked (not a test code), listed on the code's page.
  const guest = await browser.newContext({ baseURL });
  const guestPage = await guest.newPage();
  await guestPage.goto("/fr/acces");
  await guestPage.getByLabel("Code d’invitation").fill(value);
  await guestPage.getByRole("button", { name: "Entrer" }).click();
  const nameForm = guestPage.getByTestId("gate-name");
  await nameForm.getByLabel("Prénom").fill("Noé");
  await nameForm.getByLabel("Nom", { exact: true }).fill("Essai");
  await nameForm.getByRole("button", { name: "Entrer" }).click();
  await expect(guestPage.getByTestId("celebrations").getByRole("listitem")).toHaveText(["Cérémonie · 2028-06-17 · Talloires"]);
  // A guest session gives no access to the back-office.
  await guestPage.goto("/admin");
  await expect(guestPage).toHaveURL(/\/admin\/login$/);

  await page.reload();
  await expect(page.getByTestId("code-entries")).toContainText("Noé Essai");

  // Disabled: the guest's session closes on the next request.
  await page.getByTestId("code-actions").getByRole("button", { name: "Désactiver" }).click();
  await expect(page.getByRole("status")).toContainText("Code désactivé");
  await guestPage.goto("/fr");
  await expect(guestPage).toHaveURL(/\/fr\/acces/);
  await guest.close();

  await page.getByTestId("code-rename").getByRole("textbox").fill(`${label} bis`);
  await page.getByTestId("code-rename").getByRole("button", { name: "Renommer" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${label} bis`);

  await page.goto("/admin/codes");
  await expect(page.getByTestId("code-row").filter({ hasText: `${label} bis` }).getByTestId("code-row-value")).toHaveText(value);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: testInfo.outputPath("codes.png"), fullPage: true });

  await page.goto("/admin/journal");
  const log = page.getByTestId("audit-log");
  await expect(log).toContainText(`Code collectif créé : ${label}`);
  // Entries show the code's current name.
  await expect(log).toContainText(`Noé Essai est entré(e) sur le site avec le code « ${label} bis »`);
  await expect(log).toContainText(`Code « ${label} » renommé en « ${label} bis »`);
});

test("profile: the account's language applies to the whole back-office; sign out", async ({ page }, testInfo) => {
  await signIn(page, E2E.adminDeEmail(testInfo.project.name));
  await expect(page.getByRole("navigation", { name: "Verwaltung" })).toContainText("Gruppencodes");
  await page.getByTestId("profile-button").click();
  await expect(page.getByTestId("admin-name")).toHaveText("Konto");
  await page.getByTestId("profile-menu").getByRole("link", { name: "Profil" }).click();
  await page.getByRole("radio", { name: "English" }).check();
  await page.getByRole("button", { name: "Sprache ändern" }).click();
  await expect(page.getByRole("status")).toHaveText("Language saved.");
  await expect(page.getByRole("navigation", { name: "Back-office" })).toContainText("Group codes");
  await page.getByRole("radio", { name: "Deutsch" }).check();
  await page.getByRole("button", { name: "Change language" }).click();
  await expect(page.getByRole("status")).toHaveText("Sprache gespeichert.");
  await page.getByTestId("profile-button").click();
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
