import type { WeddingInput } from "@noces/core/config";
import { defineWeddingFile } from "@noces/core/tenancy";
import { content } from "./content";

/*
 * Camille & Sacha: a fictitious couple, places and dates, used to develop and test Noces.
 * Never put a real couple's data in this repository. Imported with `pnpm wedding:import
 * weddings/camille-sacha` (pictures from ./pictures); served at camille-sacha.<root domain>.
 */
const wedding: WeddingInput = {
  couple: { partners: [{ firstName: "Camille" }, { firstName: "Sacha" }] },
  locales: { default: "fr", supported: ["fr", "de", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [
    {
      id: "civil",
      kind: "civil",
      title: { fr: "Mariage civil", de: "Standesamtliche Trauung", en: "Civil ceremony" },
      date: "2028-06-16",
      time: "15:00",
      venue: { name: "Hôtel de Ville", address: "Place de l’Hôtel-de-Ville, 74000", city: "Annecy", country: "France", confirmed: true },
    },
    {
      id: "ceremony",
      kind: "religious",
      title: { fr: "Cérémonie", de: "Trauung", en: "Ceremony" },
      date: "2028-06-17",
      venue: { city: "Talloires", country: "France" },
      rsvp: true,
    },
    {
      id: "reception",
      kind: "reception",
      title: { fr: "Réception", de: "Hochzeitsfeier", en: "Reception" },
      date: "2028-06-17",
      time: "19:00",
      venue: { name: "Domaine du Lac", city: "Talloires", country: "France", confirmed: false },
      rsvp: true,
    },
  ],
  accessLevels: [
    {
      id: "everyone",
      label: { fr: "Tout le mariage", de: "Die ganze Hochzeit", en: "The whole wedding" },
      celebrations: ["civil", "ceremony", "reception"],
    },
    {
      id: "ceremony-only",
      label: { fr: "Cérémonie seule", de: "Nur die Trauung", en: "Ceremony only" },
      celebrations: ["ceremony"],
    },
  ],
  rsvp: { deadline: "2028-04-30" },
  legal: {
    publisher: "Camille D. et Sacha M.",
    contactEmail: "contact@example.com",
    hosting: "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA",
    databaseRegion: { fr: "Irlande (Union européenne)", de: "Irland (Europäische Union)", en: "Ireland (European Union)" },
    deletionDate: "2028-10-31",
  },
};

export default defineWeddingFile({
  slug: "camille-sacha",
  wedding,
  modules: [{ name: "content", settings: content }, { name: "guests" }],
});
