import type { CoreMessages } from "./fr";

export const en: CoreMessages = {
  core: {
    access: {
      metaTitle: "Access",
      title: "An invitation",
      intro: "Welcome. Please enter the code from your invitation.",
      codeLabel: "Invitation code",
      placeholder: "Your access code",
      submit: "Enter",
      submitting: "Checking…",
      errors: {
        invalid: "This code is not recognised. Please check your invitation and try again.",
        rate_limited: "Too many attempts. Please try again in fifteen minutes.",
        unavailable: "The site is temporarily unavailable. Please try again in a moment.",
        expired: "Your entry has expired. Please enter your code again.",
      },
      name: {
        intro: "To enter, please give your first and last name.",
        firstName: "First name",
        lastName: "Last name",
        missing: "Please give your first and last name.",
      },
    },
    languageSwitcher: { label: "Language" },
    logout: "Sign out",
    legal: { notice: "Legal notice", privacy: "Privacy" },
  },
};
