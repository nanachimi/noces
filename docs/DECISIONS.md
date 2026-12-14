# Decisions

| # | Date | Decision |
|---|---|---|
| 1 | 2026-12-14 | Noces is a framework for private wedding websites, born from a real wedding site built by nanachimi.digital; developed in its own repository, the original site stays unchanged. |
| 2 | 2026-12-14 | One deployment and one database per wedding (no multi-wedding platform). |
| 3 | 2026-12-14 | Every feature is a module: guests core (access, invitations, RSVP, back-office), menu, payments (gift funds, lodging), content and media. |
| 4 | 2026-12-14 | Gift funds are integrated with Kolekado by default. |
| 5 | 2026-12-14 | Name "Noces", MIT licence, packages `@noces/*`. |
| 6 | 2026-12-14 | Code, comments and documentation in English (open source); the sites themselves are multilingual. |
| 7 | 2026-12-14 | Same stack as the original site: Next.js 16 (App Router, Cache Components, `proxy.ts`), TypeScript strict, Tailwind CSS 4, Drizzle + Postgres, Zod, Playwright, Vitest, pnpm workspaces. |
