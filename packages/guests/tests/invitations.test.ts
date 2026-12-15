import { findPersonalLink, linkToken } from "@noces/core/access";
import { accessCodes } from "@noces/core/db";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { households } from "../src/db/schema";
import { type InvitationInput, normalizePhone, parseInvitationForm, splitName } from "../src/invitations/form";
import { fillMessage, mailtoUrl, whatsappUrl } from "../src/invitations/message";
import { answersCsv, csvCell, invitedCount, matchesQuery, stageOf, tallies } from "../src/invitations/report";
import { createInvitation, deleteInvitation, getInvitation, listInvitations, markSent, regenerateLink, updateInvitation } from "../src/invitations/store";
import { householdOfCode, peopleOf, saveAnswer } from "../src/rsvp/store";
import { testDb } from "./db";

const options = { levels: ["all", "ceremony"], locales: ["fr", "en"], maxPeople: 12 };
const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ name: "Famille Martin", level: "all", locale: "fr", ...values })) data.set(key, value);
  return data;
};
const input = (over: Partial<InvitationInput> = {}): InvitationInput => ({
  name: "Famille Martin",
  level: "all",
  locale: "fr",
  adultNames: ["Camille Martin"],
  childNames: [],
  adults: 2,
  children: 0,
  email: null,
  phone: null,
  notes: null,
  ...over,
});

describe("invitation form", () => {
  it("names one per line, numbers default to the names, phone and e-mail normalised", () => {
    const result = parseInvitationForm(form({ adultNames: "Camille  Martin\n\nDominique de la Tour\n", childNames: "Lou", email: " Camille@Example.com ", phone: "0033 6 12 34 56 78" }), options);
    expect(result).toEqual({
      ok: true,
      data: {
        name: "Famille Martin",
        level: "all",
        locale: "fr",
        adultNames: ["Camille Martin", "Dominique de la Tour"],
        childNames: ["Lou"],
        adults: 2,
        children: 1,
        email: "camille@example.com",
        phone: "+33612345678",
        notes: null,
      },
    });
    // No name known: one adult.
    expect(parseInvitationForm(form({}), options)).toMatchObject({ ok: true, data: { adults: 1, children: 0, adultNames: [] } });
  });

  it("refuses fewer invited than names, too many people, unknown level or language, bad contacts", () => {
    expect(parseInvitationForm(form({ adultNames: "A a\nB b", adults: "1" }), options)).toEqual({ ok: false, errors: { adults: "adultsFewer" } });
    expect(parseInvitationForm(form({ childNames: "C", children: "0" }), options)).toEqual({ ok: false, errors: { children: "childrenFewer" } });
    expect(parseInvitationForm(form({ adults: "10", children: "3" }), options)).toEqual({ ok: false, errors: { adults: "tooMany" } });
    expect(parseInvitationForm(form({ adults: "two" }), options)).toEqual({ ok: false, errors: { adults: "adults" } });
    expect(parseInvitationForm(form({ name: "M", level: "vip", locale: "de", email: "nope", phone: "06 12 34 56 78" }), options)).toEqual({
      ok: false,
      errors: { name: "name", level: "level", locale: "locale", email: "email", phone: "phone" },
    });
  });

  it("splits names and normalises numbers", () => {
    expect(splitName(" Marie-Claire  de la Tour ")).toEqual({ firstName: "Marie-Claire", lastName: "de la Tour" });
    expect(splitName("Mamie")).toEqual({ firstName: "Mamie", lastName: "" });
    expect(normalizePhone("+237 6 99 00 11 22")).toBe("+237699001122");
    expect(normalizePhone("612345678")).toBeNull();
    expect(normalizePhone("+33 (0)6 12")).toBeNull();
  });
});

