export const fr = {
  core: {
    access: {
      metaTitle: "Accès",
      title: "Une invitation",
      intro: "Bienvenue. Saisissez le code figurant sur votre invitation.",
      codeLabel: "Code d’invitation",
      placeholder: "Votre code d’accès",
      submit: "Entrer",
      submitting: "Vérification…",
      errors: {
        invalid: "Ce code n’est pas reconnu. Vérifiez votre invitation et réessayez.",
        rate_limited: "Trop d’essais. Merci de réessayer dans un quart d’heure.",
        unavailable: "Le site est momentanément indisponible. Réessayez dans quelques instants.",
        expired: "Votre saisie a expiré. Saisissez de nouveau votre code.",
      },
      name: {
        intro: "Pour entrer, indiquez votre prénom et votre nom.",
        firstName: "Prénom",
        lastName: "Nom",
        missing: "Indiquez votre prénom et votre nom.",
      },
    },
    languageSwitcher: { label: "Langue" },
    logout: "Se déconnecter",
    legal: { notice: "Mentions légales", privacy: "Confidentialité" },
  },
};

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type CoreMessages = Widen<typeof fr>;
