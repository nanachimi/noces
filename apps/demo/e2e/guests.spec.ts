import { expect, type Locator, type Page, test } from "@playwright/test";
import { contextOptions, E2E, e2eLinks } from "./fixtures";

test.use({ locale: "fr-FR" });

/** Opens the menu button on phones. */
async function menu(page: Page) {
  const button = page.getByRole("button", { name: "Menu" });
  // Behind the button below 1024 px (decided by the width: the header may not be shown yet).
  if (page.viewportSize()!.width < 1024) {
    // Clicked once it responds: before hydration a click does nothing, or is replayed later.
    await expect(button).toHaveAttribute("data-hydrated", "true");
    if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
  }
  return page.getByRole("navigation", { name: "Menu principal" }).filter({ visible: true });
}

async function openLink(page: Page, path: string, locale = "fr") {
  await page.goto(`/${locale}${path}`);
  await expect(page.getByTestId("invite")).toBeVisible();
  // Until hydrated the button is a plain form: either way it opens the session.
  await page.getByRole("button", { name: locale === "fr" ? "Ouvrir l’invitation" : "Einladung öffnen" }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}$`));
}

/** "Yes" or "No" for one celebration of one person. */
async function answer(person: Locator, celebration: RegExp, value: "Oui" | "Non" | "Ja" | "Nein") {
  await person.getByRole("group", { name: celebration }).getByText(value, { exact: true }).click();
}

async function signInAdmin(page: Page) {
  await page.goto("/admin/login?lang=fr");
  const form = page.getByTestId("admin-login");
  await form.getByLabel("E-mail").fill(E2E.adminEmail);
  await form.getByLabel("Mot de passe").fill(E2E.adminPassword);
  await form.getByRole("button").click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("a personal link: who it is for, then the site and the answer, changed until the deadline", async ({ page }, testInfo) => {
  const links = e2eLinks(testInfo.project.name);
  await page.goto(`/fr${links.family}`);
  await expect(page.getByTestId("invite-for")).toHaveText(`Pour Famille Essai ${testInfo.project.name}`);
  // Showing the page opens nothing: the site still needs the button.
  await page.goto("/fr/programme");
  await expect(page).toHaveURL(/\/fr\/acces/);

  await openLink(page, links.family);
  const nav = await menu(page);
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Programme", "Infos pratiques", "FAQ", "Galerie", "Notre histoire", "Répondre"]);
  await nav.getByRole("link", { name: "Répondre" }).click();
  await expect(page).toHaveURL(/\/fr\/repondre$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Votre réponse");
  await expect(page.getByTestId("rsvp-deadline")).toHaveText(/30 avril 2028/);

  const form = page.getByTestId("rsvp-form");
  const people = form.getByTestId("rsvp-person");
  await expect(people).toHaveCount(2);
  await expect(people.nth(0).getByLabel("Prénom")).toHaveValue("Camille");
  // The civil ceremony asks no answer: only the ceremony and the reception.
  await expect(people.nth(0).getByRole("group")).toHaveText([/^Cérémonie, samedi 17 juin 2028/, /^Réception, samedi 17 juin 2028/]);

  // Incomplete: the errors are listed and focused.
  await form.getByRole("button", { name: "Envoyer ma réponse" }).click();
  const errors = form.getByTestId("rsvp-errors");
  await expect(errors).toBeFocused();
  await expect(errors.getByRole("listitem")).toHaveText([/Camille Essai.*Cérémonie/, /Camille Essai.*Réception/]);

  await answer(people.nth(0), /^Cérémonie/, "Oui");
  await answer(people.nth(0), /^Réception/, "Oui");
  await people.nth(1).getByLabel("Prénom").fill("Dominique");
  await people.nth(1).getByLabel("Nom (facultatif)").fill("Essai");
  await answer(people.nth(1), /^Cérémonie/, "Oui");
  await answer(people.nth(1), /^Réception/, "Non");
  await form.getByRole("button", { name: "Ajouter un enfant" }).click();
  await expect(form.getByRole("button", { name: "Ajouter un enfant" })).toHaveCount(0);
  const child = people.nth(2);
  await child.getByLabel("Prénom").fill("Lou");
  await answer(child, /^Cérémonie/, "Oui");
  await answer(child, /^Réception/, "Oui");
  await page.screenshot({ path: testInfo.outputPath("rsvp-form.png"), fullPage: true });
  await form.getByRole("button", { name: "Envoyer ma réponse" }).click();

  await expect(page).toHaveURL(/\/fr\/repondre\?saved=1$/);
  await expect(page.getByTestId("rsvp-saved")).toContainText("Votre réponse est enregistrée.");
  const summary = page.getByTestId("rsvp-summary");
  await expect(summary.getByRole("listitem")).toHaveText([/Camille Essai, Dominique Essai et Lou \(enfant\)$/, /Camille Essai et Lou \(enfant\)$/]);
  await page.screenshot({ path: testInfo.outputPath("rsvp-summary.png"), fullPage: true });

  // Changed: Dominique no longer comes to the ceremony.
  await summary.getByRole("link", { name: "Modifier ma réponse" }).click();
  await expect(people.nth(1).getByLabel("Prénom")).toHaveValue("Dominique");
  await expect(people.nth(1).getByRole("group", { name: /^Réception/ }).getByRole("radio", { name: "Non" })).toBeChecked();
  await answer(people.nth(1), /^Cérémonie/, "Non");
  await form.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(page.getByTestId("rsvp-summary").getByRole("listitem").first()).toHaveText(/Camille Essai et Lou \(enfant\)$/);
});

test("a link of another level and language answers only its celebrations; codes and unknown links cannot answer", async ({ page }, testInfo) => {
  const links = e2eLinks(testInfo.project.name);
  await openLink(page, links.ceremony, "de");
  await page.goto("/de/antworten");
  const people = page.getByTestId("rsvp-person");
  await expect(people).toHaveCount(1);
  await expect(people.first().getByRole("group")).toHaveText([/^Trauung, Samstag, 17\. Juni 2028/]);
  await expect(page.getByRole("heading", { name: "Kinder" })).toHaveCount(0);
  await answer(people.first(), /^Trauung/, "Ja");
  await page.getByRole("button", { name: "Antwort senden" }).click();
  await expect(page.getByTestId("rsvp-saved")).toContainText("Ihre Antwort ist gespeichert.");
  await expect(page.getByTestId("rsvp-summary").getByRole("listitem")).toHaveText([/^Trauung.*Dominique Essai$/]);

  // A collective code: no menu entry, the page sends to the personal link.
  await page.context().clearCookies();
  await page.goto("/fr/acces");
  await page.getByRole("textbox").fill(E2E.code);
  await page.getByRole("button", { name: "Entrer" }).click();
  await expect(page).toHaveURL(/\/fr$/);
  await expect((await menu(page)).getByRole("link", { name: "Répondre" })).toHaveCount(0);
  await page.goto("/fr/repondre");
  await expect(page.getByTestId("rsvp-unavailable")).toContainText("ouvrez le lien personnel");

  await page.goto("/fr/i/AAAAAAAAAAAAAAAAAAAAAA");
  await expect(page.getByTestId("invite-invalid")).toContainText("Ce lien ne fonctionne plus");
});

test("invitations in the back-office: create, send, answer, follow, new link, export, delete", async ({ page, browser }, testInfo) => {
  // The whole life of an invitation, in two browsers: longer than the default 30 seconds on phones.
  test.slow();
  const name = `Famille ${testInfo.project.name} ${Math.random().toString(36).slice(2, 6)}`;
  await signInAdmin(page);
  await page.getByRole("link", { name: "Invitations" }).first().click();
  await page.getByRole("link", { name: "Nouvelle invitation" }).click();
  const form = page.getByTestId("invitation-form");
  await form.getByLabel("Pour qui").fill(name);
  await form.getByLabel("Adultes dont le nom est connu").fill("Alix Martin\nNoa Martin");
  await form.getByLabel("Nombre d’adultes invités").fill("1");
  await form.getByLabel("Numéro WhatsApp (facultatif)").fill("06 12");
  await form.getByRole("button", { name: "Créer l’invitation" }).click();
  await expect(form.getByText("Il y a plus de noms d’adultes que d’adultes invités.", { exact: true })).toBeVisible();
  await expect(form.getByLabel("Nombre d’adultes invités")).toHaveAttribute("aria-invalid", "true");
  await form.getByLabel("Nombre d’adultes invités").fill("");
  await form.getByLabel("Numéro WhatsApp (facultatif)").fill("+33 6 39 98 00 99");
  await form.getByRole("button", { name: "Créer l’invitation" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  const url = (await page.getByTestId("invitation-url").textContent())!;
  expect(url).toMatch(/^http:\/\/camille-sacha\.localhost:\d+\/fr\/i\/[A-Za-z0-9_-]{22}$/);
  await expect(page.getByTestId("invitation-message")).toContainText(`Bonjour ${name},`);
  await expect(page.getByTestId("invitation-message")).toContainText(url);
  await expect(page.getByRole("link", { name: "Préparer dans WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/33639980099\?text=/);
  await page.getByRole("button", { name: "Marquer comme envoyée" }).click();
  await expect(page.getByTestId("invitation-tracking")).toContainText("Envoyée le");

  // The household opens its link and answers.
  const guest = await browser.newContext({ ...contextOptions(), locale: "fr-FR" });
  const guestPage = await guest.newPage();
  await openLink(guestPage, new URL(url).pathname.replace(/^\/fr/, ""));
  await guestPage.goto("/fr/repondre");
  const [alix, noa] = [guestPage.getByTestId("rsvp-person").nth(0), guestPage.getByTestId("rsvp-person").nth(1)];
  await answer(alix, /^Cérémonie/, "Oui");
  await answer(alix, /^Réception/, "Oui");
  await answer(noa, /^Cérémonie/, "Non");
  await answer(noa, /^Réception/, "Non");
  await guestPage.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await expect(guestPage.getByTestId("rsvp-saved")).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("invitation-tracking")).toContainText("Ouverte 1 fois");
  await expect(page.getByTestId("invitation-answer")).toContainText("Alix Martin");
  await page.goto(`/admin/invitations?stage=answered&q=${encodeURIComponent(name)}`);
  await expect(page.getByTestId("invitation-row")).toHaveCount(1);
  await page.goto("/admin/answers");
  await expect(page.getByTestId("answers-reception")).toContainText(`Alix Martin · ${name}`);
  const csv = await page.request.get("/admin/answers/export");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toBe("text/csv; charset=utf-8");
  expect(await csv.text()).toContain(`"${name}","Alix","Martin","","oui","oui"`);
  expect((await guestPage.request.get("/admin/answers/export", { maxRedirects: 0 })).status()).toBe(302);

  // A new link: the old one stops, its session ends.
  await page.goto("/admin/invitations");
  await page.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Créer un nouveau lien" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Nouveau lien créé" })).toBeVisible();
  await expect(page.getByTestId("invitation-url")).not.toHaveText(url);
  await guestPage.goto("/fr/repondre");
  await expect(guestPage).toHaveURL(/\/fr\/acces\?ended=1$/);
  await guestPage.goto(url);
  await expect(guestPage.getByTestId("invite-invalid")).toBeVisible();
  await guest.close();

  // Deleting asks for a confirmation.
  const remove = page.getByTestId("invitation-delete");
  await remove.getByRole("button", { name: "Supprimer l’invitation" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Cochez la case pour confirmer la suppression." })).toBeVisible();
  await page.getByTestId("invitation-delete").getByLabel("Je confirme la suppression de cette invitation").check();
  await page.getByTestId("invitation-delete").getByRole("button", { name: "Supprimer l’invitation" }).click();
  await expect(page).toHaveURL(/\/admin\/invitations\?notice=deleted$/);
  await expect(page.getByRole("link", { name })).toHaveCount(0);
  await page.goto("/admin/journal");
  await expect(page.getByText(new RegExp(`Invitation\\W+${name}\\W+supprimée`))).toBeVisible();
});
