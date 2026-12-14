/** End-to-end settings: a separate database and fixed secrets, never those of a real wedding. */
export const E2E = {
  port: 3201,
  databaseUrl: process.env.E2E_DATABASE_URL ?? "postgres://noces:noces@localhost:54331/noces_test",
  sessionSecret: "e2e-session-secret-0123456789-0123456789",
  /** Test code (no name asked), whole wedding. */
  code: "LAC-2028-E2E",
  /** Test code, ceremony only. */
  ceremonyCode: "CEREMONIE-E2E",
  /** Ordinary code: first and last name asked after it. */
  namedCode: "FAMILLE-E2E",
  adminEmail: "admin@example.com",
  /** German account, one per Playwright project (its test changes the account's language). */
  adminDeEmail: (project: string) => `konto-${project}@example.com`,
  projects: ["mobile", "desktop"],
  adminPassword: "e2e-admin-password-0123",
} as const;

/** Personal links made by the global setup for a Playwright project: "/i/<token>", without language. */
export function e2eLinks(project: string): { family: string; ceremony: string } {
  const links = JSON.parse(process.env.E2E_LINKS ?? "{}") as Record<string, { family: string; ceremony: string }>;
  const mine = links[project];
  if (!mine) throw new Error(`No personal links for the project "${project}" (global setup)`);
  return mine;
}
