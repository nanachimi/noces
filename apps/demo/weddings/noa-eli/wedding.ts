import { defineWeddingFile } from "@noces/core/tenancy";

/*
 * Noa & Eli: a second fictitious wedding on the same platform (two languages, one celebration, its
 * own colours), used to check that weddings never see each other. Never put a real couple's data
 * in this repository. Served at noa-eli.<root domain>.
 */
const t = (fr: string, en: string) => ({ fr, en });

export default defineWeddingFile({
  slug: "noa-eli",
  wedding: {
    couple: { partners: [{ firstName: "Noa" }, { firstName: "Eli" }] },
    locales: { default: "en", supported: ["en", "fr"] },
    timeZone: "Europe/Brussels",
    celebrations: [
      {
        id: "party",
        kind: "reception",
        title: t("Fête", "Party"),
        date: "2029-09-08",
        time: "18:00",
        venue: { name: "Ferme des Tilleuls", city: "Namur", country: "Belgique", confirmed: false },
        rsvp: true,
      },
    ],
    accessLevels: [{ id: "guests", label: t("Invités", "Guests"), celebrations: ["party"] }],
    rsvp: { deadline: "2029-07-31", maxGuests: 6 },
    // A ready-made theme, with one colour of its own.
    theme: { preset: "garden", colors: { accent: "#e0b973" } },
    legal: {
      publisher: "Noa B. et Eli V.",
      contactEmail: "hello@example.org",
      hosting: "Hébergeur Exemple, 1 rue Exemple, 1000 Bruxelles, Belgique",
      databaseRegion: t("Union européenne", "European Union"),
      deletionDate: "2029-12-31",
    },
  },
  modules: [
    {
      name: "content",
      settings: {
        home: { intro: t("Une fête à la ferme, un soir de septembre.", "A party at the farm, one September evening.") },
        faq: {
          sections: [
            {
              id: "general",
              title: t("Questions", "Questions"),
              items: [
                {
                  id: "children",
                  question: t("Les enfants sont-ils les bienvenus ?", "Are children welcome?"),
                  answer: [{ type: "paragraph", text: t("Oui, bien sûr.", "Yes, of course.") }],
                },
              ],
            },
          ],
        },
      },
    },
    { name: "guests" },
  ],
});
