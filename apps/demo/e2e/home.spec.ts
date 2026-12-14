import { expect, test } from "@playwright/test";

test("the home page shows the couple and the celebrations from wedding.config.ts", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Camille & Sacha");
  await expect(page.getByTestId("celebrations").getByRole("listitem")).toHaveText([
    "Mariage civil · 2028-06-16 · Annecy",
    "Cérémonie · 2028-06-17 · Talloires",
    "Réception · 2028-06-17 · Talloires",
  ]);
  await expect(page).toHaveTitle("C&S");
});
