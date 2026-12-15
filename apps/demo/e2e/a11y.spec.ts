import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { E2E, e2eLinks, weddingUrl } from "./fixtures";

/*
 * Automatic accessibility checks (axe-core, WCAG 2.2 A and AA) of every kind of page, on a phone
 * and on a computer, in both demo weddings (two themes). Automatic checks find about a third of the
 * problems: keyboard, screen-reader and zoom checks by hand stay necessary.
 */

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectAccessible(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.help}\n${v.nodes.map((n) => `    ${n.target.join(" ")}`).join("\n")}`);
  expect(summary, `${name}: ${page.url()}`).toEqual([]);
}

async function visit(page: Page, path: string, name = path) {
  await page.goto(path);
  await expectAccessible(page, name);
}

test("guest site: access screen, legal pages, every page behind the code", async ({ page }) => {
  await visit(page, "/fr/acces");
  await visit(page, "/fr/mentions-legales");
  await visit(page, "/de/datenschutz");
  await page.goto("/fr/acces");
  await page.getByLabel("Code d’invitation").fill(E2E.code);
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page).toHaveURL(/\/fr$/);
  await expectAccessible(page, "home");
  for (const path of ["/fr/programme", "/fr/infos-pratiques", "/fr/faq", "/fr/galerie", "/fr/notre-histoire", "/en/our-story", "/fr/repondre"]) await visit(page, path);
  // The gallery viewer, open.
  await page.goto("/fr/galerie");
  await page.getByTestId("gallery-grid").getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectAccessible(page, "gallery viewer");
});

test("personal link and answer form", async ({ page }, testInfo) => {
  const links = e2eLinks(testInfo.project.name);
  await visit(page, `/fr${links.ceremony}`, "invitation");
  await visit(page, "/fr/i/AAAAAAAAAAAAAAAAAAAAAA", "replaced link");
  await page.goto(`/fr${links.ceremony}`);
  await page.getByRole("button", { name: "Ouvrir l’invitation" }).click();
  await expect(page).toHaveURL(/\/fr$/);
  await visit(page, "/fr/repondre", "answer form");
});

test("the other wedding, in its own theme", async ({ page }) => {
  const noa = weddingUrl(E2E.otherHost);
  await visit(page, `${noa}/en/access`);
  await page.getByLabel("Invitation code").fill(E2E.otherCode);
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page).toHaveURL(`${noa}/en`);
  await expectAccessible(page, "home");
  await visit(page, `${noa}/en/faq`);
});

test("back-office: sign-in and every page", async ({ page }) => {
  test.slow();
  await visit(page, "/admin/login?lang=fr");
  const form = page.getByTestId("admin-login");
  await form.getByLabel("E-mail").fill(E2E.adminEmail);
  await form.getByLabel("Mot de passe").fill(E2E.adminPassword);
  await form.getByRole("button").click();
  await expect(page).toHaveURL(/\/admin$/);
  await expectAccessible(page, "dashboard");
  for (const path of ["/admin/invitations", "/admin/invitations/new", "/admin/answers", "/admin/codes", "/admin/codes/new", "/admin/journal", "/admin/profile", "/admin/design"]) await visit(page, path);
  await page.goto("/admin/invitations");
  await page.getByTestId("invitation-row").first().getByRole("link").click();
  await expect(page.getByTestId("invitation-url")).toBeVisible();
  await expectAccessible(page, "invitation");
  await page.goto("/admin/codes");
  await page.getByTestId("code-row").first().getByRole("link").click();
  await expectAccessible(page, "code");
  // The catalogue's window, open.
  await page.goto("/admin/design");
  await page.getByTestId("design-dialog-open").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectAccessible(page, "dialog");
});
