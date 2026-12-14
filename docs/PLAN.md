# Noces — plan

## Principles

- **One wedding = one deployment + one database.** No multi-tenant platform: each couple's data is isolated by construction.
- **Configuration, not code.** Everything specific to a couple (names, languages, celebrations, access levels, deadlines, theme, enabled modules) lives in `wedding.config.ts` and the content files of the wedding app. The framework never contains a real couple's data.
- **Modules.** Each feature is a package (`@noces/<module>`) declaring its pages, admin pages, navigation entries, database tables, messages and settings. A wedding enables the modules it needs.
- **Security first.** Everything is private behind a session; visibility is decided on the server; every server action re-checks the session.
- **Never invent facts.** Times, addresses and dishes come from the configuration; missing means "to be confirmed".
- **Accessibility and languages.** WCAG AA, mobile first, full language parity checked by the tests.

## Repository layout

| Path | Content |
|---|---|
| `packages/core` | Configuration (`defineWedding`), then access, sessions, i18n, theme, back-office shell, legal pages, notifications |
| `packages/content` | Content module: home, programme and calendar files, practical information, contacts, FAQ, gallery, story, private pictures |
| `packages/guests` | Guests module: invitations per household and their personal links, RSVP, answers in the back-office |
| `packages/<module>` | One package per module |
| `apps/demo` | Fictitious wedding "Camille & Sacha": development, end-to-end tests, screenshots |
| `packages/create-noces` | `npx create-noces`: scaffolds a new wedding repository (phase 8) |

Module pages reach a wedding app through small generated route files that re-export the module's pages, so Next.js keeps static rendering and Cache Components.

## Phases

| # | Phase | Content |
|---|---|---|
| 0 | Repository | Monorepo, tooling, CI, licence, configuration schema, demo wedding ✅ |
| 1 | Core | Collective access codes, sessions, `proxy.ts` gate, access levels, i18n (fr, de, en) with translated addresses, theme from the configuration with WCAG contrast checks, back-office (accounts, collective codes, journal, profile, language), legal pages ✅ (personal links move to phase 3 with invitations) |
| 2 | Content | Home, programme and calendar files, practical information, contacts, FAQ, gallery, story; private pictures with generated variants; guest-site layout and menu from the modules ✅ |
| 3 | Guests | Invitations per household, personal links, RSVP for the celebrations that ask for it, number of adults, children; back-office invitations (message to send, stages), answers and CSV export ✅ |
| 4 | Menu | Caterer menu as configuration: courses, "pick one" and "compose" groups, options, allergens, caterer totals and export |
| 5 | Payments | Gift funds with Kolekado by default (embedded collection widget, payment in a Kolekado window), direct Stripe Checkout as an alternative provider; paid lodging (Stripe) |
| 6 | Photos | Guest photo uploads (storage provider), moderation, printable QR poster |
| 7 | Invitation | Animated invitation (envelope, seal), templates |
| 8 | Distribution | `create-noces`, installation and operations guide, npm publication |

Each phase ports the corresponding, already tested code of the original wedding site, generalises what was specific to it, and ends with `pnpm check` green.

## Kolekado integration (phase 5)

Kolekado (collaborative gifts, Stripe Connect) offers a collection widget `/embed/<publicId>` (no script, no cookie, enabled by the organiser) and payment in a Kolekado window. It does not yet offer an API to read contributions, so the wedding back-office links to Kolekado instead of showing totals. To revisit when Kolekado publishes that API.
