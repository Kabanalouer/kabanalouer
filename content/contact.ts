// Textes de la page Nous contacter (/contact · /en/contact), refonte du 2026-11-29. Français et anglais dans le même fichier :
// même mise en page, mêmes sujets, mêmes blocs d'aide. Lu par app/contact/page.tsx (en-tête, balises), par
// app/contact/ContactBody.tsx (sujets, bloc « Avant d'écrire », formulaire) et par app/contact/actions.ts (sujet, objet du courriel).
// Le français passe par fr() (lib/frTypography.ts) au rendu. Les espaces insécables autour de « h » (9 h à 17 h) sont écrites ici ( ).

export type ContactSubject = "voyageur" | "proprio" | "idee" | "media";
export const CONTACT_SUBJECTS: ContactSubject[] = ["voyageur", "proprio", "idee", "media"];

export interface HelpButton {
  label: string;
  href: string; // adresse du site sans la langue (localePath l'ajoute), ou « create » pour la création d'annonce
}

export interface ContactContent {
  meta: { title: string; description: string };
  header: { eyebrow: string; h1: string; sub: string; founder: string; quote: string };
  help: { eyebrow: string };
  coords: { emailLabel: string; hoursLabel: string; hours: string; socialLabel: string; socialText: string };
  form: {
    title: string;
    subjectLabel: string;
    name: string;
    namePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    chalet: string;
    chaletPlaceholder: string;
    optional: string;
    message: string;
    submit: string;
    sending: string;
    note: string;
    successTitle: string;
    successBody: string;
    another: string;
    errName: string;
    errEmail: string;
    errMessage: string;
    errServer: string;
  };
  subjects: Record<ContactSubject, { label: string; placeholder: string; help: { title: string; text: string; buttons: HelpButton[] } | null }>;
}

