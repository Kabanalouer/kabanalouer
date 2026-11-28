// Textes de la page Comment ça marche (/comment-ca-marche · /en/how-it-works), refonte du 2026-11-29, destinée aux voyageurs.
// Français et anglais dans le même fichier : mêmes sections, même ordre. Lu par app/comment-ca-marche/page.tsx.
// Le français passe par fr() (lib/frTypography.ts) au rendu : espace insécable avant : ; ? ! $, apostrophe ’.

export interface CommentCaMarcheContent {
  meta: { title: string; description: string; howToName: string };
  header: { eyebrow: string; h1: string; sub: string };
  steps: { title: string; summary: string; detail: string; link?: { label: string; href: string } }[];
  stepWord: string; // « Étape »
  illus: {
    searchPlace: string;
    searchWhen: string;
    chips: string[];
    messageTraveler: string;
    messageOwner: string;
    messageCaption: string;
    recapStay: string;
    recapStayValue: string;
    recapTaxes: string;
    recapTaxesValue: string;
    recapFee: string;
    recapFeeValue: string;
    recapNote: string;
  };
  compare: { eyebrow: string; title: string; accent: string };
  trust: {
    eyebrow: string;
    title: string;
    items: { title: string; text: string; linkLabel?: string; linkHref?: string }[];
  };
  faq: { title: string; ask: string; askLink: string; items: { q: string; a: string }[] };
  cta: { title: string; sub: string; button: string };
}

