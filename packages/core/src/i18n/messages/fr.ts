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
    site: {
      skipToContent: "Aller au contenu",
      home: "Accueil",
      homeOf: "{couple}, accueil",
      navLabel: "Menu principal",
      menu: "Menu",
    },
    languageSwitcher: { label: "Langue" },
    logout: "Se déconnecter",
    legalPages: {
      back: "Retour",
      notice: {
        title: "Mentions légales",
        publisherTitle: "Éditeur",
        publisherText: "Site privé de mariage publié par {publisher}. Contact : {email}.",
        hostingTitle: "Hébergement",
        hostingText: "Site hébergé par {hosting}. Base de données : {region}.",
        builtTitle: "Réalisation",
        builtText: "Site réalisé avec Noces, logiciel libre sous licence MIT.",
        propertyTitle: "Propriété",
        propertyText: "Les textes et les photos appartiennent à leurs auteurs et ne peuvent être réutilisés sans leur accord.",
      },
      privacy: {
        title: "Confidentialité",
        intro: "Ce site est privé : il ne s’ouvre qu’avec un code ou un lien d’invitation et n’est pas indexé par les moteurs de recherche.",
        whoTitle: "Responsable",
        whoText: "{publisher}, joignable à {email}.",
        whatTitle: "Ce que nous enregistrons, et pourquoi",
        attempts: "Les essais de code d’accès : une empreinte de votre adresse IP (jamais l’adresse elle-même), la date et le résultat, pour bloquer les essais répétés. Effacés au bout de {days} jours.",
        names: "Votre prénom et votre nom, si vous entrez avec un code partagé par un groupe : pour que les mariés sachent qui a consulté le site.",
        cookies: "Des cookies indispensables seulement : la session d’accès (30 jours), l’étape du nom (15 minutes) et la langue choisie (un an). Aucune mesure d’audience, aucune publicité.",
        admins: "Pour les personnes qui gèrent le site : leur nom, leur e-mail, leur mot de passe sous forme chiffrée et le journal de leurs actions.",
        whereTitle: "Où sont les données",
        whereText: "Le site est hébergé par {hosting}. Base de données : {region}.",
        howLongTitle: "Combien de temps",
        howLongText: "Les données des invité(e)s sont supprimées le {date} au plus tard.",
        rightsTitle: "Vos droits",
        rightsText: "Vous pouvez demander à consulter, corriger ou supprimer les données qui vous concernent en écrivant à {email}. Vous pouvez aussi saisir l’autorité de protection des données de votre pays.",
      },
    },
    legal: { notice: "Mentions légales", privacy: "Confidentialité" },
  },
};

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type CoreMessages = Widen<typeof fr>;
