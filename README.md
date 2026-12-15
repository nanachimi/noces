# Noces

An open-source platform for **private wedding websites**: each couple sets up their site in the browser, behind an access code, in several languages, with a back-office to manage guests. The same code runs the hosted service and can be self-hosted.

> Status: early development. Phases 0–3 (core, content, guests and RSVP) are done as a one-wedding-per-deployment framework; phase 4 turns it into a multi-wedding platform (see [docs/PLAN.md](docs/PLAN.md)). Not ready for a real wedding yet.

## What it does (target)

- **Access**: the whole site sits behind collective codes or personal invitation links; each access level reveals only its celebrations, decided on the server.
- **Celebrations**: as many as the couple wants (civil, religious, traditional, reception…), each with its date, time and venue — never invented: "to be confirmed" until it is.
- **Guests**: invitations per household, RSVP, number of adults, children, caterer menu choices.
- **Modules** (enable what you need): RSVP, caterer menu, gift funds (via Kolekado by default), paid lodging, guest photos, programme, FAQ, gallery, story, animated invitation.
- **Back-office**: accounts per person, audit log, in the language of each account.
- **Languages**: any number, with full parity checked by the tests.

## Architecture

Today (v0.3.0): one deployment and one database per wedding; phase 4 moves to one platform serving many weddings, each isolated by `wedding_id`. This repository contains the packages and a fictitious demo wedding:

```
packages/core     wedding configuration, access, guest-site layout, back-office shell (@noces/core)
packages/content  home, programme and calendar files, practical info, contacts, FAQ, gallery, story (@noces/content)
packages/guests   invitations per household, personal links, RSVP (@noces/guests)
apps/demo         "Camille & Sacha", a fictitious wedding used for development and tests
```

Packages read the wedding's configuration through the `@noces/wedding` alias, which every wedding app points at its own file (tsconfig `paths` and `turbopack.resolveAlias` in `next.config.ts`). Pages live in the packages; the app re-exports them in one-line route files.

Each wedding is configured in a single typed file, `wedding.config.ts`, validated at start-up:

```ts
import { defineWedding } from "@noces/core/config";

export const wedding = defineWedding({
  id: "camille-sacha",
  couple: { partners: [{ firstName: "Camille" }, { firstName: "Sacha" }] },
  locales: { default: "fr", supported: ["fr", "de", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [/* … */],
  accessLevels: [/* … */],
});
```

Modules are listed next to it, each with its own configuration, validated against the wedding:

```ts
import { contentModule } from "@noces/content/module";
import { guestsModule } from "@noces/guests/module";
import { content } from "./content"; // programme details, FAQ, gallery… in every language

export const modules = [contentModule(wedding, content), guestsModule(wedding)];
```

Photos go in the app's `private/` folder (never `public/`); `pnpm images` generates their variants, served only to sessions allowed to see them.

To try the demo and set up a wedding, read the [guide](docs/GUIDE.md). See [docs/PLAN.md](docs/PLAN.md) for the roadmap.

## Development

Requirements: Node.js 22.12+ (24 recommended), pnpm 12.

Requirements also include Docker (local Postgres).

```sh
pnpm install
pnpm db:up                                   # Postgres 17 on port 54331 (databases noces and noces_test)
cp apps/demo/.env.example apps/demo/.env.local   # then set SESSION_SECRET (openssl rand -base64 48)
pnpm db:migrate
pnpm --filter @noces/demo code:create --code "DEMO-2028" --level everyone --test
pnpm --filter @noces/demo admin:create --email you@example.com --name "Your Name"   # back-office account, password shown once
pnpm dev                                     # demo wedding on http://localhost:3200, back-office on /admin
pnpm check                                   # lint, typecheck, unit and end-to-end tests
```

## Credits

Noces grew out of a real wedding website built by [nanachimi.digital](https://nanachimi.digital).

## License

[MIT](LICENSE)
