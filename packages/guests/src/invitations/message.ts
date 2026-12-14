/*
 * The message sent with a personal link, in the household's language: from the module's
 * configuration (`message`) or the default text of the guest site. Sent by the couple from their
 * own phone or mailbox: Noces prepares the WhatsApp and e-mail links, it sends nothing itself.
 */

/** Fills "{name}", "{couple}" and "{url}". */
export function fillMessage(template: string, vars: { name: string; couple: string; url: string }) {
  return template.replace(/\{(name|couple|url)\}/g, (_, key: keyof typeof vars) => vars[key]);
}

/** WhatsApp with the message ready (wa.me), to send from the couple's phone. */
export const whatsappUrl = (phone: string, text: string) => `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

/** The couple's mail application with the message ready. */
export const mailtoUrl = (email: string, subject: string, body: string) => `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
