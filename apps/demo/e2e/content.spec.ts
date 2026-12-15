import { expect, type Page, test } from "@playwright/test";
import { contextOptions, E2E } from "./fixtures";

async function signIn(page: Page, code: string, locale = "fr") {
  await page.goto(locale === "fr" ? "/fr/acces" : `/${locale}/access`);
  await page.getByRole("textbox").fill(code);
  await page.getByRole("button").filter({ hasText: /Entrer|Enter|Eintreten/ }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}$`));
}

/** Opens the menu button on phones. */
async function openMenu(page: Page, name: string) {
  const button = page.getByRole("button", { name });
  // Behind the button below 1024 px (decided by the width: the header may not be shown yet).
  if (page.viewportSize()!.width >= 1024) return;
  // Clicked once it responds: before hydration a click does nothing, or is replayed later.
  await expect(button).toHaveAttribute("data-hydrated", "true");
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
}

/** The main menu: inline on large screens, behind "Menu" on phones. */
async function menu(page: Page) {
  await openMenu(page, "Menu");
  return page.getByRole("navigation", { name: "Menu principal" }).filter({ visible: true });
}

test("the whole wedding: menu, home and programme with times, venues and calendar files", async ({ page }, testInfo) => {
  await signIn(page, E2E.code);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Camille & Sacha");
  await expect(page.getByTestId("footer-dates")).toHaveText("16 juin · 17 juin 2028");
  const nav = await menu(page);
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Programme", "Infos pratiques", "FAQ", "Galerie", "Notre histoire"]);
  await nav.getByRole("link", { name: "Programme" }).click();
  await expect(page).toHaveURL(/\/fr\/programme$/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Mariage civil", "Cérémonie", "Réception"]);

  const civil = page.getByTestId("celebration-civil");
  await expect(civil.getByTestId("celebration-time")).toHaveText("À 15 h");
  await expect(civil.getByTestId("celebration-venue")).toContainText("Place de l’Hôtel-de-Ville, 74000");
  await expect(civil.getByTestId("map-links").getByRole("link")).toHaveCount(2);
  const ceremony = page.getByTestId("celebration-ceremony");
  await expect(ceremony.getByTestId("celebration-time")).toHaveText("Horaire à confirmer");
  await expect(ceremony.getByTestId("celebration-venue")).toContainText("Lieu exact à confirmer");
  await expect(ceremony.getByTestId("map-links")).toHaveCount(0);
  await expect(page.getByTestId("celebration-reception").getByTestId("celebration-steps").getByRole("listitem")).toHaveCount(4);
  await expect(page.getByTestId("celebration-reception").getByTestId("celebration-venue")).not.toContainText("Domaine du Lac");
  await page.screenshot({ path: testInfo.outputPath("programme.png"), fullPage: true });

  const timed = await page.request.get("/api/calendar/civil?locale=fr");
  expect(timed.status()).toBe(200);
  expect(timed.headers()["content-type"]).toBe("text/calendar; charset=utf-8");
  const ics = (await timed.text()).replace(/\r\n /g, "");
  expect(ics).toContain("DTSTART:20280616T130000Z\r\nDTEND:20280616T134500Z");
  expect(ics).toContain("SUMMARY:Mariage civil · Camille & Sacha");
  expect(ics).toMatch(/URL:http:\/\/camille-sacha\.localhost:\d+\/fr\/programme#civil/);
  const allDay = await (await page.request.get("/api/calendar/ceremony?locale=de")).text();
  expect(allDay).toContain("DTSTART;VALUE=DATE:20280617");
  expect(allDay).toContain("DESCRIPTION:Uhrzeit folgt");
  expect((await page.request.get("/api/calendar/brunch")).status()).toBe(404);
});

test("an access level only receives what it may see: pages, calendar files and pictures", async ({ page, browser }) => {
  // A whole-wedding session can load the reception garden; a ceremony-only one cannot.
  const whole = await browser.newContext(contextOptions());
  const wholePage = await whole.newPage();
  await signIn(wholePage, E2E.code);
  await wholePage.goto("/fr/galerie");
  await expect(wholePage.getByTestId("gallery-grid").getByRole("listitem")).toHaveCount(6);
  const garden = await wholePage.getByRole("img", { name: "Le jardin de la réception et sa tente" }).getAttribute("src");
  expect(garden).toMatch(/^\/private\/_gen\/[0-9a-f]{16}-\d+\.webp$/);
  const fromWhole = await wholePage.request.get(garden!);
  expect(fromWhole.status()).toBe(200);
  expect(fromWhole.headers()["content-type"]).toBe("image/webp");
  expect(fromWhole.headers()["cache-control"]).toBe("private, max-age=31536000, immutable");
  await whole.close();

  await signIn(page, E2E.ceremonyCode);
  const nav = await menu(page);
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Programme", "Infos pratiques", "FAQ", "Galerie", "Notre histoire"]);
  expect((await page.request.get(garden!)).status()).toBe(404);
  expect((await page.request.get("/api/calendar/reception?locale=fr")).status()).toBe(404);
  expect((await page.request.get("/api/calendar/ceremony?locale=fr")).status()).toBe(200);
  // Sources and the manifest are never served, whoever asks.
  for (const path of ["/private/gallery/01-mountains.jpg", "/private/_gen/manifest.json", "/private/_gen/../gallery/01-mountains.jpg"]) {
    expect((await page.request.get(path)).status(), path).toBe(404);
  }

  await page.goto("/fr/programme");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Cérémonie"]);
  await page.goto("/fr/galerie");
  await expect(page.getByTestId("gallery-grid").getByRole("listitem")).toHaveCount(5);
  await page.goto("/fr/faq");
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["En général"]);
  await page.goto("/fr/infos-pratiques");
  await expect(page.getByTestId("info-parking")).toHaveCount(0);
  await expect(page.getByTestId("info-contacts")).toContainText("Léa");
  await expect(page.getByTestId("info-contacts")).not.toContainText("Organisation");
  const html = await page.content();
  for (const secret of ["Mariage civil", "Hôtel de Ville", "Réception", "Domaine du Lac", "organisation@example.com", "jardin de la réception"]) expect(html).not.toContain(secret);
});

test("practical information, FAQ and story", async ({ page }) => {
  await signIn(page, E2E.code);
  await page.goto("/fr/infos-pratiques");
  await expect(page.getByTestId("info-toc").getByRole("link")).toHaveText(["01Se rendre aux célébrations", "02Venir en train", "03Stationnement", "04Où dormir", "05Contacts"]);
  await expect(page.getByTestId("venue-civil").getByTestId("map-links")).toBeVisible();
  await expect(page.getByTestId("info-accommodation").getByTestId("block-place")).toHaveCount(2);
  await expect(page.getByTestId("info-contacts").getByRole("link", { name: "Écrire à Léa sur WhatsApp (s’ouvre dans un nouvel onglet)" })).toHaveAttribute(
    "href",
    "https://wa.me/33639980001",
  );

  await page.goto("/fr/faq");
  const first = page.locator("#faq-children");
  await expect(first).toHaveAttribute("open", "");
  const travel = page.locator("#faq-getting-there");
  await travel.getByText("Comment venir").click();
  await travel.getByRole("link", { name: "Venir en train" }).click();
  await expect(page).toHaveURL(/\/fr\/infos-pratiques#transport$/);

  await page.goto("/fr/notre-histoire");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Notre histoire");
  await expect(page.getByTestId("story").getByRole("blockquote")).toContainText("Je crois que ceci est à vous");
  await expect(page).toHaveTitle("Notre histoire · C&S");
});

test("gallery viewer: opens, moves with the keyboard, closes and gives focus back", async ({ page }) => {
  await signIn(page, E2E.code);
  await page.goto("/fr/galerie");
  const second = page.getByRole("button", { name: "Agrandir la photo 2 sur 6" });
  await second.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toHaveAccessibleName("Photo 2 sur 6");
  await expect(viewer.getByRole("img")).toHaveAccessibleName("Un voilier sur le lac au coucher du soleil");
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("img")).toHaveAccessibleName("Une prairie fleurie");
  await viewer.getByRole("button", { name: "Photo précédente" }).click();
  await expect(viewer.getByRole("img")).toHaveAccessibleName("Un voilier sur le lac au coucher du soleil");
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(second).toBeFocused();
});

test("translated addresses of the module and language switch on the same page", async ({ page }) => {
  await signIn(page, E2E.code, "de");
  await page.goto("/de/programm");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Programm");
  await expect(page.getByTestId("celebration-civil").getByTestId("celebration-time")).toHaveText("Um 15:00 Uhr");
  await openMenu(page, "Menü");
  await page.getByRole("link", { name: "en (English)" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/en\/programme$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Programme");
  await page.goto("/en/our-story");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Our story");
  // Without a session, every page of the module and its routes are closed.
  await page.context().clearCookies();
  await page.goto("/fr/galerie");
  await expect(page).toHaveURL(/\/fr\/acces\?next=%2Ffr%2Fgalerie$/);
  expect((await page.request.get("/api/calendar/civil")).status()).toBe(401);
  expect((await page.request.get("/private/_gen/0000000000000000-480.webp")).status()).toBe(401);
});