export const COMMENT_CA_MARCHE: Record<"fr" | "en", CommentCaMarcheContent> = {
  fr: {
    meta: {
      title: "Comment louer un chalet sans frais de service · Kabanalouer",
      description: "Louez un chalet au Québec en 3 étapes : trouvez-le, écrivez au propriétaire, réservez directement avec lui. Aucuns frais de service. Conseils pour réserver en confiance.",
      howToName: "Louer un chalet sans frais de service sur Kabanalouer",
    },
    header: {
      eyebrow: "Comment ça marche · Voyageurs",
      h1: "Louez un chalet en 3 étapes. Sans frais de service.",
      sub: "Vous trouvez le chalet, vous écrivez au proprio, vous vous entendez directement avec lui. Kabanalouer ne prend rien au passage.",
    },
    steps: [
      {
        title: "Trouvez votre chalet",
        summary: "Par région, dates, voyageurs et équipements.",
        detail: "Cherchez par région, par dates et par nombre de voyageurs. Filtrez par ce qui compte pour vous : spa, bord de l'eau, chiens acceptés, borne de recharge.",
        link: { label: "Explorer les chalets →", href: "/chalets" },
      },
      {
        title: "Écrivez au proprio",
        summary: "Vos questions et votre demande de prix, directement.",
        detail: "Envoyez une demande de prix ou posez vos questions avec la messagerie. Vous parlez directement à la personne qui connaît le chalet. Un compte gratuit suffit.",
      },
      {
        title: "Réservez avec lui",
        summary: "Vous payez le prix du chalet. Sans frais de service.",
        detail: "Vous vous entendez sur les dates, le prix et le dépôt. Le paiement se fait directement au propriétaire, selon ses modalités. Aucuns frais de service ne s'ajoutent.",
      },
    ],
    stepWord: "Étape",
    illus: {
      searchPlace: "Laurentides",
      searchWhen: "12 au 14 déc. · 6 voyageurs",
      chips: ["Avec spa", "Bord de l'eau", "Chiens acceptés"],
      messageTraveler: "Bonjour ! Le chalet est-il libre du 12 au 14 décembre pour 6 personnes ? Le spa fonctionne-t-il l'hiver ?",
      messageOwner: "Oui, c'est libre, et le spa est ouvert à l'année. Pour 2 nuits, c'est 860 $ plus les taxes, ménage inclus.",
      messageCaption: "Isabelle, propriétaire · a répondu en 2 h",
      recapStay: "2 nuits · ménage inclus",
      recapStayValue: "860 $",
      recapTaxes: "Taxes",
      recapTaxesValue: "selon le chalet",
      recapFee: "Frais de service Kabanalouer",
      recapFeeValue: "0 $",
      recapNote: "Exemple fictif.",
    },
    compare: { eyebrow: "Ce que vous économisez", title: "Même chalet, mêmes dates.", accent: "Moins cher ici." },
    trust: {
      eyebrow: "Réserver en confiance",
      title: "Sans intermédiaire, quelques bons réflexes.",
      items: [
        { title: "Gardez vos échanges sur Kabanalouer", text: "Utilisez la messagerie au moins jusqu'à l'entente : vous gardez une trace de ce qui a été convenu." },
        { title: "Demandez une confirmation écrite", text: "Dates, prix total, dépôt, politique d'annulation et heure d'arrivée : faites-les confirmer par écrit avant de payer." },
        { title: "Vérifiez le numéro CITQ", text: "Au Québec, les résidences de tourisme doivent afficher un numéro d'enregistrement. Demandez-le s'il n'est pas sur la fiche." },
        {
          title: "Méfiez-vous de l'urgence",
          text: "Un prix trop bas, une pression pour payer tout de suite ou une demande de paiement inhabituelle ? Prenez le temps, et {link}.",
          linkLabel: "signalez-nous l'annonce",
          linkHref: "/contact?sujet=idee",
        },
      ],
    },
    faq: {
      title: "Questions fréquentes",
      ask: "Une autre question ?",
      askLink: "Écrivez-nous",
      items: [
        { q: "Est-ce que je paie quelque chose à Kabanalouer ?", a: "Non. Kabanalouer met en contact les voyageurs et les propriétaires. Le paiement se fait directement entre vous et le propriétaire, selon les modalités convenues ensemble. Aucuns frais de service ne s'ajoutent." },
        { q: "Comment contacter un propriétaire ?", a: "Cliquez sur « Contacter le propriétaire » ou faites une demande de prix sur la fiche du chalet. Un compte gratuit est nécessaire pour envoyer un message." },
        { q: "Faut-il payer pour créer un compte ?", a: "Non. La création de compte voyageur est entièrement gratuite." },
        { q: "Comment savoir si un chalet est disponible ?", a: "Chaque fiche affiche un calendrier de disponibilités mis à jour par le propriétaire. Vous pouvez aussi filtrer par dates dans la recherche. Le propriétaire confirme toujours les dates par message." },
        { q: "Comment se fait le paiement ?", a: "Directement au propriétaire, selon ses modalités : virement, carte de crédit, système de réservation du chalet. Il peut demander un dépôt pour confirmer la réservation." },
        { q: "Que faire si le propriétaire ne répond pas ?", a: "Attendez de 24 à 48 heures. Sans réponse, contactez un autre chalet semblable : plusieurs propriétaires offrent des chalets comparables dans la même région." },
      ],
    },
    cta: { title: "Prêt à trouver votre chalet ?", sub: "Partout au Québec, directement avec les proprios.", button: "Explorer les chalets" },
  },
  en: {
    meta: {
      title: "How to rent a cabin with no service fees · Kabanalouer",
      description: "Rent a cabin in Quebec in 3 steps: find it, write to the owner, book directly with them. No service fees. Tips for booking with confidence.",
      howToName: "Rent a cabin with no service fees on Kabanalouer",
    },
    header: {
      eyebrow: "How it works · Travelers",
      h1: "Rent a cabin in 3 steps. No service fees.",
      sub: "You find the cabin, you write to the owner, you agree directly with them. Kabanalouer takes nothing along the way.",
    },
    steps: [
      {
        title: "Find your cabin",
        summary: "By region, dates, guests and amenities.",
        detail: "Search by region, dates and number of guests. Filter by what matters to you: hot tub, waterfront, dogs welcome, EV charger.",
        link: { label: "Explore cabins →", href: "/chalets" },
      },
      {
        title: "Write to the owner",
        summary: "Your questions and your price request, directly.",
        detail: "Send a price request or ask your questions through messaging. You talk directly to the person who knows the cabin. A free account is all you need.",
      },
      {
        title: "Book with them",
        summary: "You pay the price of the cabin. No service fees.",
        detail: "You agree on the dates, the price and the deposit. Payment is made directly to the owner, on their terms. No service fees are added.",
      },
    ],
    stepWord: "Step",
    illus: {
      searchPlace: "Laurentians",
      searchWhen: "Dec 12–14 · 6 guests",
      chips: ["Hot tub", "Waterfront", "Dogs welcome"],
      messageTraveler: "Hi! Is the cabin free from December 12 to 14 for 6 people? Does the hot tub work in winter?",
      messageOwner: "Yes, it's free, and the hot tub is open year-round. For 2 nights, it's $860 plus taxes, cleaning included.",
      messageCaption: "Isabelle, owner · replied in 2 h",
      recapStay: "2 nights · cleaning included",
      recapStayValue: "$860",
      recapTaxes: "Taxes",
      recapTaxesValue: "depends on the cabin",
      recapFee: "Kabanalouer service fee",
      recapFeeValue: "$0",
      recapNote: "Fictional example.",
    },
    compare: { eyebrow: "What you save", title: "Same cabin, same dates.", accent: "Cheaper here." },
    trust: {
      eyebrow: "Booking with confidence",
      title: "No middleman, a few good habits.",
      items: [
        { title: "Keep your conversations on Kabanalouer", text: "Use messaging at least until you reach an agreement: you keep a record of what was agreed." },
        { title: "Ask for written confirmation", text: "Dates, total price, deposit, cancellation policy and arrival time: have them confirmed in writing before you pay." },
        { title: "Check the CITQ number", text: "In Quebec, tourist accommodations must display a registration number. Ask for it if it isn't on the listing." },
        {
          title: "Beware of urgency",
          text: "A price that's too low, pressure to pay right away, or an unusual payment request? Take your time, and {link}.",
          linkLabel: "report the listing to us",
          linkHref: "/contact?sujet=idee",
        },
      ],
    },
    faq: {
      title: "Frequently asked questions",
      ask: "Another question?",
      askLink: "Write to us",
      items: [
        { q: "Do I pay anything to Kabanalouer?", a: "No. Kabanalouer puts travelers and owners in touch. Payment is made directly between you and the owner, on the terms you agree on together. No service fees are added." },
        { q: "How do I contact an owner?", a: "Click “Contact the owner” or make a price request on the cabin page. A free account is required to send a message." },
        { q: "Do I have to pay to create an account?", a: "No. Creating a traveler account is completely free." },
        { q: "How do I know if a cabin is available?", a: "Each listing shows an availability calendar updated by the owner. You can also filter by dates in the search. The owner always confirms the dates by message." },
        { q: "How does payment work?", a: "Directly to the owner, on their terms: bank transfer, credit card, the cabin's own booking system. They may ask for a deposit to confirm the booking." },
        { q: "What if the owner doesn't reply?", a: "Wait 24 to 48 hours. If there's no reply, contact another similar cabin: many owners offer comparable cabins in the same region." },
      ],
    },
    cta: { title: "Ready to find your cabin?", sub: "Anywhere in Quebec, directly with the owners.", button: "Explore cabins" },
  },
};