export const CONTACT: Record<"fr" | "en", ContactContent> = {
  fr: {
    meta: {
      title: "Nous contacter · Kabanalouer",
      description: "Une question sur Kabanalouer ? Voyageurs et proprios, écrivez-nous : on vous répond en général en moins de 24 heures ouvrables.",
    },
    header: {
      eyebrow: "Nous contacter",
      h1: "On vous répond. Un vrai humain.",
      sub: "En général en moins de 24 heures ouvrables, du lundi au vendredi.",
      founder: "Simon Lemay, fondateur",
      quote: "C'est souvent moi qui lis vos messages. Les idées pour améliorer le site sont les bienvenues.",
    },
    help: { eyebrow: "Avant d'écrire" },
    coords: { emailLabel: "Courriel", hoursLabel: "Heures de réponse", hours: "Lundi au vendredi, 9 h à 17 h", socialLabel: "Suivez-nous", socialText: "Les nouveaux chalets, les bons plans et un peu d'humour québécois." },
    form: {
      title: "Écrivez-nous",
      subjectLabel: "Sujet",
      name: "Nom",
      namePlaceholder: "Marie Tremblay",
      email: "Courriel",
      emailPlaceholder: "marie@exemple.com",
      chalet: "Lien ou nom de votre chalet",
      chaletPlaceholder: "kabanalouer.ca/chalets/… ou le nom de votre chalet",
      optional: "(facultatif)",
      message: "Message",
      submit: "Envoyer le message",
      sending: "Envoi…",
      note: "Réponse par courriel, en général en moins de 24 heures ouvrables.",
      successTitle: "Message reçu.",
      successBody: "On vous répond par courriel, en général en moins de 24 heures ouvrables.",
      another: "Envoyer un autre message",
      errName: "Entrez votre nom.",
      errEmail: "Entrez une adresse courriel valide.",
      errMessage: "Votre message doit contenir au moins 10 caractères.",
      errServer: "Votre texte est conservé.",
    },
    subjects: {
      voyageur: {
        label: "Je suis voyageur",
        placeholder: "Votre question sur le site ou un problème rencontré…",
        help: {
          title: "Une question sur un chalet ? Écrivez au proprio.",
          text: "Les disponibilités, les prix et les règles du chalet, c'est le propriétaire qui les connaît. Utilisez le bouton « Contacter » sur la fiche du chalet : la réponse sera plus rapide.",
          buttons: [
            { label: "Trouver le chalet", href: "/chalets" },
            { label: "Comment ça marche", href: "/comment-ca-marche" },
          ],
        },
      },
      proprio: {
        label: "Je suis proprio",
        placeholder: "Ce que vous voulez faire avec votre annonce…",
        help: {
          title: "Tout est gratuit, et la plupart des réponses sont ici.",
          text: "Ajouter un chalet, réclamer une fiche existante, gérer vos demandes : la FAQ proprios couvre l'essentiel. Sinon, écrivez-nous, on vous aide à configurer votre annonce.",
          buttons: [
            { label: "FAQ proprios", href: "/faq-hotes" },
            { label: "Ajouter mon chalet", href: "create" },
          ],
        },
      },
      idee: { label: "Une idée ou un problème", placeholder: "Décrivez le problème (page, appareil) ou votre idée…", help: null },
      media: { label: "Média ou partenariat", placeholder: "Votre média ou votre entreprise, et votre demande…", help: null },
    },
  },
  en: {
    meta: {
      title: "Contact us · Kabanalouer",
      description: "A question about Kabanalouer? Travelers and owners, write to us: we usually reply within 24 business hours.",
    },
    header: {
      eyebrow: "Contact us",
      h1: "We answer. A real human.",
      sub: "Usually within 24 business hours, Monday to Friday.",
      founder: "Simon Lemay, founder",
      quote: "I'm often the one reading your messages. Ideas to improve the site are welcome.",
    },
    help: { eyebrow: "Before you write" },
    coords: { emailLabel: "Email", hoursLabel: "Response hours", hours: "Monday to Friday, 9 AM to 5 PM", socialLabel: "Follow us", socialText: "New cabins, deals and a bit of Quebec humour." },
    form: {
      title: "Write to us",
      subjectLabel: "Subject",
      name: "Name",
      namePlaceholder: "Marie Tremblay",
      email: "Email",
      emailPlaceholder: "marie@example.com",
      chalet: "Link or name of your cabin",
      chaletPlaceholder: "kabanalouer.ca/en/cabins/… or the name of your cabin",
      optional: "(optional)",
      message: "Message",
      submit: "Send message",
      sending: "Sending…",
      note: "Reply by email, usually within 24 business hours.",
      successTitle: "Message received.",
      successBody: "We'll reply by email, usually within 24 business hours.",
      another: "Send another message",
      errName: "Enter your name.",
      errEmail: "Enter a valid email address.",
      errMessage: "Your message must be at least 10 characters long.",
      errServer: "Your text is kept.",
    },
    subjects: {
      voyageur: {
        label: "I'm a traveler",
        placeholder: "Your question about the site or a problem you ran into…",
        help: {
          title: "A question about a cabin? Write to the owner.",
          text: "Availability, prices and house rules are something only the owner knows. Use the “Contact” button on the cabin page: the answer will be faster.",
          buttons: [
            { label: "Find the cabin", href: "/chalets" },
            { label: "How it works", href: "/comment-ca-marche" },
          ],
        },
      },
      proprio: {
        label: "I'm an owner",
        placeholder: "What you want to do with your listing…",
        help: {
          title: "Everything is free, and most answers are right here.",
          text: "Adding a cabin, claiming an existing listing, managing your requests: the owner FAQ covers the essentials. Otherwise, write to us and we'll help you set up your listing.",
          buttons: [
            { label: "Owner FAQ", href: "/faq-hotes" },
            { label: "Add my cabin", href: "create" },
          ],
        },
      },
      idee: { label: "An idea or a problem", placeholder: "Describe the problem (page, device) or your idea…", help: null },
      media: { label: "Media or partnership", placeholder: "Your media outlet or company, and your request…", help: null },
    },
  },
};

// Libellé du sujet en tête de l'objet du courriel reçu par l'équipe : toujours en français (c'est notre boîte)
export const SUBJECT_TAG: Record<ContactSubject, string> = {
  voyageur: "Voyageur",
  proprio: "Proprio",
  idee: "Idée ou problème",
  media: "Média ou partenariat",
};

export function parseContactSubject(value: string | string[] | undefined | null): ContactSubject {
  const v = Array.isArray(value) ? value[0] : value;
  return (CONTACT_SUBJECTS as string[]).includes(v ?? "") ? (v as ContactSubject) : "voyageur";
}
