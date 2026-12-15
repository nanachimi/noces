import { join } from "node:path";

/** End-to-end settings: a separate database and fixed secrets, never those of a real wedding. */
export const E2E = {
  port: 3201,
  /** Forward proxy to the test server (e2e/host-proxy.ts): every browser and request goes through it. */
  proxyPort: 3202,
  /** The demo wedding, then a second one that must never see the first. */
  host: "camille-sacha.localhost",
  otherHost: "noa-eli.localhost",
  databaseUrl: process.env.E2E_DATABASE_URL ?? "postgres://noces:noces@localhost:54331/noces_test",
  /** Pictures of the test weddings (variants), apart from development's. */
  storageDir: join(import.meta.dirname, "..", "storage-e2e"),
  sessionSecret: "e2e-session-secret-0123456789-0123456789",
  /** Test code (no name asked), whole wedding. */
  code: "LAC-2028-E2E",
  /** Test code, ceremony only. */
  ceremonyCode: "CEREMONIE-E2E",
  /** Ordinary code: first and last name asked after it. */
  namedCode: "FAMILLE-E2E",
  /** Test code of the second wedding. */
  otherCode: "TILLEULS-E2E",
  adminEmail: "admin@example.com",
  /** Account of the second wedding only. */
  otherAdminEmail: "noa@example.org",
  /** German account, one per Playwright project (its test changes the account's language). */
  adminDeEmail: (project: string) => `konto-${project}@example.com`,
  projects: ["mobile", "desktop"],
  adminPassword: "e2e-admin-password-0123",
} as const;

export const weddingUrl = (host: string) => `http://${host}:${E2E.port}`;
/** Options of a browser context made by a test: through the proxy, at a wedding's address. */
export const contextOptions = (host: string = E2E.host) => ({ baseURL: weddingUrl(host), proxy: { server: `http://127.0.0.1:${E2E.proxyPort}` } });

/** Personal links made by the global setup for a Playwright project: "/i/<token>", without language. */
export function e2eLinks(project: string): { family: string; ceremony: string } {
  const links = JSON.parse(process.env.E2E_LINKS ?? "{}") as Record<string, { family: string; ceremony: string }>;
  const mine = links[project];
  if (!mine) throw new Error(`No personal links for the project "${project}" (global setup)`);
  return mine;
}
