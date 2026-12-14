import { defineWedding } from "@noces/core/config";
import type { NocesModule } from "@noces/core/modules";
import { guestsModule } from "../../src/module";

export const wedding = defineWedding({
  id: "test-wedding",
  couple: { partners: [{ firstName: "Alex" }, { firstName: "Robin" }] },
  locales: { default: "fr", supported: ["fr", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [
    { id: "civil", kind: "civil", title: { fr: "Civil", en: "Civil" }, date: "2028-05-12", venue: { city: "Nantes", country: "France" } },
    { id: "ceremony", kind: "religious", title: { fr: "Cérémonie", en: "Ceremony" }, date: "2028-05-13", venue: { city: "Nantes", country: "France" }, rsvp: true },
    { id: "party", kind: "reception", title: { fr: "Fête", en: "Party" }, date: "2028-05-13", venue: { city: "Nantes", country: "France" }, rsvp: true },
  ],
  accessLevels: [
    { id: "all", label: { fr: "Tout", en: "All" }, celebrations: ["civil", "ceremony", "party"] },
    { id: "ceremony", label: { fr: "Cérémonie", en: "Ceremony" }, celebrations: ["ceremony"] },
  ],
  rsvp: { deadline: "2028-04-01" },
  legal: {
    publisher: "Alex R. et Robin T.",
    contactEmail: "contact@example.com",
    hosting: "Hébergeur Exemple, 1 rue Exemple, 75000 Paris",
    databaseRegion: { fr: "Irlande (Union européenne)", en: "Ireland (European Union)" },
    deletionDate: "2028-09-30",
  },
});

export const modules: NocesModule[] = [guestsModule(wedding)];
