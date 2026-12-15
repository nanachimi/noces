# Noces

An open-source platform for **private wedding websites**: each couple sets up their site in the browser, behind an access code, in several languages, with a back-office to manage guests. The same code runs the hosted service and can be self-hosted.

> Status: early development (phase 5 of 13: one platform for many weddings, reusable components and four themes, on top of core, content, guests and RSVP). Weddings are still written as files; the editor and sign-up come in phases 6 and 7 (see [docs/PLAN.md](docs/PLAN.md)). Not ready for a real wedding yet.

## What it does (target)

- **Access**: the whole site sits behind collective codes or personal invitation links; each access level reveals only its celebrations, decided on the server.
- **Celebrations**: as many as the couple wants (civil, religious, traditional, reception…), each with its date, time and venue — never invented: "to be confirmed" until it is.
- **Guests**: invitations per household, RSVP, number of adults, children, caterer menu choices.
- **Modules** (enable what you need): RSVP, caterer menu, gift funds (via Kolekado by default), paid lodging, guest photos, programme, FAQ, gallery, story, animated invitation.
- **Back-office**: accounts per person, audit log, in the language of each account.
- **Languages**: any number, with full parity checked by the tests.

## Architecture

One platform serves many weddings, each at its own address (`<slug>.<root domain>`), with its own languages, colours, codes, guests, accounts and data. Every table of a wedding carries `wedding_id` and Postgres row-level security keeps each wedding's rows to itself; the tests check it with two weddings. This repository contains the packages and the app:

```
packages/core     weddings and their addresses, configuration, access, guest-site layout, back-office shell (@noces/core)
packages/content  home, programme and calendar files, practical info, contacts, FAQ, gallery, story (@noces/content)
packages/guests   invitations per household, personal links, RSVP (@noces/guests)
packages/ui       components and themes, on design tokens, checked for accessibility (@noces/ui)
apps/demo         the app, and two fictitious weddings ("Camille & Sacha", "Noa & Eli") for development and tests
```

The app lists the modules it offers in `noces.config.ts` (alias `@noces/app`); each wedding enables some of them with its own settings. Pages live in the packages; the app re-exports them in one-line route files.

A wedding's configuration is validated by `defineWedding` and stored with it. Until the back-office edits everything (phase 6), a wedding is written as a folder, `weddings/<slug>/wedding.ts`, and imported with `pnpm wedding:import`:

```ts
import { defineWeddingFile } from "@noces/core/tenancy";
import { content } from "./content"; // programme details, FAQ, gallery… in every language

export default defineWeddingFile({
  slug: "camille-sacha", // served at camille-sacha.<root domain>
  wedding: {
    couple: { partners: [{ firstName: "Camille" }, { firstName: "Sacha" }] },
    locales: { default: "fr", supported: ["fr", "de", "en"] },
    timeZone: "Europe/Paris",
    celebrations: [/* … */],
    accessLevels: [/* … */],
    legal: {/* … */},
  },
  modules: [{ name: "content", settings: content }, { name: "guests" }],
});
```

Photos go in the wedding's `pictures/` folder (never `public/`); the import generates their variants, served only to that wedding's sessions allowed to see them.

To try the demo and set up a wedding, read the [guide](docs/GUIDE.md). See [docs/PLAN.md](docs/PLAN.md) for the roadmap.

## Development

Requirements: Node.js 22.12+ (24 recommended), pnpm 12, Docker (local Postgres).

```sh
pnpm install
pnpm db:up                                       # Postgres 17 on port 54331 (databases noces and noces_test)
cp apps/demo/.env.example apps/demo/.env.local   # then set SESSION_SECRET (openssl rand -base64 48)
pnpm db:seed                                     # migrations, then both demo weddings
pnpm --filter @noces/demo code:create --wedding camille-sacha --code "DEMO-2028" --level everyone --test
pnpm --filter @noces/demo admin:create --wedding camille-sacha --email you@example.com --name "Your Name"   # password shown once
pnpm dev                                         # http://camille-sacha.localhost:3200 and http://noa-eli.localhost:3200, back-office on /admin
pnpm check                                       # lint, typecheck, unit and end-to-end tests
```

Safari does not open `<slug>.localhost`: `http://localhost:3200` serves `NOCES_DEFAULT_WEDDING` (Camille & Sacha in `.env.example`).

## Credits

Noces grew out of a real wedding website built by [nanachimi.digital](https://nanachimi.digital).

## License

[MIT](LICENSE)
