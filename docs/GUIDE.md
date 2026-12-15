# Noces guide

For the person who sets up a wedding with Noces: one of the couple, a friend who codes, or a developer. It describes what works **today (v0.3.0)**; the roadmap is in [PLAN.md](PLAN.md).

| Available now | Coming |
|---|---|
| Access by collective codes or personal links, access levels, sessions | Hosted service: one platform for many weddings, set up in the browser (phases 4–8) |
| Invitations per household, RSVP per celebration, answers and CSV export | Reusable components, themes and pages made of blocks (phases 5–6) |
| Guest site in fr, de and en with translated addresses | Caterer menu (9), gift funds and lodging (10), guest photos (11), animated invitation (12) |
| Home, programme and calendar files, practical info, contacts, FAQ, gallery, story | Self-hosting guide (phase 13) |
| Private pictures, shown only to the guests allowed to see them | |
| Back-office: accounts, collective codes, invitations, answers, journal | |
| Legal notice and privacy pages, colours checked for contrast | |

## 1. Try the demo

The repository contains a fictitious wedding, "Camille & Sacha" (`apps/demo`): three celebrations (civil ceremony, ceremony, reception; the last two ask for an answer) and two access levels.

Requirements: Node.js 22.12+ (24 recommended), pnpm 12, Docker.

```sh
pnpm install
pnpm db:up                                       # local Postgres on port 54331
cp apps/demo/.env.example apps/demo/.env.local   # then set SESSION_SECRET: openssl rand -base64 48
pnpm db:migrate
pnpm --filter @noces/demo code:create --code "DEMO-2028" --level everyone --test
pnpm --filter @noces/demo code:create --code "CEREMONIE-2028" --level ceremony-only --test
pnpm --filter @noces/demo admin:create --email you@example.com --name "Your Name"   # password shown once
pnpm dev
```

Then open:

- **http://localhost:3200**: the access screen. `DEMO-2028` opens the whole wedding; `CEREMONIE-2028` only the ceremony (no civil ceremony, no reception, fewer FAQ questions, one picture fewer). Sign out at the bottom of the page to switch codes. Test codes ask for no name.
- **http://localhost:3200/admin**: the back-office, with the account created above. Create an invitation in "Invitations", open its personal link in a private window, press "Open the invitation", then "RSVP" in the menu; the answer appears in the invitation and in "Replies".

Pages to look at: home, programme (with "Add to my calendar"), practical info, FAQ, gallery (click a picture; arrows and Escape work), our story, and the language links (FR, DE, EN) in the header. On a phone-sized window the menu folds into a "Menu" button.

## 2. How a wedding is described

A wedding is two kinds of files, never code changes:

| File | Content |
|---|---|
| `wedding.config.ts` | The couple, languages, time zone, celebrations (date, time, venue), access levels, colours, legal information, then the list of modules |
| `content/` | The texts and pictures of the guest site (content module) |
| `private/` | The pictures, never in `public/` |
| `.env.local` | Secrets: database address, session secret (never committed) |

Everything is checked when the site starts: a wrong date, a missing translation or an unknown celebration stops it with a message that names the faulty field, e.g. `content.faq.sections.1.celebrations: unknown celebration "recepton"`.

**Never invent.** A time, an address or a text you do not know yet stays out: the site shows "to be confirmed", or nothing.

## 3. Start your own wedding

Until weddings are set up in the browser (phase 6):

1. Make a **private** copy of the repository. This public repository never holds a real couple's names, places, phone numbers or pictures.
2. Copy `apps/demo` to `apps/<your-wedding>` and change the `name` in its `package.json`, e.g. `@noces/our-wedding`.
3. Replace `wedding.config.ts`, `content/` and `private/` with your own (sections 4 to 6). Delete `private/_gen/`: it is regenerated.
4. Delete the demo's end-to-end tests (`e2e/`) or adapt them: they look for Camille & Sacha.
5. Give the wedding its own database: `docker compose exec db createdb -U noces <your-wedding>`, then set `DATABASE_URL` in `apps/<your-wedding>/.env.local`.
6. Run the commands of section 1 with `--filter @noces/our-wedding` instead of `--filter @noces/demo`.

