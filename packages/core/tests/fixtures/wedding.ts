import { defineWedding } from "../../src/config";

export const wedding = defineWedding({
  id: "test-wedding",
  couple: { partners: [{ firstName: "Alex" }, { firstName: "Robin" }] },
  locales: { default: "fr", supported: ["fr", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [
    { id: "civil", kind: "civil", title: { fr: "Civil", en: "Civil" }, date: "2028-05-12", venue: { city: "Nantes", country: "France" } },
    { id: "party", kind: "reception", title: { fr: "Fête", en: "Party" }, date: "2028-05-13", venue: { city: "Nantes", country: "France" }, rsvp: true },
  ],
  accessLevels: [
    { id: "all", label: { fr: "Tout", en: "All" }, celebrations: ["civil", "party"] },
    { id: "party", label: { fr: "Fête", en: "Party" }, celebrations: ["party"] },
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

export const modules = [];
