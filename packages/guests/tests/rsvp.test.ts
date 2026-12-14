import { accessCodes } from "@noces/core/db";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { rsvpSubmissions } from "../src/db/schema";
import { createInvitation, getInvitation } from "../src/invitations/store";
import { parseRsvpForm, type RsvpContext, type RsvpRow, rsvpClosed, validateRsvp } from "../src/rsvp/model";
import { householdOfCode, saveAnswer } from "../src/rsvp/store";
import { testDb } from "./db";

const ADULT = "7d0c6a3e-1f5b-4c2a-9a4e-0b1c2d3e4f50";
const CHILD = "7d0c6a3e-1f5b-4c2a-9a4e-0b1c2d3e4f51";
const ctx = (over: Partial<RsvpContext> = {}): RsvpContext => ({
  celebrations: ["ceremony", "party"],
  adults: 2,
  children: 1,
  known: [
    { id: ADULT, isChild: false },
    { id: CHILD, isChild: true },
  ],
  deadline: "2028-04-01",
  timeZone: "Europe/Paris",
  now: new Date("2028-03-01T10:00:00Z"),
  ...over,
});
const row = (over: Partial<RsvpRow> = {}): RsvpRow => ({ id: "", firstName: "Camille", lastName: "Martin", isChild: false, attending: { ceremony: "yes", party: "no" }, ...over });

describe("validateRsvp", () => {
  it("accepts a complete answer and ignores unused lines", () => {
    const result = validateRsvp([row({ id: ADULT, firstName: "  Camille  ", lastName: "" }), row({ firstName: "", lastName: "", attending: { ceremony: "", party: "" } })], ctx());
    expect(result).toEqual({ ok: true, people: [{ id: ADULT, firstName: "Camille", lastName: "", isChild: false, attending: { ceremony: true, party: false } }] });
  });

  it("asks a first name and an answer for every celebration", () => {
    const result = validateRsvp([row({ firstName: "" }), row({ attending: { ceremony: "yes", party: "" } })], ctx());
    expect(result).toEqual({ ok: false, errors: { "people.0.firstName": "required", "people.1.party": "answer" } });
  });

  it("no more adults or children than invited, at least one person", () => {
    expect(validateRsvp([row(), row(), row()], ctx())).toEqual({ ok: false, errors: { form: "tooManyAdults" } });
    expect(validateRsvp([row({ isChild: true }), row({ isChild: true })], ctx())).toEqual({ ok: false, errors: { form: "tooManyChildren" } });
    expect(validateRsvp([], ctx())).toEqual({ ok: false, errors: { form: "empty" } });
  });

  it("only the household's people, each once; a known person keeps being a child or an adult", () => {
    expect(validateRsvp([row({ id: "7d0c6a3e-1f5b-4c2a-9a4e-0b1c2d3e4f59" })], ctx())).toEqual({ ok: false, errors: { form: "invalid" } });
    expect(validateRsvp([row({ id: ADULT }), row({ id: ADULT })], ctx())).toEqual({ ok: false, errors: { form: "invalid" } });
    const flipped = validateRsvp([row({ id: CHILD, isChild: false })], ctx());
    expect(flipped.ok && flipped.people[0]?.isChild).toBe(true);
  });

  it("closed after the deadline, midnight in the wedding's time zone", () => {
    expect(rsvpClosed("2028-04-01", "Europe/Paris", new Date("2028-04-01T21:59:00Z"))).toBe(false);
    expect(rsvpClosed("2028-04-01", "Europe/Paris", new Date("2028-04-01T22:00:00Z"))).toBe(true);
    expect(validateRsvp([row()], ctx({ now: new Date("2028-04-02T08:00:00Z") }))).toEqual({ ok: false, errors: { form: "closed" } });
  });

  it("reads the form's rows in order", () => {
    const form = new FormData();
    form.set("p.1.firstName", "Sam");
    form.set("p.1.child", "1");
    form.set("p.1.at.party", "yes");
    form.set("p.0.id", ADULT);
    form.set("p.0.firstName", "Camille");
    form.set("p.0.at.ceremony", "no");
    form.set("p.0.at.unknown", "yes");
    expect(parseRsvpForm(form, ["ceremony", "party"])).toEqual([
      { id: ADULT, firstName: "Camille", lastName: "", isChild: false, attending: { ceremony: "no", party: "" } },
      { id: "", firstName: "Sam", lastName: "", isChild: true, attending: { ceremony: "", party: "yes" } },
    ]);
  });
});

