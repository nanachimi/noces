import { expect, test } from "@playwright/test";
import { E2E } from "./fixtures";

test.use({ locale: "fr-FR" });

test("appearance: the wedding's theme, the ready-made themes and every component; the window keeps and gives back the focus", async ({ page }, testInfo) => {
  await page.goto("/admin/login?lang=fr");
  const form = page.getByTestId("admin-login");
  await form.getByLabel("E-mail").fill(E2E.adminEmail);
  await form.getByLabel("Mot de passe").fill(E2E.adminPassword);
  await form.getByRole("button").click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/design");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Apparence");
  await expect(page.getByTestId("design-preset")).toHaveText("Classique");
  await expect(page.getByTestId("design-presets").getByRole("listitem")).toHaveCount(4);
  await expect(page.getByTestId("design-contrast").getByRole("listitem")).toHaveCount(9);
  await expect(page.getByTestId("design-contrast").getByText(/· Lisible$/)).toHaveCount(9);
  // Fields carry their hint and error.
  await expect(page.getByLabel("Un champ", { exact: true })).toHaveAccessibleDescription("Une indication sous le libellé.");
  await expect(page.getByLabel("Un champ à corriger")).toHaveAttribute("aria-invalid", "true");

  const opener = page.getByTestId("design-dialog-open");
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Une fenêtre" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Fermer" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await page.screenshot({ path: testInfo.outputPath("design.png"), fullPage: true });
});
