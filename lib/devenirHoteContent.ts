// Textes de la page /devenir-hote (et /en/become-a-host), refonte du 2026-11-29 : propriétaires ET gestionnaires de chalets.
// Français et anglais ici, mêmes sections et même ordre. Le français passe par fr() (lib/frTypography.ts) au rendu
// (espace insécable avant : ; ? ! $, apostrophe ’) ; les espaces insécables avant « % » sont écrites ici ( ).
// La FAQ sert aussi au JSON-LD FAQPage (app/devenir-hote/page.tsx). Le site est toujours gratuit : jamais de durée ni de date.
// Les avantages « gestionnaires » ne listent que ce qui existe vraiment (voir le §0 de la livraison du 2026-11-29).

export type Faq = { q: string; a: string };
export type Profile = "proprio" | "gestionnaire";

export type DevenirHoteContent = {
  meta: { title: string; description: string };
  hero: {
    switchLabel: string;
    optOwner: string;
    optManager: string;
    owner: { h1: string; sub: string };
    manager: { h1: string; sub: string };
    searchLabel: string;
    placeholder: string;
    button: string;
    notOnline: string;
    create: string;
    managerLink: string;
    photoAlt: string;
    cardLabel: string;
    cardWhen: string;
    cardCommission: string;
  };
  zeros: { items: { figure: string; label: string }[]; note: string };
  features: {
    eyebrow: string;
    h2: string;
    badge: string;
    aiTitle: string;
    aiText: string;
    chatQuestion: string;
    chatAnswer: string;
    chatCardTitle: string;
    chatCardMeta: string;
    items: { title: string; text: string }[];
  };
  managers: {
    eyebrow: string;
    h2: string;
    text: string;
    btnAdd: string;
    btnTalk: string;
    items: { title: string; text: string }[];
  };
  calculator: {
    eyebrow: string;
    h2: string;
    text: string;
    priceLabel: string;
    nightsLabel: string;
    nightsUnit: string;
    commissionLabel: string;
    commissionNote: string;
    kabanalouerLabel: string;
    kabanalouerNote: string;
    // Coût Kabanalouer affiché par la calculatrice : toujours 0.
    kabanalouerCost: number;
    pocketPre: string;
    pocketPost: string;
    cta: string;
    note: string;
  };
  faq: { h2: string; ask: string; askLink: string; items: Faq[] };
  banner: { eyebrow: string; title: string; accent: string; text: string };
  sticky: { title: string; subtitle: string; cta: string };
};