describe("invitations in the database", () => {
  let db: Awaited<ReturnType<typeof testDb>>;
  beforeAll(async () => {
    db = await testDb();
  });
  afterAll(() => db.close());

  it("a wedding never sees, changes or answers another's invitations", async () => {
    const { householdId, codeId } = await db.asMine((tx) => createInvitation(tx, input({ name: "Famille Isolée", adultNames: ["Sam Isolé"] })));
    expect((await db.asMine(listInvitations)).map((r) => r.household.name)).toContain("Famille Isolée");
    expect((await db.asOther(listInvitations)).map((r) => r.household.name)).not.toContain("Famille Isolée");
    expect(await db.asOther((tx) => getInvitation(tx, householdId))).toBeNull();
    expect(await db.asOther((tx) => householdOfCode(tx, codeId))).toBeNull();
    expect(await db.asOther((tx) => findPersonalLink(tx, linkToken(codeId)))).toBeNull();
    expect(await db.asOther((tx) => peopleOf(tx, [householdId]))).toEqual([]);
    expect(await db.asOther((tx) => updateInvitation(tx, householdId, input()))).toEqual({ ok: false, error: "notFound" });
    expect(await db.asOther((tx) => deleteInvitation(tx, householdId))).toBeNull();
    await expect(
      db.asOther((tx) => saveAnswer(tx, { householdId, codeId, locale: "fr", celebrations: ["party"], people: [{ id: null, firstName: "Intrus", lastName: "", isChild: false, attending: { party: true } }] })),
    ).rejects.toThrow(/Unknown household/);
    const row = (await db.asMine((tx) => getInvitation(tx, householdId)))!;
    expect(row.household.answeredAt).toBeNull();
    expect(row.people.map((p) => p.firstName)).toEqual(["Sam"]);
  });

  it("every table of the module belongs to a wedding, with row-level security forced", async () => {
    const result = (await db.db.execute(sql`
      select c.relname as name, c.relrowsecurity and c.relforcerowsecurity as isolated
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relname in ('households', 'guests', 'guest_attendance', 'invitation_links', 'rsvp_submissions')`)) as unknown as { rows: { name: string; isolated: boolean }[] };
    expect(result.rows).toHaveLength(5);
    for (const table of result.rows) expect(table, table.name).toMatchObject({ isolated: true });
  });

  it("people replaced until the answer, numbers never under the answer, level and name on the link", async () => {
    const { householdId, codeId } = await createInvitation(db.db, input());
    let result = await updateInvitation(db.db, householdId, input({ name: "Les Martin", level: "ceremony", adultNames: ["Camille Martin", "Dominique Martin"] }));
    expect(result).toEqual({ ok: true, guestsKept: false });
    const [code] = await db.db.select().from(accessCodes).where(eq(accessCodes.id, codeId));
    expect(code).toMatchObject({ label: "Les Martin", level: "ceremony" });
    let row = (await getInvitation(db.db, householdId))!;
    expect(row.people.map((p) => p.firstName)).toEqual(["Camille", "Dominique"]);

    await saveAnswer(db.db, {
      householdId,
      codeId,
      locale: "fr",
      celebrations: ["ceremony"],
      people: row.people.map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, isChild: false, attending: { ceremony: true } })),
    });
    expect(await updateInvitation(db.db, householdId, input({ adults: 1, adultNames: [] }))).toEqual({ ok: false, error: "adultsAnswered" });
    result = await updateInvitation(db.db, householdId, input({ name: "Les Martin", level: "ceremony", adults: 3, adultNames: ["Someone Else"] }));
    expect(result).toEqual({ ok: true, guestsKept: true });
    row = (await getInvitation(db.db, householdId))!;
    expect(row.people.map((p) => p.firstName)).toEqual(["Camille", "Dominique"]);
    expect(row.household.adults).toBe(3);
    expect(await updateInvitation(db.db, "7d0c6a3e-1f5b-4c2a-9a4e-0b1c2d3e4f59", input())).toEqual({ ok: false, error: "notFound" });
  });

  it("a new link replaces the old one; deleting removes the links", async () => {
    const { householdId, codeId } = await createInvitation(db.db, input({ name: "Famille Lien" }));
    const oldToken = linkToken(codeId);
    expect(await findPersonalLink(db.db, oldToken)).not.toBeNull();
    await markSent(db.db, codeId);
    expect(stageOf((await getInvitation(db.db, householdId))!)).toBe("sent");

    const fresh = (await regenerateLink(db.db, householdId))!;
    expect(fresh).not.toBe(codeId);
    expect(await findPersonalLink(db.db, oldToken)).toBeNull();
    const row = (await getInvitation(db.db, householdId))!;
    expect(row.link?.codeId).toBe(fresh);
    expect(stageOf(row)).toBe("toSend");

    expect(await deleteInvitation(db.db, householdId)).toEqual({ name: "Famille Lien" });
    expect(await db.db.select().from(accessCodes).where(eq(accessCodes.id, fresh))).toEqual([]);
    expect(await db.db.select().from(accessCodes).where(eq(accessCodes.id, codeId))).toEqual([]);
    expect(await db.db.select().from(households).where(eq(households.id, householdId))).toEqual([]);
  });

  it("who comes to what, and the CSV export", async () => {
    await db.db.delete(households);
    const answered = await createInvitation(db.db, input({ name: "=Famille Martin", adultNames: ["Camille Martin"], adults: 1, children: 1, childNames: ["Lou Martin"] }));
    const people = (await getInvitation(db.db, answered.householdId))!.people;
    await saveAnswer(db.db, {
      householdId: answered.householdId,
      codeId: answered.codeId,
      locale: "fr",
      celebrations: ["ceremony", "party"],
      people: people.map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, isChild: p.isChild, attending: { ceremony: true, party: !p.isChild } })),
    });
    await createInvitation(db.db, input({ name: "Famille Sans Réponse", level: "ceremony", adultNames: [], adults: 2 }));
    const rows = await listInvitations(db.db);
    expect(rows.map((r) => [r.household.name, stageOf(r), invitedCount(r)])).toEqual([
      ["=Famille Martin", "answered", 2],
      ["Famille Sans Réponse", "toSend", 2],
    ]);
    expect(rows.filter((r) => matchesQuery(r, "lou")).map((r) => r.household.name)).toEqual(["=Famille Martin"]);
    expect(rows.filter((r) => matchesQuery(r, "reponse")).map((r) => r.household.name)).toEqual(["Famille Sans Réponse"]);

    const shows = (level: string, celebration: string) => level === "all" || celebration === "ceremony";
    const [ceremony, party] = tallies(rows, ["ceremony", "party"], shows);
    expect(ceremony).toEqual({
      id: "ceremony",
      coming: [
        { name: "Camille Martin", household: "=Famille Martin", isChild: false },
        { name: "Lou Martin", household: "=Famille Martin", isChild: true },
      ],
      declined: [],
      waiting: 2,
    });
    expect(party).toMatchObject({ coming: [{ name: "Camille Martin" }], declined: [{ name: "Lou Martin" }], waiting: 0 });

    const labels = { invitation: "Invitation", firstName: "Prénom", lastName: "Nom", child: "Enfant", answeredAt: "Réponse", yes: "oui", no: "non", notInvited: "—" };
    const csv = answersCsv(rows, [{ id: "ceremony", title: "Cérémonie" }, { id: "party", title: "Fête" }], shows, labels, () => "1 mars");
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv.split("\r\n").slice(0, 3)).toEqual([
      '﻿"Invitation","Prénom","Nom","Enfant","Cérémonie","Fête","Réponse"',
      `"'=Famille Martin","Camille","Martin","","oui","oui","1 mars"`,
      `"'=Famille Martin","Lou","Martin","oui","oui","non","1 mars"`,
    ]);
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  });
});

describe("invitation message", () => {
  it("fills the message and prepares WhatsApp and the e-mail", () => {
    const text = fillMessage("Bonjour {name}, {couple} : {url} {other}", { name: "Famille Martin", couple: "Alex & Robin", url: "https://example.com/fr/i/abc" });
    expect(text).toBe("Bonjour Famille Martin, Alex & Robin : https://example.com/fr/i/abc {other}");
    expect(whatsappUrl("+33612345678", "a b&c")).toBe("https://wa.me/33612345678?text=a%20b%26c");
    expect(mailtoUrl("a@example.com", "Sujet", "Ligne\nDeux")).toBe("mailto:a%40example.com?subject=Sujet&body=Ligne%0ADeux");
  });
});
