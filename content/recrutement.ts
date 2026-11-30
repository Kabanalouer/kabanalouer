// Textes des 2 pages de recrutement de chalets, refonte du 2026-11-29 : « Trouver mon chalet » (/trouver-mon-chalet · /en/find-my-cabin)
// et « Ajouter un chalet » (/dashboard/listings/new). Français et anglais dans le même fichier : mêmes sections, même ordre.
// Lu par components/claims/FindMyCabin.tsx, app/[locale]/trouver-mon-chalet/page.tsx et components/dashboard/NewListingStepZero.tsx.
// Le français passe par fr() (lib/frTypography.ts) au rendu. Aucun chiffre inventé : ni nombre de vues, ni durée (aucune donnée réelle,
// voir la livraison du 2026-11-29) ; les badges de demandes ne s'affichent que si la fiche en a vraiment reçu.

export interface FindContent {
  metaTitle: string;
  eyebrow: string;
  h1: string;
  sub: string;
  searchLabel: string;
  placeholder: string;
  button: string;
  helper: string;
  resultsCity: { one: string; many: string };
  resultsQuery: { one: string; many: string };
  notClaimed: string;
  requestsOne: string;
  requestsMany: string;
  claim: string;
  view: string;
  none: string;
  more: string;
  moreError: string;
  airbnbUnknown: { text: string; button: string };
  airbnbNoId: string;
  missing: { title: string; body: string; button: string };
  steps: { title: string; items: { title: string; text: string }[] };
  tiles: { value: string; label: string }[];
  help: { before: string; link: string; after: string; photoAlt: string };
  dialog: { title: string; intro: string; close: string };
}

export interface NewContent {
  h1: string;
  sub: string;
  steps: string[];
  stepOf: string; // « Étape 1 sur 5 »
  import: {
    badge: string;
    title: string;
    text: string;
    label: string;
    placeholder: string;
    invalid: string;
    rights: string;
    button: string;
    pending: string;
    pendingSub: string;
  };
  manual: { title: string; text: string; button: string; pending: string };
  multi: { title: string; text: string; link: string };
  band: { title: string; text: string }[];
  success: { title: string; text: string; duplicateTitle: string; duplicateText: string };
}

export interface RecrutementContent {
  find: FindContent;
  create: NewContent;
}

