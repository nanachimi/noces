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
| 8 | 2026-12-14 | Packages read the wedding through the `@noces/wedding` alias (tsconfig `paths` + `turbopack.resolveAlias`), which exports `wedding` and `modules`; pages live in the packages and the app re-exports them in one-line route files. |
| 9 | 2026-12-14 | Each package owns its SQL migrations with its own history table (`__noces_<name>`); core never references a module. Personal invitation links belong to the guests module (phase 3). |
| 10 | 2026-12-14 | Languages: Noces ships fr, de and en; a wedding picks among them. Back-office accounts choose any of the three. Audit entries are stored as an action key and parameters, shown in the reader's language. |
| 11 | 2026-12-14 | Theme colours come from the configuration; every text/background pair is checked against WCAG AA at start-up. Legal pages read every value (publisher, contact, host, database region, deletion date, retention) from the configuration. |
