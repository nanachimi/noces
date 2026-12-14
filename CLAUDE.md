# Noces — working conventions

Open-source (MIT) framework for private wedding websites. Plan: `docs/PLAN.md`. Decisions: `docs/DECISIONS.md` (append a row for every structural choice).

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
- UI: Tailwind CSS 4 classes on the tokens of `packages/core/src/theme.css` only (`bg-primary`, `text-on-primary`, `text-muted`…).

## Workflow
- Commits on `main`, small and conventional (`feat:`, `fix:`, `docs:`, `chore:`); annotated tag `vX.Y.Z` at the end of each phase.
- `pnpm check` (lint, typecheck, unit, end-to-end) green before every push.
- Packages are TypeScript sources consumed with `transpilePackages`.
- Demo app: dev on port 3200, end-to-end server on port 3201, Postgres on port 54331 (`pnpm db:up`).
