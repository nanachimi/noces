import type { ContentInput } from "@noces/content/config";

/*
 * Content of the fictitious demo wedding (Camille & Sacha): every name, place, hotel, phone
 * number and picture here is invented. Phone numbers are in the range reserved for fiction.
 */

const t = (fr: string, de: string, en: string) => ({ fr, de, en });

export const content: ContentInput = {
  home: {
    intro: t(
      "Deux jours au bord du lac d’Annecy pour fêter notre mariage avec vous. Vous trouverez ici tout ce qu’il faut savoir.",
      "Zwei Tage am Ufer des Annecy-Sees, um unsere Hochzeit mit Ihnen zu feiern. Hier finden Sie alles, was Sie wissen müssen.",
      "Two days by Lake Annecy to celebrate our wedding with you. Everything you need to know is here.",
    ),
    cover: { file: "home/lake-dawn.jpg", alt: t("Le lac au lever du jour, dessiné", "Der See bei Sonnenaufgang, gezeichnet", "The lake at dawn, drawn"), position: "50% 60%" },
  },

  programme: {
    intro: t(
      "Les horaires et les lieux se précisent : cette page est mise à jour au fur et à mesure.",
      "Uhrzeiten und Orte werden nach und nach festgelegt: Diese Seite wird laufend aktualisiert.",
      "Times and places are being settled: this page is updated as we go.",
    ),
    celebrations: {
      civil: {
        description: t(
          "Une cérémonie courte, en petit comité, à la mairie d’Annecy.",
          "Eine kurze Trauung im kleinen Kreis im Rathaus von Annecy.",
          "A short ceremony with close family at Annecy town hall.",
        ),
        endTime: "15:45",
        dressCode: t("Tenue de ville.", "Straßenkleidung.", "Smart casual."),
      },
      ceremony: {
        description: t(
          "La cérémonie au bord de l’eau, suivie d’un moment pour se retrouver.",
          "Die Trauung am Wasser, danach Zeit, um zusammenzukommen.",
          "The ceremony by the water, followed by time together.",
        ),
        steps: [
          { title: t("Accueil des invités", "Empfang der Gäste", "Guests arrive") },
          { title: t("Cérémonie", "Trauung", "Ceremony") },
          { title: t("Photos de groupe", "Gruppenfotos", "Group photos") },
        ],
      },
      reception: {
        endTime: "02:00",
        steps: [
          { time: "19:00", title: t("Cocktail", "Aperitif", "Drinks"), text: t("Dans le jardin, si le temps le permet.", "Im Garten, wenn das Wetter es erlaubt.", "In the garden, weather permitting.") },
          { time: "20:30", title: t("Dîner", "Abendessen", "Dinner") },
          { time: "23:00", title: t("Ouverture du bal", "Eröffnung des Tanzes", "First dance") },
          { time: "01:30", title: t("Dernière danse", "Letzter Tanz", "Last dance") },
        ],
        dressCode: t(
          "Tenue de fête, couleurs claires bienvenues. Prévoyez des chaussures confortables pour le jardin.",
          "Festliche Kleidung, helle Farben willkommen. Bequeme Schuhe für den Garten sind ratsam.",
          "Festive attire, light colours welcome. Comfortable shoes for the garden are a good idea.",
        ),
      },
    },
  },

  info: {
    intro: t(
      "Accès, stationnement, hébergements et personnes à contacter.",
      "Anreise, Parken, Unterkünfte und Ansprechpersonen.",
      "Getting there, parking, where to stay and who to contact.",
    ),
    sections: [
      {
        id: "transport",
        title: t("Venir en train", "Anreise mit dem Zug", "Coming by train"),
        blocks: [
          {
            type: "paragraph",
            text: t(
              "La gare d’Annecy est desservie depuis Paris, Lyon et Genève. Des bus relient la gare à Talloires en quarante minutes environ.",
              "Der Bahnhof Annecy ist von Paris, Lyon und Genf aus erreichbar. Busse fahren in etwa vierzig Minuten vom Bahnhof nach Talloires.",
              "Annecy station is served from Paris, Lyon and Geneva. Buses run from the station to Talloires in about forty minutes.",
            ),
          },
          { type: "photo", file: "info/map-sketch.jpg", alt: t("Croquis du trajet de la gare au lac", "Skizze des Wegs vom Bahnhof zum See", "Sketch of the way from the station to the lake") },
        ],
      },
      {
        id: "parking",
        title: t("Stationnement", "Parken", "Parking"),
        celebrations: ["reception"],
        blocks: [
          {
            type: "paragraph",
            lead: t("Au domaine :", "Am Anwesen:", "At the estate:"),
            text: t(
              "un parking gratuit est réservé aux invités de la réception.",
              "ein kostenloser Parkplatz ist für die Gäste der Feier reserviert.",
              "free parking is reserved for reception guests.",
            ),
          },
        ],
      },
      {
        id: "accommodation",
        title: t("Où dormir", "Übernachtung", "Where to stay"),
        blocks: [
          {
            type: "paragraph",
            text: t(
              "Quelques adresses proches, sans engagement de notre part :",
              "Einige Adressen in der Nähe, ohne Gewähr:",
              "A few places nearby, with no commitment on our part:",
            ),
          },
          {
            type: "place",
            name: "Hôtel Exemple du Lac",
            address: "1 chemin Fictif, 74290 Talloires-Montmin",
            phone: "+33639980010",
            note: t("Dix minutes à pied du domaine.", "Zehn Minuten zu Fuß vom Anwesen.", "Ten minutes’ walk from the estate."),
          },
          { type: "place", name: "Gîte Imaginaire", address: "12 route Inventée, 74290 Talloires-Montmin" },
        ],
      },
    ],
  },

  contacts: [
    { name: "Léa", role: t("Témoin", "Trauzeugin", "Witness"), phone: "+33639980001", whatsapp: true },
    { name: "Organisation", role: t("Pour la réception", "Für die Feier", "For the reception"), email: "organisation@example.com", celebrations: ["reception"] },
  ],

  faq: {
    intro: t("Vos questions, nos réponses.", "Ihre Fragen, unsere Antworten.", "Your questions, our answers."),
    sections: [
      {
        id: "general",
        title: t("En général", "Allgemein", "In general"),
        items: [
          {
            id: "children",
            question: t("Les enfants sont-ils les bienvenus ?", "Sind Kinder willkommen?", "Are children welcome?"),
            open: true,
            answer: [{ type: "paragraph", text: t("Oui, bien sûr.", "Ja, natürlich.", "Yes, of course.") }],
          },
          {
            id: "getting-there",
            question: t("Comment venir ?", "Wie komme ich hin?", "How do I get there?"),
            answer: [
              { type: "paragraph", text: t("Tout est expliqué dans les infos pratiques.", "Alles steht in den praktischen Infos.", "Everything is explained in the practical information.") },
              { type: "link", href: "/info#transport", label: t("Venir en train", "Anreise mit dem Zug", "Coming by train") },
            ],
          },
        ],
      },
      {
        id: "reception",
        title: t("La réception", "Die Feier", "The reception"),
        celebrations: ["reception"],
        items: [
          {
            id: "diet",
            question: t("J’ai un régime alimentaire particulier, comment faire ?", "Ich habe besondere Ernährungsbedürfnisse, was tun?", "I have dietary requirements, what should I do?"),
            answer: [
              {
                type: "paragraph",
                text: t(
                  "Indiquez-le dans votre réponse : nous transmettrons au traiteur.",
                  "Geben Sie es in Ihrer Antwort an: Wir leiten es an den Caterer weiter.",
                  "Tell us in your reply: we will pass it on to the caterer.",
                ),
              },
            ],
          },
          {
            id: "until-when",
            question: t("Jusqu’à quelle heure dure la fête ?", "Bis wann geht die Feier?", "Until what time does the party go on?"),
            answer: [{ type: "paragraph", text: t("Jusqu’à 2 h du matin.", "Bis 2 Uhr morgens.", "Until 2 am.") }],
          },
        ],
      },
    ],
  },

  gallery: {
    intro: t("Quelques images de la région.", "Ein paar Bilder aus der Region.", "A few pictures of the area."),
    credit: "illustrations de démonstration",
    photos: [
      { file: "gallery/01-mountains.jpg", alt: t("Montagnes bleutées sous un ciel clair", "Bläuliche Berge unter klarem Himmel", "Bluish mountains under a clear sky") },
      { file: "gallery/02-boat.jpg", alt: t("Un voilier sur le lac au coucher du soleil", "Ein Segelboot auf dem See bei Sonnenuntergang", "A sailing boat on the lake at sunset") },
      { file: "gallery/03-meadow.jpg", alt: t("Une prairie fleurie", "Eine Blumenwiese", "A meadow in flower") },
      { file: "gallery/04-lanterns.jpg", alt: t("Des lanternes dans la nuit", "Laternen in der Nacht", "Lanterns at night") },
      { file: "gallery/05-vineyard.jpg", alt: t("Des rangs de vigne au soleil", "Rebzeilen in der Sonne", "Rows of vines in the sun") },
      {
        file: "gallery/06-reception-garden.jpg",
        alt: t("Le jardin de la réception et sa tente", "Der Garten der Feier mit dem Zelt", "The reception garden and its marquee"),
        celebrations: ["reception"],
      },
    ],
  },

  story: {
    title: t("Notre histoire", "Unsere Geschichte", "Our story"),
    lead: t("Tout a commencé par une lettre égarée.", "Alles begann mit einem verirrten Brief.", "It all began with a misdelivered letter."),
    cover: { file: "story/letters.jpg", alt: t("Deux lettres posées l’une sur l’autre", "Zwei übereinanderliegende Briefe", "Two letters lying on top of each other") },
    blocks: [
      {
        type: "paragraph",
        text: t(
          "Une lettre adressée à l’ancien locataire, un mot laissé sur la boîte aux lettres, puis une réponse : c’est ainsi que nous nous sommes rencontrés.",
          "Ein Brief an den Vormieter, eine Notiz am Briefkasten, dann eine Antwort: So haben wir uns kennengelernt.",
          "A letter for the previous tenant, a note left on the letterbox, then a reply: that is how we met.",
        ),
      },
      { type: "quote", text: t("« Je crois que ceci est à vous. »", "„Ich glaube, das gehört Ihnen.“", "“I believe this is yours.”") },
      { type: "divider" },
      {
        type: "paragraph",
        text: t(
          "Des années plus tard, nous voici au bord du lac, impatients de fêter ce jour avec vous.",
          "Jahre später stehen wir hier am See und freuen uns darauf, diesen Tag mit Ihnen zu feiern.",
          "Years later, here we are by the lake, looking forward to celebrating this day with you.",
        ),
      },
    ],
  },
};
