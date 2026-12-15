import { expect, test } from "@playwright/test";

test("legal pages are public, translated, and read every value from the wedding's configuration", async ({ page }) => {
  await page.goto("/fr/mentions-legales");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mentions légales");
  await expect(page.getByText("Site privé de mariage publié par Camille D. et Sacha M.")).toBeVisible();
  await page.getByRole("link", { name: "Confidentialité" }).click();
  await expect(page).toHaveURL(/\/fr\/confidentialite$/);
  await expect(page.getByText("supprimées le 31 octobre 2028 au plus tard")).toBeVisible();
  await expect(page.getByText("Effacés au bout de 30 jours.", { exact: false })).toBeVisible();
  // Nothing about the wedding itself before the code.
  const html = await page.content();
  for (const secret of ["Annecy", "Talloires", "2028-06"]) expect(html).not.toContain(secret);

  await page.getByRole("link", { name: "de", exact: true }).click();
  await expect(page).toHaveURL(/\/de\/datenschutz$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Datenschutz");
  await page.goto("/en/legal-notice");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Legal notice");
});

test("the theme colours of the wedding are applied", async ({ page }) => {
  await page.goto("/fr/acces");
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim());
  expect(primary).toBe("#1f2a44");
});
