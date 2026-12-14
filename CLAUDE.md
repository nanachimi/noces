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

## Workflow
- Commits on `main`, small and conventional (`feat:`, `fix:`, `docs:`, `chore:`); annotated tag `vX.Y.Z` at the end of each phase.
- `pnpm check` (lint, typecheck, unit, end-to-end) green before every push.
- Packages are TypeScript sources consumed with `transpilePackages`.
- Demo app: dev on port 3200, end-to-end server on port 3201.
