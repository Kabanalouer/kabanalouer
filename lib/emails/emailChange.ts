import { SITE_URL } from "@/lib/siteUrl";
import { escapeHtml, maskEmail } from "@/lib/emailChange";
import { renderEmail } from "./renderEmail";
import { sendEmail } from "./send";

// Courriels du changement d'adresse du compte (lib/emailChange.ts). Textes dans
// le code, comme les courriels de connexion : ce sont des messages de sécurité.

const FROM = "Kabanalouer <info@kabanalouer.ca>";

type Lang = "fr" | "en";

// Lien de confirmation, envoyé à la NOUVELLE adresse.
export async function sendEmailChangeConfirmEmail({
  to,
  lang,
  token,
}: {
  to: string;
  lang: Lang;
  token: string;
}): Promise<{ error: Error | null }> {
  const url = `${SITE_URL}${lang === "en" ? "/en" : ""}/dashboard/profile#email_token=${encodeURIComponent(token)}`;
  const fr = lang === "fr";
  const html = renderEmail({
    lang,
    heading: fr ? "Confirme ta nouvelle adresse courriel" : "Confirm your new email address",
    body: fr
      ? "Tu as demandé de recevoir tes demandes et tes messages Kabanalouer à cette adresse. Clique sur le bouton ci-dessous pour confirmer. Ce sera aussi ton adresse de connexion. Le lien est valide 24 heures."
      : "You asked to receive your Kabanalouer requests and messages at this address. Click the button below to confirm. It will also be your sign-in address. The link is valid for 24 hours.",
    buttonLabel: fr ? "Confirmer mon adresse" : "Confirm my address",
    buttonUrl: url,
    footerNote: fr
      ? "Si tu n'as pas fait cette demande, ignore ce courriel : rien ne changera."
      : "If you didn't make this request, ignore this email: nothing will change.",
  });
  const { error } = await sendEmail({
    from: FROM,
    to: [to],
    subject: fr ? "Confirme ta nouvelle adresse courriel Kabanalouer" : "Confirm your new Kabanalouer email address",
    html,
  });
  return { error: error ? new Error(error.message) : null };
}

// Avis envoyé à l'ANCIENNE adresse une fois le changement fait.
export async function sendEmailChangedNoticeEmail({
  to,
  lang,
  newEmail,
}: {
  to: string;
  lang: Lang;
  newEmail: string;
}): Promise<{ error: Error | null }> {
  const fr = lang === "fr";
  const masked = escapeHtml(maskEmail(newEmail));
  const html = renderEmail({
    lang,
    heading: fr ? "L'adresse de ton compte a changé" : "Your account email address changed",
    body: fr
      ? `L'adresse de ton compte Kabanalouer est maintenant ${masked}. Tes demandes et tes messages n'arriveront plus ici.`
      : `Your Kabanalouer account address is now ${masked}. Your requests and messages will no longer arrive here.`,
    buttonLabel: fr ? "Ce n'était pas moi" : "This wasn't me",
    buttonUrl: "mailto:info@kabanalouer.ca",
    footerNote: fr
      ? "Si tu n'as pas fait ce changement, écris-nous tout de suite en répondant à ce courriel."
      : "If you didn't make this change, write to us right away by replying to this email.",
  });
  const { error } = await sendEmail({
    from: FROM,
    to: [to],
    subject: fr ? "L'adresse de ton compte Kabanalouer a changé" : "Your Kabanalouer account email address changed",
    html,
    replyTo: "info@kabanalouer.ca",
  });
  return { error: error ? new Error(error.message) : null };
}

// Avis envoyé à l'ANCIENNE adresse dès la DEMANDE (avant toute confirmation) :
// si le compte est utilisé par quelqu'un d'autre, le vrai propriétaire peut réagir.
export async function sendEmailChangeRequestedNoticeEmail({
  to,
  lang,
  newEmail,
}: {
  to: string;
  lang: Lang;
  newEmail: string;
}): Promise<{ error: Error | null }> {
  const fr = lang === "fr";
  const masked = escapeHtml(maskEmail(newEmail));
  const html = renderEmail({
    lang,
    heading: fr ? "Demande de changement d'adresse" : "Email address change requested",
    body: fr
      ? `Quelqu'un a demandé de remplacer l'adresse de ton compte Kabanalouer par ${masked}. Rien n'a changé pour l'instant : le changement n'aura lieu que si la nouvelle adresse est confirmée dans les 24 heures.`
      : `Someone asked to replace your Kabanalouer account address with ${masked}. Nothing has changed yet: the change only happens if the new address is confirmed within 24 hours.`,
    buttonLabel: fr ? "Ce n'était pas moi" : "This wasn't me",
    buttonUrl: "mailto:info@kabanalouer.ca",
    footerNote: fr
      ? "Si c'est toi, tu n'as rien à faire ici. Sinon, écris-nous tout de suite en répondant à ce courriel."
      : "If this was you, there's nothing to do here. If not, write to us right away by replying to this email.",
  });
  const { error } = await sendEmail({
    from: FROM,
    to: [to],
    subject: fr ? "Demande de changement d'adresse sur ton compte Kabanalouer" : "Email address change requested on your Kabanalouer account",
    html,
    replyTo: "info@kabanalouer.ca",
  });
  return { error: error ? new Error(error.message) : null };
}