const fr: DevenirHoteContent = {
  meta: {
    title: "Ajouter votre chalet gratuitement · Proprios et gestionnaires | Kabanalouer",
    description: "Publiez votre chalet sur Kabanalouer : 100 % gratuit, aucune commission ni frais de transaction. Pour les proprios et les gestionnaires de chalets au Québec.",
  },
  hero: {
    switchLabel: "Votre profil",
    optOwner: "Je loue mon chalet",
    optManager: "Je gère plusieurs chalets",
    owner: {
      h1: "Ajoutez votre chalet. Rapide et 100 % gratuit.",
      sub: "Pas de frais pour publier, pas de commission sur vos réservations, pas de frais de transaction. Les voyageurs vous écrivent et vous paient directement.",
    },
    manager: {
      h1: "Tout votre parc. Zéro commission.",
      sub: "Ajoutez tous vos chalets gratuitement et recevez des demandes directes, sans commission, en plus de vos autres plateformes.",
    },
    searchLabel: "Rechercher votre chalet par nom ou par ville",
    placeholder: "Nom de votre chalet ou ville",
    button: "Trouver ma fiche",
    notOnline: "Pas encore en ligne ?",
    create: "Créer mon annonce",
    managerLink: "Voir ce qui est prévu pour les gestionnaires ↓",
    photoAlt: "Chalet Authentik 50 à Mille-Isles",
    cardLabel: "Nouvelle demande de prix",
    cardWhen: "12 au 14 déc. · 6 voyageurs",
    cardCommission: "Commission retenue : 0 $",
  },
  zeros: {
    items: [
      { figure: "0 $", label: "pour publier" },
      { figure: "0 %", label: "de commission" },
      { figure: "0 $", label: "de frais de transaction" },
      { figure: "0", label: "carte de crédit demandée" },
    ],
    note: "Bientôt, une option payante pour booster votre annonce. Toujours facultative.",
  },
  features: {
    eyebrow: "Une fois en ligne",
    h2: "Plus de visibilité, moins de gestion.",
    badge: "Nouveau",
    aiTitle: "Trouvé par ChatGPT et les autres assistants IA.",
    aiText:
      "De plus en plus de voyageurs demandent à une IA où dormir. Kabanalouer structure la fiche de votre chalet pour que ChatGPT, Gemini, Perplexity et les autres puissent la lire, la comprendre et la recommander.",
    chatQuestion: "Un chalet avec spa près de Tremblant pour 8 personnes, la fin de semaine du 14 février ?",
    chatAnswer: "Voici une option qui correspond à vos critères :",
    chatCardTitle: "Votre chalet",
    chatCardMeta: "Mont-Tremblant · 8 voyageurs · spa",
    items: [
      { title: "Devis automatiques", text: "Votre modèle de devis s'envoie dans vos réponses. Vous n'avez qu'à ajuster le prix selon la demande avant de l'envoyer." },
      { title: "Messagerie intégrée", text: "Toutes vos conversations avec les voyageurs au même endroit, sur ordinateur comme sur mobile." },
      { title: "Import depuis Airbnb", text: "Partez de votre annonce existante : photos, description, équipements et règlement sont repris, sans tout ressaisir." },
    ],
  },
  managers: {
    eyebrow: "Gestionnaires de chalets",
    h2: "Vous gérez 5, 20 ou 80 chalets ? C'est gratuit aussi.",
    text: "Un nouveau canal de réservation directe, sans commission, pour tout votre parc. Plusieurs gestionnaires et domaines y sont déjà.",
    btnAdd: "Ajouter mes chalets",
    btnTalk: "Parler à Simon",
    items: [
      { title: "Tous vos chalets dans un seul compte", text: "Une seule connexion pour gérer vos annonces, vos demandes et vos messages." },
      { title: "Import de vos annonces existantes", text: "Partez de vos annonces Airbnb : photos et description reprises, une annonce à la fois." },
      { title: "Un humain pour vous aider", text: "On vous accompagne pour ajouter vos chalets. Écrivez directement à Simon." },
    ],
  },
  calculator: {
    eyebrow: "Combien vous économisez",
    h2: "Ce que vous louez, vous le gardez. En entier.",
    text: "Faites le calcul avec vos chiffres. Gestionnaire ? Additionnez vos nuits louées de tous vos chalets.",
    priceLabel: "Prix moyen par nuit",
    nightsLabel: "Nuits louées par année",
    nightsUnit: "nuits",
    commissionLabel: "Commission de 15 %",
    commissionNote: "retenue par les plateformes",
    kabanalouerLabel: "Kabanalouer",
    kabanalouerNote: "aucune commission",
    kabanalouerCost: 0,
    pocketPre: "Dans vos poches : ",
    pocketPost: " de plus",
    cta: "Commencer gratuitement",
    note: "Estimation avec une commission de 15 %. Les commissions varient selon la plateforme et l'option choisie.",
  },
  faq: {
    h2: "Vos questions",
    ask: "Une autre question ?",
    askLink: "Écrivez-nous",
    items: [
      { q: "C'est vraiment gratuit ?", a: "Oui. Publier votre chalet est gratuit, sans carte de crédit. Il n'y a aucune commission sur vos réservations et aucuns frais de transaction. Bientôt, une option payante permettra de booster votre annonce. Elle sera toujours facultative." },
      { q: "Je gère plusieurs chalets. Est-ce gratuit aussi ?", a: "Oui, peu importe le nombre de chalets. Écrivez-nous si vous voulez de l'aide pour ajouter tout votre parc." },
      { q: "Dois-je quitter Airbnb ?", a: "Non. Kabanalouer s'ajoute à vos autres plateformes. Vous gardez vos calendriers, vos prix et vos règles." },
      { q: "Qu'est-ce qui est importé depuis mon annonce Airbnb ?", a: "Vos photos, votre titre, votre description, vos équipements, la capacité et le règlement de la maison. Vous pouvez tout revoir et modifier avant de publier." },
      { q: "Comment suis-je payé sans frais de transaction ?", a: "Le voyageur vous paie directement, par le moyen que vous choisissez : virement, dépôt, votre système de réservation. Kabanalouer ne touche pas à l'argent." },
      { q: "Comment fonctionnent les devis automatiques ?", a: "Vous créez une fois votre modèle de devis, qui s'enregistre dans vos réponses automatiques. À chaque demande, vous ajustez le prix selon les dates et le nombre de voyageurs, puis vous l'envoyez en un clic." },
      { q: "Mon chalet est déjà sur Kabanalouer. Comment le réclamer ?", a: "Cherchez-le par son nom ou sa ville avec « Trouver ma fiche », puis validez qu'il vous appartient. Vous pourrez ensuite modifier la fiche et répondre aux voyageurs." },
    ],
  },
  banner: {
    eyebrow: "Déjà sur Kabanalouer ?",
    title: "Votre chalet est peut-être déjà ici.",
    accent: "Réclamez-le.",
    text: "Trouvez votre fiche, validez-la et répondez aux voyageurs.",
  },
  sticky: { title: "Gratuit", subtitle: "Sans commission", cta: "Publier mon chalet" },
};

