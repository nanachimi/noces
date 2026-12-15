# Noces — plan

## Direction (15 Dec 2026)

Noces becomes a **hosted service** for couples who do not write code: one platform serves many wedding sites, each couple sets up everything in the browser and pays **once per wedding**. The repository **stays open source (MIT)**: the same code runs the hosted service and can be self-hosted. Phases 0 to 3 were built for "one deployment per wedding" (decision 2); phase 4 turns that foundation into a multi-wedding platform before any new module is added. The platform's domain name is not chosen yet: the code reads it from `NOCES_ROOT_DOMAIN`.

## Principles

- **Many weddings, one platform, data isolated by construction.** Every row belongs to a wedding (`wedding_id`); every query goes through a wedding-scoped access layer, Postgres row-level security enforces it a second time, and tests prove a session of one wedding never reaches another's data.
- **Configuration in the back-office, not in code.** Everything specific to a couple (names, languages, celebrations, access levels, deadlines, theme, pages, enabled modules) is stored per wedding and validated by the same schema as today (`defineWedding`); `wedding.config.ts` remains as an import format (demo, tests, self-hosting).
- **Reusable, customisable components.** One component library (`@noces/ui`) used by the guest site and the back-office, styled only through theme tokens; guest pages are made of blocks the couple adds, orders and configures; developers can replace or add a block in code.
- **Modules.** Each feature is a package (`@noces/<module>`) declaring its tables, messages, pages, blocks, menu entries and settings; a wedding enables the modules it needs from its back-office.
- **Security first.** Everything is private behind a session; visibility is decided on the server; every server action re-checks the session and the wedding.
- **Never invent facts.** Times, addresses and dishes come from what the couple entered; missing means "to be confirmed".
- **Accessibility and languages.** WCAG AA, mobile first, full language parity checked by the tests.
- **Privacy.** The couple is the controller of their guests' data, the operator is its processor: data processing agreement, hosting in the EU, deletion after the wedding.

## Repository layout (target)

| Path | Content |
|---|---|
| `packages/core` | Configuration schema, weddings and tenancy, access, sessions, i18n, theme, back-office shell, legal pages |
| `packages/ui` | Component library on theme tokens, theme presets, block framework, component catalogue |
| `packages/content` | Content blocks: home, programme and calendar files, practical information, contacts, FAQ, gallery, story, private pictures |
| `packages/guests` | Invitations per household and their personal links, RSVP, answers in the back-office |
| `packages/platform` | Sign-up, couple accounts and co-organisers, onboarding, super-admin, billing, data lifecycle |
| `packages/<module>` | One package per module |
| `apps/demo` | The service as it stands: wedding sites on `<slug>.<root domain>`, the modules it offers (`noces.config.ts`), two fictitious weddings (`weddings/camille-sacha`, `weddings/noa-eli`) imported for development, end-to-end tests and screenshots; platform pages on the root domain come in phase 7 |

## Phases

| # | Phase | Content |
|---|---|---|
| 0 | Repository | Monorepo, tooling, CI, licence, configuration schema, demo wedding ✅ |
| 1 | Core | Collective access codes, sessions, `proxy.ts` gate, access levels, i18n (fr, de, en) with translated addresses, theme with WCAG contrast checks, back-office, legal pages ✅ |
| 2 | Content | Home, programme and calendar files, practical information, contacts, FAQ, gallery, story; private pictures; guest-site layout and menu from the modules ✅ |
| 3 | Guests | Invitations per household, personal links, RSVP, adults, children; back-office invitations, answers and CSV export ✅ |
| 4 | Multi-wedding foundation | `weddings` table, `wedding_id` on every table with row-level security (`withWedding`), host → wedding in `proxy.ts` (signed for what follows), configuration and enabled modules read from the database (cached per wedding), wedding folders imported by `pnpm wedding:import`, accounts as platform accounts with memberships per wedding, isolation tests with two weddings ✅ |
| 5 | Components and themes | `@noces/ui`: components with variants on theme tokens (buttons, cards, fields and choices, notices, badges, headings, tables, dialog, disclosure…), presets classic, garden, riviera and minimal (colours, fonts, shapes, spacing) with contrast checks, catalogue at `/admin/design`, axe-core accessibility tests on every kind of page, every existing page rebuilt on the library ✅ |
| 6 | Editor | Guest pages as blocks (block = component + settings schema + generated edit form), every setting and content in the back-office (celebrations, access levels, texts per language, FAQ, story…), picture uploads with variants and object storage (EU, local driver for development and self-hosting), draft and publish, preview |
| 7 | Platform | Sign-up and sign-in (account e-mails), onboarding wizard, co-organisers, super-admin, data lifecycle (deletion after the wedding, export), backups, platform legal pages (terms, privacy, data processing agreement) |
| 8 | Launch | One-time payment per wedding with Stripe (the site opens to guests once paid), production hosting in the EU, monitoring, domain, custom domains for weddings |
| 9 | Menu | Caterer menu: courses, "pick one" and "compose" groups, options, allergens, caterer totals and export |
| 10 | Gifts and lodging | Gift funds with Kolekado by default (embedded collection widget), paid lodging (payments go to the couple, not the platform) |
| 11 | Photos | Guest photo uploads, moderation, printable QR poster |
| 12 | Invitation | Animated invitation (envelope, seal), templates |
| 13 | Self-hosting | Container image, installation and operations guide |

Each phase ends with `pnpm check` green and an annotated tag.

## Kolekado integration (phase 10)

Kolekado (collaborative gifts, Stripe Connect) offers a collection widget `/embed/<publicId>` (no script, no cookie, enabled by the organiser) and payment in a Kolekado window. It does not yet offer an API to read contributions, so the wedding back-office links to Kolekado instead of showing totals. To revisit when Kolekado publishes that API.
