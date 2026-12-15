# Noces — working conventions

Open-source (MIT) framework for private wedding websites. Plan: `docs/PLAN.md`. Decisions: `docs/DECISIONS.md` (append a row for every structural choice).

**Direction (15 Dec 2026):** Noces becomes a hosted multi-wedding service, still open source, paid once per wedding (decisions 22–27). The architecture below describes the code as of v0.3.0 (one deployment per wedding); phase 4 rewrites it. No new module before phases 4–8 unless asked.

## Rules
- **Never commit a real couple's data**: names, photos, texts, places, phone numbers. The demo wedding (`apps/demo`, "Camille & Sacha") is fictitious; keep it so.
- Secrets only in `.env.local` (never committed); `.env.example` documents every variable.
- Everything couple-specific goes through `wedding.config.ts` (`defineWedding`, `packages/core/src/config/`), never hard-coded. New configuration fields get a schema rule, a cross-check if they reference ids, and a unit test.
- Never invent times, addresses or dishes: `null` / "to be confirmed".
- Visibility is decided on the server from the access level (`celebrationsFor`), never by hiding things in the browser.
- No visible text hard-coded in components: messages per language, full parity checked by tests. Gender-neutral wording in every language.
- Accessibility: WCAG AA contrast, visible focus, labels, 44 px touch targets, `prefers-reduced-motion`.
- Code, comments and docs in English.

## Architecture
- `@noces/wedding`: alias to the app's `wedding.config.ts` (declared in `packages/core/src/types/wedding.d.ts`; tests alias it to `tests/fixtures/wedding.ts`).
- Database: each package owns its schema and SQL migrations (`drizzle/`, `pnpm db:generate --name <name>` inside the package) with its own history table `__noces_<name>`; the app applies them in order (`migrateWedding`). Core never references a module.
- Access: collective codes (argon2id hash + encrypted copy), sessions signed with the wedding id as issuer, access level read again from the database on every request (`getAccess`, `requireAccess`), `createNocesProxy` as the only gate.
- i18n: languages Noces ships (`UI_LOCALES`: fr, de, en); messages per package in TypeScript (`src/i18n/messages/<locale>.ts`, same keys enforced by the type and the tests, namespace = package name); translated addresses in `PATHNAMES`.
- Modules: `export const modules: NocesModule[]` next to `wedding` in `wedding.config.ts` (`packages/core/src/modules.ts`): migrations, guest-site messages (merged by `nocesRequestConfig`), translated addresses (`pathnames`, merged into `PATHNAMES`), guest-site menu entries (`site.nav`, `visible(session)` on the server, `emphasis` for the one to act on), what they store for the privacy page (`site.privacy`), back-office sections and menu entries. A module object is plain data: no page or component import (proxy.ts reads it).
- Guest site: `app/[locale]/(site)/layout.tsx` re-exports `@noces/core/pages/site/layout` (header, menu, footer); every page still calls `requireAccess` itself (client navigation does not re-run the layout).
- Content (`@noces/content`): `contentModule(wedding, content)` with the content in the app's `content/` folder; items with `celebrations` are shown only to sessions that see one of them (`src/visibility.ts`, used by pages, menu and the private route). Calendar files at `/api/calendar/<id>`.
- Personal links (core, `src/access/links.ts`): access codes of kind `personal`, token derived from the code id (only its hash stored), page `/<locale>/i/<token>` public; the session opens only with its button. Modules create them (`createPersonalLink`), deactivating the code revokes the link.
- Guests (`@noces/guests`): `guestsModule(wedding)`; one household per invitation with its personal link (action `rsvp`); the household always comes from the session's link (`householdOfCode`), never from the browser. RSVP rules in `src/rsvp/model.ts` (pure, used by the form and checked again by the server), celebrations asked = those of the level with `rsvp: true`. `src/invitations/` is free of the wedding configuration (scripts, Playwright). Noces sends nothing: the back-office prepares WhatsApp and e-mail links.
- Private pictures: sources in the app's `private/`, `pnpm images` (run by `dev` and `build`) writes variants and the manifest to `private/_gen/` (ignored by git); `/private/_gen/<variant>` serves only pictures the content shows to the session. Never a picture without its `alt` in every language.
- Back-office `/admin` (outside next-intl): one account per person (`admin_users`, argon2id, `pnpm admin:create`), session cookie `<id>_admin` (JWT audience `admin`, 12 h), checked by the proxy then `requireAdmin` (account read again), rate-limited sign-in, every change recorded with `audit(admin, { action, params })` and shown in the reader's language from `journal.action.<action>`. Texts: `adminSection(fr, de, en)` per file (`src/admin/i18n/`), same keys enforced by the type and the tests; each account picks fr, de or en on its profile. `src/admin/index.ts` stays free of the wedding configuration (usable by scripts and Playwright).
- A code deactivated in the back-office ends its sessions on the next request: `requireAccess` sends to the access screen with `?ended=1`, which the proxy then serves despite the still-valid token.
- Theme: `wedding.theme.colors` overrides the tokens of `theme.css` (set on `<html>` by `themeStyle`); `themeIssues` refuses any text/background pair under WCAG AA. Add a pair there when a component uses a new combination.
- Legal pages (`/legal-notice`, `/privacy`, public): every value from `wedding.legal` and `wedding.privacy`; describe exactly what is stored and which cookies exist, and update them with the schema.
- UI: Tailwind CSS 4 classes on the tokens of `packages/core/src/theme.css` only (`bg-primary`, `text-on-primary`, `text-muted`…).

## Workflow
- Commits on `main`, small and conventional (`feat:`, `fix:`, `docs:`, `chore:`); annotated tag `vX.Y.Z` at the end of each phase.
- `pnpm check` (lint, typecheck, unit, end-to-end) green before every push.
- Packages are TypeScript sources consumed with `transpilePackages`.
- Demo app: dev on port 3200, end-to-end server on port 3201, Postgres on port 54331 (`pnpm db:up`).