## 4. `wedding.config.ts`

```ts
import { contentModule } from "@noces/content/module";
import { defineWedding } from "@noces/core/config";
import { guestsModule } from "@noces/guests/module";
import type { NocesModule } from "@noces/core/modules";
import { content } from "./content";

export const wedding = defineWedding({
  id: "alex-jo",                       // lowercase, digits, hyphens; also the prefix of the cookies
  couple: { partners: [{ firstName: "Alex" }, { firstName: "Jo" }] },   // monogram: "A&J" unless set
  locales: { default: "fr", supported: ["fr", "en"] },                  // among fr, de, en
  timeZone: "Europe/Paris",
  celebrations: [
    {
      id: "civil",
      kind: "civil",                   // civil, religious, traditional, reception or other
      title: { fr: "Mariage civil", en: "Civil ceremony" },
      date: "2029-05-12",
      time: "14:30",                   // leave out while unknown: "to be confirmed"
      venue: { name: "Mairie", address: "1 rue de la Paix, 75002", city: "Paris", country: "France", confirmed: true },
    },
    {
      id: "party",
      kind: "reception",
      title: { fr: "Fête", en: "Party" },
      date: "2029-05-12",
      venue: { city: "Paris", country: "France" },   // not confirmed: only the city is shown
      rsvp: true,                      // guests answer for this celebration
    },
  ],
  accessLevels: [
    { id: "all", label: { fr: "Tout le mariage", en: "The whole wedding" }, celebrations: ["civil", "party"] },
    { id: "party-only", label: { fr: "La fête", en: "The party" }, celebrations: ["party"] },
  ],
  rsvp: { deadline: "2029-03-31", maxGuests: 12 },  // last day to answer; most people per invitation
  theme: { colors: { primary: "#2d3b2f", accent: "#d8b26e" } },        // optional
  legal: {
    publisher: "Alex D. et Jo M.",
    contactEmail: "contact@example.com",
    hosting: "Name and postal address of the host",
    databaseRegion: { fr: "Irlande (Union européenne)", en: "Ireland (European Union)" },
    deletionDate: "2029-09-30",        // when the guests' data is deleted
  },
});

export const modules: NocesModule[] = [contentModule(wedding, content), guestsModule(wedding)];
```

- **Texts in every language.** Each text is an object with one entry per language of `locales.supported`; a missing or extra language is refused.
- **Venue.** Until `confirmed: true`, guests see only the city: no address, no map, no address in the calendar file.
- **Access levels.** Each collective code gives one level; a level reveals only its celebrations. What a guest may not see is never sent to the browser.
- **Colours.** Override any of `primary`, `onPrimary`, `background`, `surface`, `text`, `muted`, `accent`, `accentInk`, `border`. A combination that is too hard to read (WCAG AA) is refused at start-up with the pair and its contrast.

## 5. Content (`content/`)

The content is a typed object (`ContentInput` from `@noces/content/config`); your editor completes it and flags mistakes. Each page appears in the menu only if you fill it in.

| Part | Page | What it holds |
|---|---|---|
| `home` | Home | Introduction and cover picture; the celebrations are added automatically |
| `programme` | Programme | Per celebration id: description, end time, steps (with times only when known), dress code |
| `info` | Practical info | Venues of the celebrations (automatic), then your sections: train, parking, where to stay… |
| `contacts` | Practical info | Name, role, phone (`+33…`), WhatsApp, e-mail |
| `faq` | FAQ | Sections of questions; `open: true` shows an answer on arrival |
| `gallery` | Gallery | Pictures with their alternative text, photographer credit |
| `story` | Our story | Title, lead, cover, then blocks |

