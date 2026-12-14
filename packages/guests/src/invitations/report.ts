import type { InvitationRow } from "./store";

/*
 * Where each invitation stands, and who comes to what: pure functions over listInvitations, for
 * the back-office pages, the CSV export and the tests.
 */

export const STAGES = ["toSend", "sent", "opened", "answered"] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(row: Pick<InvitationRow, "household" | "link">): Stage {
  if (row.household.answeredAt) return "answered";
  if (row.link?.firstUsedAt) return "opened";
  if (row.link?.sentAt) return "sent";
  return "toSend";
}

const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Search without accents nor case in the household's name and its people. */
export function matchesQuery(row: Pick<InvitationRow, "household" | "people">, query: string) {
  const needle = normalize(query.trim());
  if (needle === "") return true;
  return normalize([row.household.name, ...row.people.map((p) => `${p.firstName} ${p.lastName}`)].join(" ")).includes(needle);
}

/** People an invitation counts: its answer once given, else the adults and children invited. */
export function invitedCount(row: Pick<InvitationRow, "household" | "people">) {
  return row.household.answeredAt ? row.people.length : row.household.adults + row.household.children;
}

export type Attendee = { name: string; household: string; isChild: boolean };
export type CelebrationTally = {
  id: string;
  coming: Attendee[];
  declined: Attendee[];
  /** People of invitations without an answer yet (adults and children invited). */
  waiting: number;
};

const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

/**
 * For each celebration asked: who comes, who does not, how many have not answered. Only the
 * invitations whose access level shows the celebration count.
 */
export function tallies(rows: InvitationRow[], celebrations: readonly string[], levelShows: (level: string, celebration: string) => boolean): CelebrationTally[] {
  return celebrations.map((id) => {
    const invited = rows.filter((r) => levelShows(r.household.level, id));
    const answered = invited.filter((r) => r.household.answeredAt);
    const people = answered.flatMap((r) => r.people.map((p) => ({ person: p, attendee: { name: fullName(p), household: r.household.name, isChild: p.isChild } })));
    return {
      id,
      coming: people.filter((p) => p.person.attending[id] === true).map((p) => p.attendee),
      declined: people.filter((p) => p.person.attending[id] === false).map((p) => p.attendee),
      waiting: invited.filter((r) => !r.household.answeredAt).reduce((sum, r) => sum + r.household.adults + r.household.children, 0),
    };
  });
}

/** A CSV cell: quoted, and a formula-looking value made inert for spreadsheets. */
export function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Every person of every invitation, one line each: invitation, names, child, the answer per
 * celebration asked ("" until the household answers, `notInvited` when its level hides it).
 * UTF-8 with a byte order mark, so spreadsheets read the accents.
 */
export function answersCsv(
  rows: InvitationRow[],
  celebrations: readonly { id: string; title: string }[],
  levelShows: (level: string, celebration: string) => boolean,
  labels: { invitation: string; firstName: string; lastName: string; child: string; answeredAt: string; yes: string; no: string; notInvited: string },
  date: (value: Date) => string,
) {
  const header = [labels.invitation, labels.firstName, labels.lastName, labels.child, ...celebrations.map((c) => c.title), labels.answeredAt];
  const lines = rows.flatMap((row) =>
    row.people.map((person) => [
      row.household.name,
      person.firstName,
      person.lastName,
      person.isChild ? labels.yes : "",
      ...celebrations.map((c) => {
        if (!levelShows(row.household.level, c.id)) return labels.notInvited;
        if (!row.household.answeredAt) return "";
        return person.attending[c.id] === true ? labels.yes : person.attending[c.id] === false ? labels.no : "";
      }),
      row.household.answeredAt ? date(row.household.answeredAt) : "",
    ]),
  );
  return `﻿${[header, ...lines].map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
