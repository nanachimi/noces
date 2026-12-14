import type { CoreMessages } from "./fr";

export const de: CoreMessages = {
  core: {
    access: {
      metaTitle: "Zugang",
      title: "Eine Einladung",
      intro: "Willkommen. Bitte geben Sie den Code aus Ihrer Einladung ein.",
      codeLabel: "Einladungscode",
      placeholder: "Ihr Zugangscode",
      submit: "Eintreten",
      submitting: "Wird geprüft …",
      errors: {
        invalid: "Dieser Code wurde nicht erkannt. Bitte prüfen Sie Ihre Einladung und versuchen Sie es erneut.",
        rate_limited: "Zu viele Versuche. Bitte versuchen Sie es in einer Viertelstunde erneut.",
        unavailable: "Die Website ist vorübergehend nicht erreichbar. Bitte versuchen Sie es gleich noch einmal.",
        expired: "Ihre Eingabe ist abgelaufen. Bitte geben Sie Ihren Code erneut ein.",
      },
      name: {
        intro: "Bitte geben Sie zum Eintreten Ihren Vor- und Nachnamen an.",
        firstName: "Vorname",
        lastName: "Nachname",
        missing: "Bitte geben Sie Ihren Vor- und Nachnamen an.",
      },
    },
    languageSwitcher: { label: "Sprache" },
    logout: "Abmelden",
    legal: { notice: "Impressum", privacy: "Datenschutz" },
  },
};
