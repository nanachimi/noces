import { defineWedding } from "@noces/core/config";
import { contentModule } from "../../src/module";

export const wedding = defineWedding({
  id: "test-wedding",
  couple: { partners: [{ firstName: "Alex" }, { firstName: "Robin" }] },
  locales: { default: "fr", supported: ["fr", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [
    {
      id: "civil",
      kind: "civil",
      title: { fr: "Civil", en: "Civil" },
      date: "2028-05-12",
      time: "15:30",
      venue: { name: "Mairie", address: "2 rue de la Paix", city: "Nantes", country: "France", confirmed: true },
    },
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

const t = (fr: string, en = fr) => ({ fr, en });

export const contentInput = {
  programme: {
    celebrations: {
      civil: { endTime: "16:15", steps: [{ time: "15:30", title: t("Accueil", "Welcome") }, { title: t("Photos") }], description: t("À la mairie", "At the town hall") },
    },
  },
  info: { sections: [{ id: "parking", title: t("Parking"), celebrations: ["civil"], blocks: [{ type: "paragraph" as const, text: t("Place de la mairie", "Town hall square") }] }] },
  contacts: [
    { name: "Sam", phone: "+33600000000", whatsapp: true },
    { name: "Lou", email: "lou@example.com", celebrations: ["civil"] },
  ],
  faq: {
    sections: [
      {
        id: "general",
        title: t("Général", "General"),
        items: [
          { id: "kids", question: t("Enfants ?", "Children?"), answer: [{ type: "paragraph" as const, text: t("Oui", "Yes") }] },
          {
            id: "civil-photo",
            question: t("Mairie ?", "Town hall?"),
            celebrations: ["civil"],
            answer: [{ type: "photo" as const, file: "faq/hall.jpg", alt: t("La mairie", "The town hall") }],
          },
        ],
      },
      { id: "civil-only", title: t("Civil"), celebrations: ["civil"], items: [{ id: "dress", question: t("Tenue ?", "Dress?"), answer: [{ type: "divider" as const }] }] },
    ],
  },
  gallery: {
    photos: [
      { file: "gallery/a.jpg", alt: t("A") },
      { file: "gallery/b.jpg", alt: t("B"), celebrations: ["civil"] },
    ],
  },
};

export const modules = [contentModule(wedding, contentInput)];
