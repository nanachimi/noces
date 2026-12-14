/*
 * iCalendar files (RFC 5545), without dependency. Wall-clock times of the wedding are converted
 * to UTC from its time zone: DTSTART/DTEND in "…Z" are understood by every calendar without a
 * VTIMEZONE block, and each guest sees the right time in their own zone.
 */

/** Offset (ms) of `timeZone` from UTC at `instant`. */
function zoneOffset(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second")) - instant.getTime();
}

/** The UTC instant of wall-clock `time` on `date` (+ `dayOffset` days) in `timeZone`. */
export function wallTimeToUtc(date: string, time: string, timeZone: string, dayOffset = 0) {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const [hh = 0, mm = 0] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d + dayOffset, hh, mm);
  // Second pass: corrects a daylight-saving change falling between the two estimates.
  const first = guess - zoneOffset(new Date(guess), timeZone);
  return new Date(guess - zoneOffset(new Date(first), timeZone));
}

/** 20280617T130000Z */
export const formatIcsDate = (instant: Date) => instant.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Escapes a TEXT value: \ ; , and line breaks. */
export const escapeIcsText = (value: string) => value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Folds a line at 75 UTF-8 bytes, never inside a character. */
export function foldIcsLine(line: string) {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    // Continuation lines start with a space.
    const limit = chunks.length === 0 ? 75 : 74;
    if (size + bytes > limit) {
      chunks.push(current);
      current = "";
      size = 0;
    }
    current += char;
    size += bytes;
  }
  chunks.push(current);
  return chunks.join("\r\n ");
}

/** "2028-06-17" → "20280617", or the next day for the exclusive end of an all-day event. */
function icsDay(date: string, plus = 0) {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + plus)).toISOString().slice(0, 10).replace(/-/g, "");
}

export type IcsEvent = {
  uid: string;
  /** Timed event; absent: an all-day event on `date`. */
  start?: Date;
  end?: Date;
  date: string;
  summary: string;
  description: string;
  location?: string;
  url?: string;
  stamp: Date;
};

export function buildIcs(event: IcsEvent, prodId: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${prodId}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${formatIcsDate(event.stamp)}`,
    ...(event.start
      ? [`DTSTART:${formatIcsDate(event.start)}`, `DTEND:${formatIcsDate(event.end ?? event.start)}`]
      : [`DTSTART;VALUE=DATE:${icsDay(event.date)}`, `DTEND;VALUE=DATE:${icsDay(event.date, 1)}`]),
    `SUMMARY:${escapeIcsText(event.summary)}`,
    `DESCRIPTION:${escapeIcsText(event.description)}`,
    ...(event.location ? [`LOCATION:${escapeIcsText(event.location)}`] : []),
    ...(event.url ? [`URL:${event.url}`] : []),
    "STATUS:CONFIRMED",
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}