// EN : traduction maison, mêmes sections que le français.
const en: DevenirHoteContent = {
  meta: {
    title: "List your cabin for free · Owners and property managers | Kabanalouer",
    description: "List your cabin on Kabanalouer: 100% free, no commission or transaction fees. For cabin owners and property managers in Quebec.",
  },
  hero: {
    switchLabel: "Your profile",
    optOwner: "I rent out my cabin",
    optManager: "I manage several cabins",
    owner: {
      h1: "Add your cabin. Fast and 100% free.",
      sub: "No fee to list, no commission on your bookings, no transaction fees. Travelers write to you and pay you directly.",
    },
    manager: {
      h1: "Your whole portfolio. Zero commission.",
      sub: "Add all your cabins for free and receive direct requests, with no commission, on top of your other platforms.",
    },
    searchLabel: "Search for your cabin by name or city",
    placeholder: "Your cabin's name or city",
    button: "Find my listing",
    notOnline: "Not online yet?",
    create: "Create my listing",
    managerLink: "See what's planned for property managers ↓",
    photoAlt: "Chalet Authentik 50 in Mille-Isles",
    cardLabel: "New price request",
    cardWhen: "Dec 12–14 · 6 guests",
    cardCommission: "Commission withheld: $0",
  },
  zeros: {
    items: [
      { figure: "$0", label: "to list" },
      { figure: "0%", label: "commission" },
      { figure: "$0", label: "in transaction fees" },
      { figure: "0", label: "credit card required" },
    ],
    note: "Soon, a paid option to boost your listing. Always optional.",
  },
  features: {
    eyebrow: "Once you're online",
    h2: "More visibility, less work.",
    badge: "New",
    aiTitle: "Found by ChatGPT and other AI assistants.",
    aiText:
      "More and more travelers ask an AI where to stay. Kabanalouer structures your cabin's listing so ChatGPT, Gemini, Perplexity and others can read it, understand it and recommend it.",
    chatQuestion: "A cabin with a hot tub near Tremblant for 8 people, the weekend of February 14?",
    chatAnswer: "Here's an option that matches your criteria:",
    chatCardTitle: "Your cabin",
    chatCardMeta: "Mont-Tremblant · 8 guests · hot tub",
    items: [
      { title: "Automatic quotes", text: "Your quote template goes into your replies. Just adjust the price for each request before sending it." },
      { title: "Built-in messaging", text: "All your conversations with travelers in one place, on desktop and mobile." },
      { title: "Import from Airbnb", text: "Start from your existing listing: photos, description, amenities and house rules are brought over, no retyping." },
    ],
  },
  managers: {
    eyebrow: "Property managers",
    h2: "Managing 5, 20 or 80 cabins? It's free too.",
    text: "A new direct-booking channel, with no commission, for your whole portfolio. Several managers and resorts are already here.",
    btnAdd: "Add my cabins",
    btnTalk: "Talk to Simon",
    items: [
      { title: "All your cabins in one account", text: "One login to manage your listings, your requests and your messages." },
      { title: "Import your existing listings", text: "Start from your Airbnb listings: photos and description brought over, one listing at a time." },
      { title: "A human to help you", text: "We'll help you add your cabins. Write directly to Simon." },
    ],
  },
  calculator: {
    eyebrow: "How much you save",
    h2: "What you earn, you keep. In full.",
    text: "Do the math with your own numbers. Managing several cabins? Add up the nights rented across all of them.",
    priceLabel: "Average price per night",
    nightsLabel: "Nights rented per year",
    nightsUnit: "nights",
    commissionLabel: "15% commission",
    commissionNote: "withheld by platforms",
    kabanalouerLabel: "Kabanalouer",
    kabanalouerNote: "no commission",
    kabanalouerCost: 0,
    pocketPre: "In your pocket: ",
    pocketPost: " more",
    cta: "Start for free",
    note: "Estimate with a 15% commission. Commissions vary by platform and by option chosen.",
  },
  faq: {
    h2: "Your questions",
    ask: "Another question?",
    askLink: "Write to us",
    items: [
      { q: "Is it really free?", a: "Yes. Listing your cabin is free, with no credit card. There is no commission on your bookings and no transaction fees. Soon, a paid option will let you boost your listing. It will always be optional." },
      { q: "I manage several cabins. Is it free too?", a: "Yes, no matter how many cabins. Write to us if you'd like help adding your whole portfolio." },
      { q: "Do I have to leave Airbnb?", a: "No. Kabanalouer adds to your other platforms. You keep your calendars, your prices and your rules." },
      { q: "What is imported from my Airbnb listing?", a: "Your photos, title, description, amenities, capacity and house rules. You can review and edit everything before publishing." },
      { q: "How do I get paid without transaction fees?", a: "The traveler pays you directly, in the way you choose: bank transfer, deposit, your own booking system. Kabanalouer never handles the money." },
      { q: "How do automatic quotes work?", a: "You create your quote template once, and it's saved in your automatic replies. For each request, you adjust the price for the dates and number of travelers, then send it in one click." },
      { q: "My cabin is already on Kabanalouer. How do I claim it?", a: "Search for it by name or city with “Find my listing”, then confirm that it belongs to you. You'll then be able to edit the listing and reply to travelers." },
    ],
  },
  banner: {
    eyebrow: "Already on Kabanalouer?",
    title: "Your cabin may already be here.",
    accent: "Claim it.",
    text: "Find your listing, confirm it and reply to travelers.",
  },
  sticky: { title: "Free", subtitle: "No commission", cta: "List my cabin" },
};

export function getDevenirHoteContent(locale: string): DevenirHoteContent {
  return locale === "en" ? en : fr;
}
