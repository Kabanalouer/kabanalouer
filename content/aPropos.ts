// Textes de la page À propos (/a-propos · /en/about), refonte du 2026-11-29. Français et anglais dans le même fichier :
// la version anglaise a exactement les mêmes sections et le même ordre. Lu par app/a-propos/page.tsx, qui applique
// la typographie française (fr() de lib/frTypography.ts : espace insécable avant : ; ? ! $, apostrophe ’) aux textes français.
// Les espaces insécables avant « % » sont écrites ici ( ).

export interface AProposContent {
  meta: { title: string; description: string; ogAlt: string };
  hero: { badgeBefore: string; badgeAfter: string; h1: string; sub: string; btnTravelers: string; btnOwners: string };
  free: {
    eyebrow: string;
    title: string;
    accent: string;
    text: string;
    tiles: { figure: string; title: string; desc: string }[];
    modelEyebrow: string;
    modelTitle: string;
    modelText: string;
    modelSmall: string;
  };
  owners: {
    eyebrow: string;
    title: string;
    text: string;
    example: { title: string; platformLabel: string; platformValue: string; usLabel: string; usValue: string; note: string };
    cta: string;
    steps: { title: string; desc: string }[];
  };
  travelers: {
    eyebrow: string;
    title: string;
    accent: string;
    desc: string;
    steps: string[];
    button: string;
  };
  origin: { eyebrow: string; title: string; p1: string; p2: string; signatureRole: string; photoAlt: string };
  faq: { title: string; intro: string; items: { q: string; a: string }[] };
  cta: {
    travelers: { eyebrow: string; title: string; link: string };
    owners: { eyebrow: string; title: string; link: string };
  };
}

