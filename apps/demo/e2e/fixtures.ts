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
} as const;
