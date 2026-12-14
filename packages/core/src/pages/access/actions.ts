"use server";

import { wedding } from "@noces/wedding";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp, hashIp } from "../../access/client-ip";
import { MAX_CODE_LENGTH } from "../../access/code";
import { cookieSecure } from "../../access/cookies";
import { codeNeedsName, codeStillActive, recordCodeEntry } from "../../access/entries";
import { createPendingToken, PENDING_MAX_AGE_SECONDS, type Session, verifyPendingToken } from "../../access/session";
import { verifyAccessCode, type VerifyResult } from "../../access/verify";
import { getDb } from "../../db/client";
import { localePath } from "../../i18n/pathnames";
import { isWeddingLocale, routing } from "../../i18n/routing";
import { safeNextPath } from "../../next/next-path";
import { PENDING_COOKIE, sessionContext, setSessionCookie } from "../../next/session";

export type AccessFormState = {
  error?: "invalid" | "rate_limited" | "unavailable" | "expired";
  attempt?: number;
  /** Code checked; first and last name asked before the site opens (except test codes). */
  step?: "name";
  nameMissing?: boolean;
  firstName?: string;
  lastName?: string;
};

/** Every answer takes at least this long: success, failure and unknown code look the same. */
const MIN_RESPONSE_MS = 800;

const field = (form: FormData, name: string, max: number) => String(form.get(name) ?? "").slice(0, max);
const localeOf = (form: FormData) => {
  const raw = form.get("locale");
  return isWeddingLocale(raw) ? raw : routing.defaultLocale;
};

export async function verifyCode(previous: AccessFormState, form: FormData): Promise<AccessFormState> {
  if (form.get("step") === "name") return enterWithName(previous, form);
  const startedAt = Date.now();
  const attempt = (previous.attempt ?? 0) + 1;
  const locale = localeOf(form);

  let result: VerifyResult | { ok: false; reason: "unavailable" };
  try {
    result = await verifyAccessCode(getDb(), {
      code: field(form, "code", MAX_CODE_LENGTH * 4),
      ipHash: hashIp(clientIp(await headers())),
      retentionDays: wedding.privacy.accessLogRetentionDays,
    });
  } catch (error) {
    console.error("[noces] access check failed", error);
    result = { ok: false, reason: "unavailable" };
  }
  const elapsed = Date.now() - startedAt;
  if (elapsed < MIN_RESPONSE_MS) await new Promise((resolve) => setTimeout(resolve, MIN_RESPONSE_MS - elapsed));
  if (!result.ok) return { error: result.reason, attempt };

  const session = { codeId: result.codeId, level: result.level };
  try {
    if (await codeNeedsName(getDb(), result.codeId)) {
      (await cookies()).set(PENDING_COOKIE, await createPendingToken(session, sessionContext), {
        httpOnly: true,
        secure: cookieSecure(),
        sameSite: "lax",
        path: "/",
        maxAge: PENDING_MAX_AGE_SECONDS,
      });
      return { step: "name", attempt };
    }
  } catch (error) {
    console.error("[noces] name step failed", error);
    return { error: "unavailable", attempt };
  }
  return openSession(session, form.get("next"), locale, attempt);
}

async function openSession(session: Session, next: unknown, locale: string, attempt: number): Promise<AccessFormState> {
  try {
    await setSessionCookie(session);
  } catch (error) {
    console.error("[noces] session creation failed", error);
    return { error: "unavailable", attempt };
  }
  redirect(safeNextPath(next, localePath(locale, "/")));
}

/**
 * Second step: the code was checked (pending cookie), the person gives a first and last name;
 * they are recorded, then the session opens. Missing or expired cookie, or code deactivated in the
 * meantime: back to the code.
 */
async function enterWithName(previous: AccessFormState, form: FormData): Promise<AccessFormState> {
  const attempt = (previous.attempt ?? 0) + 1;
  const locale = localeOf(form);
  const firstName = field(form, "firstName", 200);
  const lastName = field(form, "lastName", 200);
  const pending = await verifyPendingToken((await cookies()).get(PENDING_COOKIE)?.value, sessionContext);
  try {
    if (!pending || !(await codeStillActive(getDb(), pending.codeId))) {
      (await cookies()).delete(PENDING_COOKIE);
      return { error: "expired", attempt };
    }
    if (!(await recordCodeEntry(getDb(), pending.codeId, { firstName, lastName }, locale))) {
      return { step: "name", nameMissing: true, firstName, lastName, attempt };
    }
  } catch (error) {
    console.error("[noces] name recording failed", error);
    return { step: "name", error: "unavailable", firstName, lastName, attempt };
  }
  return openSession(pending, form.get("next"), locale, attempt);
}