export const A_PROPOS: Record<"fr" | "en", AProposContent> = {
  fr: {
    meta: {
      title: "À propos de Kabanalouer · Location de chalets sans frais au Québec",
      description: "Kabanalouer met en contact voyageurs et propriétaires de chalets au Québec. Gratuit pour publier, aucune commission, aucuns frais de service. Fondé par Simon Lemay.",
      ogAlt: "Kabanalouer, location de chalets sans frais au Québec",
    },
    hero: {
      badgeBefore: "Fait avec",
      badgeAfter: "au Québec",
      h1: "On a retiré l'intermédiaire. Et ses frais.",
      sub: "Kabanalouer met en contact les voyageurs et les propriétaires de chalets au Québec. Gratuit pour les deux. Le reste se règle entre vous.",
      btnTravelers: "Je cherche un chalet",
      btnOwners: "J'ai un chalet à louer",
    },
    free: {
      eyebrow: "Notre modèle",
      title: "100 % gratuit.",
      accent: "Vraiment.",
      text: "Pas seulement pour publier. Il n'y a aucuns frais à aucune étape, ni pour le proprio, ni pour le voyageur.",
      tiles: [
        { figure: "0 $", title: "pour publier", desc: "Créer et garder votre annonce en ligne ne coûte rien." },
        { figure: "0 %", title: "de commission", desc: "Rien n'est retenu sur vos réservations." },
        { figure: "0 $", title: "de frais de transaction", desc: "Le voyageur vous paie directement. On ne touche pas à l'argent." },
        { figure: "0 $", title: "pour les voyageurs", desc: "Aucuns frais de service ajoutés au prix du chalet." },
      ],
      modelEyebrow: "Alors, comment on gagne notre vie ?",
      modelTitle: "Bientôt : la mise en avant, en option.",
      modelText: "Éventuellement, les proprios qui le veulent pourront payer pour booster leur annonce et gagner en visibilité. Ce sera toujours optionnel. Publier, recevoir des demandes et louer restera gratuit, sans commission.",
      modelSmall: "Pas d'abonnement. Pas de carte de crédit demandée.",
    },
    owners: {
      eyebrow: "Pour les proprios",
      title: "Chaque dollar de la location reste à vous.",
      text: "Sur les grandes plateformes, une commission est retenue sur chaque séjour. Ici, le voyageur vous paie directement, selon vos conditions.",
      example: {
        title: "Exemple : séjour de 2 nuits à 400 $ la nuit",
        platformLabel: "Commission d'une grande plateforme (3 % à 15 %)",
        platformValue: "− 24 $ à − 120 $",
        usLabel: "Sur Kabanalouer",
        usValue: "800 $ pour vous",
        note: "Exemple fictif. Les commissions varient selon la plateforme et l'option choisie.",
      },
      cta: "Ajouter mon chalet gratuitement",
      steps: [
        { title: "Ajoutez votre chalet", desc: "Photos, description, équipements. Ou réclamez votre fiche si elle est déjà en ligne." },
        { title: "Recevez les demandes", desc: "Les voyageurs vous écrivent directement. Vous répondez quand vous voulez." },
        { title: "Fixez vos conditions", desc: "Vos prix, vos dates, vos règles, votre moyen de paiement." },
        { title: "Gardez tout", desc: "Aucune commission. Le montant de la location est entièrement à vous." },
      ],
    },
    travelers: {
      eyebrow: "Pour les voyageurs",
      title: "Même chalet, mêmes dates.",
      accent: "Moins cher ici.",
      desc: "Les grandes plateformes ajoutent des frais de service au moment de payer. Ici, vous écrivez directement au proprio et vous payez le prix du chalet, c'est tout.",
      steps: ["Trouvez un chalet partout au Québec.", "Écrivez directement au proprio.", "Entendez-vous sur les dates et le prix. Sans frais de service."],
      button: "Explorer les chalets",
    },
    origin: {
      eyebrow: "D'où vient Kabanalouer",
      title: "Des proprios de chalets, fatigués de payer pour être mis en contact.",
      p1: "Les grandes plateformes prélèvent beaucoup au passage : des frais de service ajoutés à la facture des voyageurs, une commission retenue sur chaque séjour, et des échanges filtrés qui empêchent les gens de vraiment se parler avant de s'entendre. Au bout du compte, tout le monde paie plus cher pour un service dont la valeur principale est de mettre deux personnes en contact.",
      p2: "On a gardé ce qui fonctionne : une belle vitrine, des annonces claires, une messagerie simple. Et on a enlevé le reste.",
      signatureRole: "fondateur",
      photoAlt: "Simon Lemay, fondateur de Kabanalouer",
    },
    faq: {
      title: "« C'est quoi, le piège ? »",
      intro: "La question qu'on nous pose le plus. Les réponses franches.",
      items: [
        { q: "C'est vraiment gratuit pour les proprios ?", a: "Oui. Publier votre annonce est gratuit, recevoir des demandes est gratuit, et il n'y a aucune commission ni aucuns frais de transaction sur vos réservations. Le voyageur vous paie directement, selon vos conditions." },
        { q: "Alors, comment Kabanalouer fait-il de l'argent ?", a: "Éventuellement, les proprios qui le souhaitent pourront booster leur annonce pour gagner en visibilité. C'est une option payante, jamais obligatoire. Tout le reste reste gratuit : publier, recevoir des demandes et louer, sans commission." },
        { q: "Si je ne booste pas mon annonce, est-elle pénalisée ?", a: "Non. Votre annonce reste en ligne, visible dans la recherche et dans les pages de région et de thème, comme aujourd'hui. Les annonces boostées pourront apparaître plus en évidence, et elles seront clairement identifiées comme telles." },
        { q: "Comment le voyageur me paie-t-il ?", a: "Directement, par le moyen que vous choisissez : virement, dépôt, votre propre système de réservation. Kabanalouer ne touche pas à l'argent." },
        { q: "Mon chalet est déjà sur Airbnb ou ailleurs. Je peux l'ajouter ?", a: "Oui. Kabanalouer s'ajoute à vos autres canaux. Vous gardez vos calendriers et vos règles." },
        { q: "Et pour les voyageurs, y a-t-il des frais ?", a: "Non. Vous écrivez au proprio, vous vous entendez sur les dates et le prix, et vous payez le prix du chalet, sans frais de service." },
      ],
    },
    cta: {
      travelers: { eyebrow: "Voyageurs", title: "Trouvez votre chalet, sans frais de service.", link: "Explorer les chalets →" },
      owners: { eyebrow: "Proprios", title: "Ajoutez votre chalet. C'est gratuit, au complet.", link: "Ajouter mon chalet →" },
    },
  },
  en: {
    meta: {
      title: "About Kabanalouer · Cabin rentals with no fees in Quebec",
      description: "Kabanalouer connects travelers and cabin owners in Quebec. Free to list, no commission, no service fees. Founded by Simon Lemay.",
      ogAlt: "Kabanalouer, cabin rentals with no fees in Quebec",
    },
    hero: {
      badgeBefore: "Made with",
      badgeAfter: "in Quebec",
      h1: "We removed the middleman. And its fees.",
      sub: "Kabanalouer connects travelers and cabin owners in Quebec. Free for both. The rest is between you.",
      btnTravelers: "I'm looking for a cabin",
      btnOwners: "I have a cabin to rent out",
    },
    free: {
      eyebrow: "Our model",
      title: "100% free.",
      accent: "Really.",
      text: "Not just to list. There are no fees at any step, for the owner or for the traveler.",
      tiles: [
        { figure: "$0", title: "to list", desc: "Creating your listing and keeping it online costs nothing." },
        { figure: "0%", title: "commission", desc: "Nothing is withheld from your bookings." },
        { figure: "$0", title: "in transaction fees", desc: "The traveler pays you directly. We never handle the money." },
        { figure: "$0", title: "for travelers", desc: "No service fees added to the price of the cabin." },
      ],
      modelEyebrow: "So how do we make a living?",
      modelTitle: "Soon: optional promotion.",
      modelText: "Eventually, owners who want to will be able to pay to boost their listing and get more visibility. It will always be optional. Listing, receiving requests and renting out will stay free, with no commission.",
      modelSmall: "No subscription. No credit card required.",
    },
    owners: {
      eyebrow: "For owners",
      title: "Every dollar of the rental stays with you.",
      text: "On the big platforms, a commission is withheld on every stay. Here, the traveler pays you directly, on your terms.",
      example: {
        title: "Example: a 2-night stay at $400 a night",
        platformLabel: "Commission on a big platform (3% to 15%)",
        platformValue: "− $24 to − $120",
        usLabel: "On Kabanalouer",
        usValue: "$800 for you",
        note: "Fictional example. Commissions vary by platform and by option chosen.",
      },
      cta: "Add my cabin for free",
      steps: [
        { title: "Add your cabin", desc: "Photos, description, amenities. Or claim your listing if it's already online." },
        { title: "Receive requests", desc: "Travelers write to you directly. You reply whenever you want." },
        { title: "Set your terms", desc: "Your prices, your dates, your rules, your way of getting paid." },
        { title: "Keep everything", desc: "No commission. The full amount of the rental is yours." },
      ],
    },
    travelers: {
      eyebrow: "For travelers",
      title: "Same cabin, same dates.",
      accent: "Cheaper here.",
      desc: "The big platforms add service fees at checkout. Here, you write directly to the owner and pay the price of the cabin, that's all.",
      steps: ["Find a cabin anywhere in Quebec.", "Write directly to the owner.", "Agree on the dates and the price. No service fees."],
      button: "Explore cabins",
    },
    origin: {
      eyebrow: "Where Kabanalouer comes from",
      title: "Cabin owners, tired of paying just to be put in touch.",
      p1: "The big platforms take a lot along the way: service fees added to travelers' bills, a commission withheld on every stay, and filtered exchanges that keep people from really talking before they reach an agreement. In the end, everyone pays more for a service whose main value is putting two people in touch.",
      p2: "We kept what works: a great showcase, clear listings, simple messaging. And we removed the rest.",
      signatureRole: "founder",
      photoAlt: "Simon Lemay, founder of Kabanalouer",
    },
    faq: {
      title: "“What's the catch?”",
      intro: "The question we get asked the most. Straight answers.",
      items: [
        { q: "Is it really free for owners?", a: "Yes. Listing your cabin is free, receiving requests is free, and there is no commission or transaction fee on your bookings. The traveler pays you directly, on your terms." },
        { q: "So how does Kabanalouer make money?", a: "Eventually, owners who want to will be able to boost their listing to get more visibility. It's a paid option, never mandatory. Everything else stays free: listing, receiving requests and renting out, with no commission." },
        { q: "If I don't boost my listing, is it penalized?", a: "No. Your listing stays online, visible in search and on the region and theme pages, as it is today. Boosted listings may appear more prominently, and they will be clearly labeled as such." },
        { q: "How does the traveler pay me?", a: "Directly, in the way you choose: bank transfer, deposit, your own booking system. Kabanalouer never handles the money." },
        { q: "My cabin is already on Airbnb or elsewhere. Can I add it?", a: "Yes. Kabanalouer adds to your other channels. You keep your calendars and your rules." },
        { q: "And for travelers, are there any fees?", a: "No. You write to the owner, agree on the dates and the price, and pay the price of the cabin, with no service fees." },
      ],
    },
    cta: {
      travelers: { eyebrow: "Travelers", title: "Find your cabin, with no service fees.", link: "Explore cabins →" },
      owners: { eyebrow: "Owners", title: "Add your cabin. It's completely free.", link: "Add my cabin →" },
    },
  },
};
