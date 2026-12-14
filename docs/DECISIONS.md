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
| 12 | 2026-12-14 | One content module, `@noces/content` (home, programme and calendar files, practical information, contacts, FAQ, gallery, story), configured by `contentModule(wedding, {…})` in `modules` and validated against the wedding (celebration ids, languages). Only the pages the couple writes exist. |
| 13 | 2026-12-14 | Content visibility is expressed with `celebrations`: an item naming celebrations is shown only to sessions whose access level reveals one of them, decided on the server (pages, menu, pictures). |
| 14 | 2026-12-14 | Modules declare their translated addresses (`pathnames`) and guest-site menu entries (`site.nav`); core merges them, refuses a page declared twice, and draws the guest-site layout. A module object is plain data (read by proxy.ts too). |
| 15 | 2026-12-14 | Private pictures live in the app's `private/` folder; `buildImages` writes AVIF/WebP variants and a manifest to `private/_gen/`; the `/private` route serves only variants of pictures the content shows to the session (404 otherwise, sources never). |
| 16 | 2026-12-14 | Maps are plain links (Google Maps, Apple Maps), never embedded: no third-party request from our pages, nothing more to declare on the privacy page. Calendar files: one per celebration, the whole day while the time is to be confirmed. |
| 17 | 2026-12-15 | Personal links are core access codes of kind `personal`: token = HMAC of the code id by SESSION_SECRET (128 bits, only its SHA-256 stored); page `/<locale>/i/<token>` public, showing who the link is for; the session opens only with its button (a link preview changes nothing). A new link deactivates the old code, which ends its sessions. |
| 18 | 2026-12-15 | One guests module, `@noces/guests` (`guestsModule(wedding)`): an invitation per household (name, access level, language, adults and children invited with names known or not, optional e-mail and WhatsApp number, notes) with its personal link; its own tables and migrations (`households`, `guests`, `guest_attendance`, `invitation_links`, `rsvp_submissions`). |
| 19 | 2026-12-15 | The RSVP asks, for each person, "yes" or "no" for every celebration of the household's level marked `rsvp: true`; first name required, last name optional; no more adults or children than invited; changeable until `rsvp.deadline` (midnight in the wedding's time zone); every answer kept in the history. Only personal links answer (action `rsvp`): a collective code is told to use its link. |
| 20 | 2026-12-15 | Noces sends nothing itself: the back-office prepares the message in the household's language (WhatsApp link, e-mail link, copy) and the couple marks the invitation as sent. Stages: to send, sent, opened, replied. Answers per celebration and a CSV export (formulas neutralised), recorded in the journal. |
| 21 | 2026-12-15 | Modules may emphasise a menu entry (`emphasis`, a button: "Answer"), show it according to the whole session (`visible(session)`: celebrations, kind of code, actions) and add what they store to the privacy page (`site.privacy`). |