describe("saving answers", () => {
  let db: Awaited<ReturnType<typeof testDb>>;
  beforeAll(async () => {
    db = await testDb();
  });
  afterAll(() => db.close());

  it("updates the people, adds and removes, replaces the answers, keeps the history", async () => {
    const { householdId, codeId } = await createInvitation(db.db, {
      name: "Famille Martin",
      level: "all",
      locale: "fr",
      adultNames: ["Camille Martin"],
      childNames: ["Lou Martin"],
      adults: 2,
      children: 2,
      email: null,
      phone: null,
      notes: null,
    });
    expect((await householdOfCode(db.db, codeId))?.id).toBe(householdId);
    const [code] = await db.db.select().from(accessCodes).where(eq(accessCodes.id, codeId));
    expect(code).toMatchObject({ kind: "personal", level: "all", label: "Famille Martin", actions: ["rsvp"] });

    const before = (await getInvitation(db.db, householdId))!;
    const camille = before.people.find((p) => p.firstName === "Camille")!;
    const lou = before.people.find((p) => p.firstName === "Lou")!;
    await saveAnswer(db.db, {
      householdId,
      codeId,
      locale: "en",
      celebrations: ["ceremony", "party"],
      people: [
        { id: camille.id, firstName: "Camille", lastName: "Martin", isChild: false, attending: { ceremony: true, party: true } },
        { id: null, firstName: "Dominique", lastName: "Martin", isChild: false, attending: { ceremony: true, party: false } },
        { id: lou.id, firstName: "Lou", lastName: "Martin", isChild: true, attending: { ceremony: false, party: false } },
      ],
    });
    let after = (await getInvitation(db.db, householdId))!;
    expect(after.household.answeredAt).not.toBeNull();
    expect(after.household.locale).toBe("en");
    expect(after.people.map((p) => [p.firstName, p.isChild, p.attending])).toEqual([
      ["Camille", false, { ceremony: true, party: true }],
      ["Dominique", false, { ceremony: true, party: false }],
      ["Lou", true, { ceremony: false, party: false }],
    ]);

    // Changed answer: Lou taken off the list, Dominique no longer comes.
    const dominique = after.people.find((p) => p.firstName === "Dominique")!;
    const second = await saveAnswer(db.db, {
      householdId,
      codeId,
      locale: "fr",
      celebrations: ["ceremony", "party"],
      people: [
        { id: camille.id, firstName: "Camille", lastName: "Martin", isChild: false, attending: { ceremony: true, party: true } },
        { id: dominique.id, firstName: "Dominique", lastName: "Martin", isChild: false, attending: { ceremony: false, party: false } },
      ],
    });
    expect(second.replaced).toBe(true);
    after = (await getInvitation(db.db, householdId))!;
    expect(after.people.map((p) => [p.firstName, p.attending.ceremony])).toEqual([
      ["Camille", true],
      ["Dominique", false],
    ]);
    expect(await db.db.select().from(rsvpSubmissions).where(eq(rsvpSubmissions.householdId, householdId))).toHaveLength(2);
  });

  it("refuses a person of another household", async () => {
    const a = await createInvitation(db.db, { name: "A", level: "all", locale: "fr", adultNames: ["Ana A"], childNames: [], adults: 1, children: 0, email: null, phone: null, notes: null });
    const b = await createInvitation(db.db, { name: "B", level: "all", locale: "fr", adultNames: ["Bo B"], childNames: [], adults: 1, children: 0, email: null, phone: null, notes: null });
    const bo = (await getInvitation(db.db, b.householdId))!.people[0]!;
    await expect(
      saveAnswer(db.db, { householdId: a.householdId, codeId: a.codeId, locale: "fr", celebrations: ["party"], people: [{ id: bo.id, firstName: "Bo", lastName: "", isChild: false, attending: { party: true } }] }),
    ).rejects.toThrow();
    expect((await getInvitation(db.db, b.householdId))!.people[0]!.firstName).toBe("Bo");
  });
});