Texts of the info sections, FAQ answers and story are made of **blocks**: `paragraph`, `list`, `quote`, `place` (name, address, map links, website, phone), `photo`, `link` (a page of the site such as `/info#parking`, or an `https://` address) and `divider`.

**Showing something to some guests only.** Add `celebrations: ["party"]` to an info section, a FAQ section or question, a contact or a gallery picture: only codes whose level reveals one of those celebrations see it. Without `celebrations`, everyone sees it.

```ts
faq: {
  sections: [{
    id: "party",
    title: { fr: "La fête", en: "The party" },
    celebrations: ["party"],
    items: [{ id: "end", question: { fr: "Jusqu’à quelle heure ?", en: "Until when?" }, answer: [{ type: "paragraph", text: { fr: "Tard.", en: "Late." } }] }],
  }],
},
```

The demo's [content/index.ts](../apps/demo/content/index.ts) uses every part and every block.

## 6. Pictures

- Put the originals in `private/`, in folders if you like: `private/gallery/lake.jpg`. Refer to them as `gallery/lake.jpg`, always with an `alt` text in every language.
- `pnpm images` (run by `dev` and `build`) makes smaller copies (AVIF and WebP, 480, 960 and 1600 pixels wide) in `private/_gen/`. A picture named in the content but missing stops the build.
- Guests receive only these copies, and only for the pictures their code lets them see. The originals are never served.
- Use pictures of at least 1600 pixels wide; `position: "50% 30%"` chooses what stays visible when a picture is cropped.

## 7. Codes and back-office

- **Back-office accounts**: one per person, created on the command line (`admin:create`, with `--reset`, `--disable` and `--enable`). The password is shown once: hand it over through a safe channel. Each account chooses its language (fr, de, en) in its profile.
- **Collective codes** (back-office, "Codes"): one code per group (e.g. "Family Jo", level "all"), at least 6 characters, capitals and spaces ignored. You can limit the number of uses, rename, change, deactivate (the sessions opened with it end at once) and see who entered with it. Guests give their first and last names when they enter, except with test codes.
- **Journal**: every change made in the back-office, by whom and when.

## 8. Invitations and answers

The guests module (`guestsModule(wedding)`) adds "Invitations" and "Replies" to the back-office.

- **An invitation per household**: who it is for ("The Martins"), its access level, the language of its link and message, the adults and children invited. Names may be unknown: with 2 adults invited and one name, the household names the other when answering. An e-mail address and a WhatsApp number (international format) are optional, only used to prepare the sending.
- **Its personal link** opens the site at the invitation's level, without a code, after one button ("Open the invitation"). Send it with the prepared message: "Prepare in WhatsApp" or "Prepare the e-mail" open your own app with the text ready; Noces sends nothing itself. Then "Mark as sent". The list shows where each invitation stands: to send, sent, opened, answered.
- **The answer**: for every person, yes or no for each celebration of the invitation's level that has `rsvp: true`, until `rsvp.deadline`. Households can change their answer until then. Only personal links answer: someone who came in with a collective code is asked to use their link.
- **A link sent to the wrong person?** "Create a new link": the old one stops working and its sessions end. Deleting an invitation deletes its people, its answer and its link.
- **Replies**: who comes to each celebration, who does not, how many have not answered, and a CSV export for the caterer or the venue.
- The default message can be replaced: `guestsModule(wedding, { message: { fr: "Bonjour {name}… {url}", en: "Hello {name}… {url}" } })` (`{url}` is required; `{couple}` gives your first names).
- Set `NOCES_SITE_URL` in production so that links point to your domain.

## 9. Before sharing the site

- Fill in `legal` truthfully, and have the legal notice and privacy pages (`/fr/mentions-legales`, `/fr/confidentialite`) read by someone qualified.
- Have each language read by a native speaker.
- Try every access level with a test code, and a personal link with a test invitation, on a phone and on a computer.
- Run `pnpm check`.

The hosted service opens in phase 8; self-hosting will be documented in phase 13.