export const RECRUTEMENT: Record<"fr" | "en", RecrutementContent> = {
  fr: {
    find: {
      metaTitle: "Trouver mon chalet | Kabanalouer",
      eyebrow: "Pour les proprios",
      h1: "Votre chalet est peut-être déjà ici.",
      sub: "Réclamez-le en quelques minutes pour répondre aux demandes des voyageurs. Gratuit, sans commission.",
      searchLabel: "Rechercher votre chalet",
      placeholder: "Nom du chalet, ville ou lien Airbnb",
      button: "Rechercher",
      helper: "Cherchez par nom du chalet, ville ou lien Airbnb.",
      resultsCity: { one: "1 chalet à réclamer à {city}", many: "{n} chalets à réclamer à {city}" },
      resultsQuery: { one: "1 chalet à réclamer pour « {q} »", many: "{n} chalets à réclamer pour « {q} »" },
      notClaimed: "fiche non réclamée",
      requestsOne: "1 demande en attente",
      requestsMany: "{n} demandes en attente",
      claim: "C'est mon chalet",
      view: "Voir la fiche",
      none: "Aucun chalet trouvé pour « {q} ». Essayez le nom du chalet ou la ville voisine.",
      more: "Voir plus",
      moreError: "Impossible de charger d'autres chalets. Réessayez.",
      airbnbUnknown: { text: "Ce chalet n'est pas encore sur Kabanalouer.", button: "Importer cette annonce" },
      airbnbNoId: "Ce lien ne ressemble pas à une annonce Airbnb. Collez le lien complet de l'annonce (airbnb.ca/rooms/12345678).",
      missing: { title: "Votre chalet n'est pas là ?", body: "Pas de problème. Créez votre annonce en quelques minutes, ou importez-la depuis Airbnb.", button: "Créer mon annonce" },
      steps: {
        title: "Réclamer, en 3 étapes",
        items: [
          { title: "Trouvez votre fiche", text: "Par nom, ville ou lien Airbnb." },
          { title: "Confirmez que c'est la vôtre", text: "On envoie un lien à l'adresse courriel au dossier. Sinon, une copie de votre permis CITQ suffit." },
          { title: "Répondez aux voyageurs", text: "Modifiez la fiche et recevez les demandes directement." },
        ],
      },
      tiles: [
        { value: "0 $", label: "pour réclamer" },
        { value: "0 %", label: "de commission" },
        { value: "0", label: "carte de crédit demandée" },
      ],
      help: { before: "Besoin d'aide ?", link: "Écrivez à Simon", after: ", on vous répond rapidement.", photoAlt: "Simon Lemay" },
      dialog: { title: "Revendiquer mon annonce", intro: "Activez la fiche avec votre compte pour la modifier et répondre directement aux voyageurs.", close: "Fermer" },
    },
    create: {
      h1: "Ajoutons votre chalet.",
      sub: "Rapide et 100 % gratuit. Vous pourrez tout modifier ensuite.",
      steps: ["Départ", "Photos", "Détails", "Prix et calendrier", "En ligne"],
      stepOf: "Étape {n} sur {total}",
      import: {
        badge: "Recommandé",
        title: "Importer depuis Airbnb",
        text: "Collez le lien de votre annonce : on récupère les photos, la description, les équipements, la capacité et le lieu. Vous vérifiez, ajoutez vos prix et votre calendrier, et c'est en ligne.",
        label: "Lien de votre annonce Airbnb",
        placeholder: "airbnb.ca/rooms/12345678",
        invalid: "Collez le lien d'une annonce Airbnb (ex. airbnb.ca/rooms/12345678).",
        rights: "Je confirme détenir les droits sur les photos de cette annonce.",
        button: "Importer mon annonce",
        pending: "Import en cours…",
        pendingSub: "On récupère vos photos.",
      },
      manual: {
        title: "Créer à partir de zéro",
        text: "Pas sur Airbnb ? On vous guide étape par étape : photos, description, équipements, prix.",
        button: "Commencer",
        pending: "Création…",
      },
      multi: { title: "Vous gérez plusieurs chalets ?", text: "Envoyez-nous la liste de vos annonces, on vous aide à tout importer.", link: "Parler à Simon →" },
      band: [
        { title: "Visible partout", text: "Recherche, pages de région et de thème." },
        { title: "Trouvé par les IA", text: "Fiche lisible par ChatGPT et les autres." },
        { title: "Demandes directes", text: "Les voyageurs vous écrivent et vous paient." },
        { title: "0 % de commission", text: "Tout le montant de la location reste à vous." },
      ],
      success: { title: "Annonce importée", text: "Ouverture de votre annonce pour la compléter…", duplicateTitle: "Déjà importée", duplicateText: "Vous avez déjà importé cette annonce. Ouverture de votre annonce…" },
    },
  },
  en: {
    find: {
      metaTitle: "Find my cabin | Kabanalouer",
      eyebrow: "For owners",
      h1: "Your cabin may already be here.",
      sub: "Claim it in a few minutes to reply to travelers' requests. Free, with no commission.",
      searchLabel: "Search for your cabin",
      placeholder: "Cabin name, city or Airbnb link",
      button: "Search",
      helper: "Search by cabin name, city or Airbnb link.",
      resultsCity: { one: "1 cabin to claim in {city}", many: "{n} cabins to claim in {city}" },
      resultsQuery: { one: "1 cabin to claim for “{q}”", many: "{n} cabins to claim for “{q}”" },
      notClaimed: "unclaimed listing",
      requestsOne: "1 request waiting",
      requestsMany: "{n} requests waiting",
      claim: "This is my cabin",
      view: "View listing",
      none: "No cabin found for “{q}”. Try the cabin's name or the neighboring town.",
      more: "Show more",
      moreError: "Couldn't load more cabins. Try again.",
      airbnbUnknown: { text: "This cabin isn't on Kabanalouer yet.", button: "Import this listing" },
      airbnbNoId: "This link doesn't look like an Airbnb listing. Paste the full listing link (airbnb.ca/rooms/12345678).",
      missing: { title: "Your cabin isn't here?", body: "No problem. Create your listing in a few minutes, or import it from Airbnb.", button: "Create my listing" },
      steps: {
        title: "Claim it in 3 steps",
        items: [
          { title: "Find your listing", text: "By name, city or Airbnb link." },
          { title: "Confirm it's yours", text: "We send a link to the email address on file. Otherwise, a copy of your CITQ permit is enough." },
          { title: "Reply to travelers", text: "Edit the listing and receive requests directly." },
        ],
      },
      tiles: [
        { value: "$0", label: "to claim" },
        { value: "0%", label: "commission" },
        { value: "0", label: "credit card required" },
      ],
      help: { before: "Need help?", link: "Write to Simon", after: ", we reply quickly.", photoAlt: "Simon Lemay" },
      dialog: { title: "Claim my listing", intro: "Activate the listing with your account to edit it and reply directly to travelers.", close: "Close" },
    },
    create: {
      h1: "Let's add your cabin.",
      sub: "Fast and 100% free. You can edit everything afterwards.",
      steps: ["Start", "Photos", "Details", "Rates and calendar", "Online"],
      stepOf: "Step {n} of {total}",
      import: {
        badge: "Recommended",
        title: "Import from Airbnb",
        text: "Paste your listing's link: we bring over the photos, the description, the amenities, the capacity and the location. You review it, add your rates and calendar, and it's online.",
        label: "Your Airbnb listing link",
        placeholder: "airbnb.ca/rooms/12345678",
        invalid: "Paste the link of an Airbnb listing (e.g. airbnb.ca/rooms/12345678).",
        rights: "I confirm that I hold the rights to the photos of this listing.",
        button: "Import my listing",
        pending: "Importing…",
        pendingSub: "We're fetching your photos.",
      },
      manual: {
        title: "Start from scratch",
        text: "Not on Airbnb? We guide you step by step: photos, description, amenities, rates.",
        button: "Get started",
        pending: "Creating…",
      },
      multi: { title: "Managing several cabins?", text: "Send us the list of your listings, we'll help you import everything.", link: "Talk to Simon →" },
      band: [
        { title: "Visible everywhere", text: "Search, region and theme pages." },
        { title: "Found by AI", text: "A listing ChatGPT and others can read." },
        { title: "Direct requests", text: "Travelers write to you and pay you." },
        { title: "0% commission", text: "The full amount of the rental stays with you." },
      ],
      success: { title: "Listing imported", text: "Opening your listing so you can complete it…", duplicateTitle: "Already imported", duplicateText: "You've already imported this listing. Opening your listing…" },
    },
  },
};
