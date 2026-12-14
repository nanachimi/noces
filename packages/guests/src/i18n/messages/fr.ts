/*
 * Texts of the guests module on the guest site (namespace "guests"). ICU plurals ({n, plural, …});
 * gender-neutral wording.
 */
export const fr = {
  guests: {
    nav: { rsvp: "Répondre" },
    rsvp: {
      metaTitle: "Répondre à l’invitation",
      title: "Votre réponse",
      intro: "Dites-nous qui sera là à chaque célébration de votre invitation.",
      deadline: "Merci de répondre au plus tard le {date}.",
      closed: "Les réponses sont closes depuis le {date}. Pour tout changement, écrivez directement au couple.",
      personalOnly: "Pour répondre, ouvrez le lien personnel reçu avec votre invitation : il indique les personnes invitées.",
      nothingToAnswer: "Votre invitation ne demande pas de réponse.",
      saved: "Merci ! Votre réponse est enregistrée.",
      answeredOn: "Réponse enregistrée le {date}.",
      editUntil: "Vous pouvez la modifier jusqu’au {date}.",
      edit: "Modifier ma réponse",
      summaryTitle: "Qui vient",
      nobody: "Personne",
      childMark: "enfant",
      peopleTitle: "Les personnes invitées",
      peopleHint: "Complétez ou corrigez les noms si besoin. Une ligne laissée vide n’est pas comptée.",
      person: "Personne {n}",
      firstName: "Prénom",
      lastName: "Nom",
      lastNameOptional: "Nom (facultatif)",
      childrenTitle: "Enfants",
      childrenHint: "Votre invitation compte jusqu’à {n, plural, one {# enfant} other {# enfants}}.",
      child: "Enfant {n}",
      addChild: "Ajouter un enfant",
      removeChild: "Retirer {name} de la réponse",
      attendLegend: "{celebration}, {date}",
      yes: "Oui",
      no: "Non",
      submit: "Envoyer ma réponse",
      sending: "Envoi…",
      errorsTitle: "Votre réponse n’est pas encore complète :",
      errors: {
        required: "{who} : indiquez le prénom.",
        tooLong: "{who} : ce nom est trop long.",
        answer: "{who} : répondez pour « {celebration} ».",
        tooManyAdults: "Votre invitation compte {n, plural, one {# adulte} other {# adultes}} au plus.",
        tooManyChildren: "Votre invitation compte {n, plural, one {# enfant} other {# enfants}} au plus.",
        empty: "Indiquez au moins une personne.",
        invalid: "Votre réponse n’a pas pu être lue : rechargez la page, puis réessayez.",
        closed: "Les réponses sont closes.",
        session: "Votre session a pris fin : rouvrez votre lien personnel.",
        saveFailed: "Votre réponse n’a pas pu être enregistrée. Réessayez dans un instant.",
      },
    },
    invitation: {
      subject: "Invitation au mariage de {couple}",
      message: "Bonjour {name},\n\n{couple} ont la joie de vous inviter à leur mariage. Voici votre invitation personnelle, pour découvrir le programme et nous répondre :\n\n{url}\n\nCe lien vous est réservé : merci de ne pas le transmettre.",
    },
    privacy: {
      invitations: "Pour chaque invitation : le nom du foyer, les prénoms et noms des personnes invitées et, si le couple les a notés, une adresse e-mail et un numéro WhatsApp pour envoyer le lien personnel.",
      answers: "Votre réponse : qui vient à quelle célébration, avec la date de chaque envoi.",
    },
  },
};

type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type GuestsMessages = Widen<typeof fr>;
