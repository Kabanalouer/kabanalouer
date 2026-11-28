// FAQ proprios (/faq-hotes · /en/owner-faq), refonte du 2026-11-29. Français et anglais dans le même fichier : mêmes catégories,
// mêmes questions, mêmes ancres. Lu par app/faq-hotes/page.tsx (JSON-LD FAQPage, balises) et components/faq/FaqProprios.tsx (affichage).
// Les réponses décrivent le vrai fonctionnement de l'application (vérifié dans le code le 2026-11-29) : limites de photos
// (components/dashboard/PhotoUpload.tsx), synchronisation iCal (vercel.json, toutes les heures), import Airbnb (lib/listingImport.ts),
// réclamation et retrait des fiches (CLAUDE.md), devis (components/messages/QuoteWidget.tsx), compte (ProfileForm).
// `id` = ancre stable de la question (#est-ce-vraiment-gratuit) : ne pas la changer, des liens peuvent y mener.
// Le français passe par fr() (lib/frTypography.ts) au rendu ; les espaces insécables avant « % » sont écrites ici ( ).

export interface FaqProprioItem {
  id: string;
  q: string;
  a: string;
  // Mini-bande de chiffres sous la réponse (ex. « 0 $ pour publier · … »)
  band?: string[];
}

export interface FaqProprioCategory {
  id: string;
  title: string;
  items: FaqProprioItem[];
}

export interface FaqProprioContent {
  meta: { title: string; description: string };
  header: { eyebrow: string; h1: string; sub: string };
  search: { label: string; placeholder: string; none: string; noneLink: string };
  toc: { label: string };
  help: { title: string; text: string; button: string; photoAlt: string };
  end: { title: string; sub: string };
  linkLabels: { copy: string; copied: string };
  categories: FaqProprioCategory[];
}

export const FAQ_PROPRIOS: Record<"fr" | "en", FaqProprioContent> = {
  fr: {
    meta: {
      title: "FAQ proprios · Publier son chalet gratuitement | Kabanalouer",
      description: "Toutes les réponses pour publier votre chalet sur Kabanalouer : gratuité, commission, import Airbnb, CITQ, photos, calendrier, paiement. 100 % gratuit, sans commission.",
    },
    header: {
      eyebrow: "FAQ proprios",
      h1: "Vos questions de proprio, nos réponses franches.",
      sub: "Tout ce qu'il faut savoir pour publier votre chalet sur Kabanalouer. En bref : c'est 100 % gratuit, sans commission.",
    },
    search: {
      label: "Chercher une question",
      placeholder: "Chercher une question : CITQ, photos, Airbnb…",
      none: "Aucune réponse trouvée.",
      noneLink: "Écrivez-nous",
    },
    toc: { label: "Catégories" },
    help: {
      title: "Pas trouvé votre réponse ?",
      text: "Écrivez à Simon, on vous répond en général en moins de 24 heures ouvrables.",
      button: "Nous écrire",
      photoAlt: "Simon Lemay",
    },
    end: { title: "Prêt à ajouter votre chalet ?", sub: "Rapide et 100 % gratuit." },
    linkLabels: { copy: "Copier le lien vers cette question", copied: "Lien copié" },
    categories: [
      {
        id: "gratuite-et-modele",
        title: "Gratuité et modèle",
        items: [
          {
            id: "est-ce-vraiment-gratuit",
            q: "C'est vraiment gratuit ?",
            a: "Oui. Publier, recevoir des demandes et louer est gratuit, sans carte de crédit. Il n'y a aucune commission sur vos réservations et aucuns frais de transaction : le voyageur vous paie directement.",
            band: ["0 $ pour publier", "0 % de commission", "0 $ de frais de transaction"],
          },
          {
            id: "comment-kabanalouer-gagne-de-l-argent",
            q: "Comment Kabanalouer fait-il de l'argent ?",
            a: "Éventuellement, les proprios qui le souhaitent pourront booster leur annonce pour gagner en visibilité. C'est une option payante, jamais obligatoire. Tout le reste reste gratuit : publier, recevoir des demandes et louer, sans commission.",
          },
          {
            id: "annonce-penalisee-sans-boost",
            q: "Si je ne booste pas mon annonce, est-elle pénalisée ?",
            a: "Non. Votre annonce reste en ligne, visible dans la recherche et dans les pages de région et de thème, comme aujourd'hui. Les annonces boostées pourront apparaître plus en évidence, et elles seront clairement identifiées comme telles.",
          },
          {
            id: "plusieurs-chalets",
            q: "Je gère plusieurs chalets. Est-ce gratuit aussi ?",
            a: "Oui, peu importe le nombre de chalets. Un seul compte suffit pour gérer toutes vos annonces, vos demandes et vos messages. Écrivez-nous si vous voulez de l'aide pour ajouter tout votre parc.",
          },
        ],
      },
      {
        id: "demarrage",
        title: "Démarrage",
        items: [
          {
            id: "comment-creer-mon-annonce",
            q: "Comment créer mon annonce ?",
            a: "Créez un compte proprio gratuit, puis remplissez la fiche de votre chalet : informations générales, photos, description, équipements, calendrier et tarifs. Le formulaire vous indique ce qu'il reste à compléter avant de publier (au minimum 5 photos). Votre annonce reste en brouillon jusqu'à ce que vous la publiiez.",
          },
          {
            id: "combien-de-temps-pour-creer-une-annonce",
            q: "Combien de temps faut-il pour créer une annonce ?",
            a: "Comptez de 15 à 30 minutes pour une annonce complète. Notre outil d'IA peut vous suggérer un titre et rédiger une description à partir de vos informations : vous pouvez ensuite les modifier.",
          },
          {
            id: "importer-mon-annonce-airbnb",
            q: "Puis-je importer mon annonce Airbnb ?",
            a: "Oui. Collez le lien de votre annonce Airbnb à la création : on reprend le titre, la description (reformulée), les photos, la capacité, les chambres, les salles de bain, les équipements reconnus et l'emplacement. Les tarifs, le calendrier, les avis et le numéro CITQ ne sont pas importés. L'annonce arrive en brouillon : vous la révisez avant de publier. Seul Airbnb est pris en charge pour l'instant.",
          },
          {
            id: "dois-je-quitter-airbnb",
            q: "Dois-je quitter Airbnb ou mes autres plateformes ?",
            a: "Non. Kabanalouer s'ajoute à vos autres canaux. Vous gardez vos calendriers, vos prix et vos règles. Synchronisez votre calendrier (iCal) pour éviter les doubles réservations.",
          },
          {
            id: "ai-je-besoin-d-un-numero-citq",
            q: "Ai-je besoin d'un numéro CITQ ?",
            a: "Oui, pour la location de courte durée : au Québec, les résidences de tourisme doivent être enregistrées auprès de la CITQ, et le numéro d'enregistrement à 6 chiffres doit figurer dans l'annonce. Entrez-le dans « Infos générales » : il s'affiche dans les informations pratiques de la fiche. Il ne bloque pas la publication, mais une fiche sans numéro reste marquée incomplète.",
          },
          {
            id: "annonce-visible-en-anglais",
            q: "Mon annonce sera-t-elle visible en anglais ?",
            a: "Oui. Le site existe en français et en anglais. Dans votre fiche, un bouton de traduction automatique propose une version anglaise du titre et de la description, que vous pouvez relire et corriger.",
          },
          {
            id: "fixer-mes-regles",
            q: "Puis-je fixer mes règles (chiens, fumeurs, heures d'arrivée) ?",
            a: "Oui. La section « Infos générales » couvre les heures d'arrivée et de départ, les chiens (nombre, taille, frais), le tabac, l'âge minimum, le séjour minimum et maximum et les frais de ménage. Ces règles s'affichent sur votre fiche.",
          },
          {
            id: "mieux-ressortir-dans-la-recherche",
            q: "Comment mieux ressortir dans la recherche ?",
            a: "Complétez votre fiche : les annonces les plus complètes apparaissent en premier. Votre tableau de bord affiche un score de 0 à 100 avec des conseils (photos, description, équipements, numéro CITQ, calendrier synchronisé, avis).",
          },
        ],
      },
      {
        id: "fiche-deja-en-ligne",
        title: "Ma fiche est déjà en ligne",
        items: [
          {
            id: "pourquoi-mon-chalet-est-deja-sur-kabanalouer",
            q: "Pourquoi mon chalet est-il déjà sur Kabanalouer ?",
            a: "Pour que les voyageurs trouvent des chalets partout au Québec dès le départ, nous avons créé des fiches à partir d'informations publiques (nom, description, photos et numéro CITQ) de chalets dont le propriétaire n'avait pas encore de compte. Elles sont identifiées comme « fiche non activée ». Vous pouvez la réclamer gratuitement, ou la faire retirer.",
          },
          {
            id: "comment-reclamer-ma-fiche",
            q: "Comment réclamer ma fiche ?",
            a: "Cherchez-la avec « Trouver ma fiche » (par le nom du chalet ou la ville), puis cliquez sur « C'est mon chalet ». On envoie un lien de validation à l'adresse courriel au dossier, affichée en partie masquée. Si vous n'y avez plus accès, créez un compte et envoyez-nous une copie de votre permis CITQ : nous vérifions votre demande. Une fois la fiche à vous, vous pouvez la modifier et répondre aux voyageurs.",
          },
          {
            id: "retirer-ma-fiche",
            q: "Je ne veux pas que mon chalet soit sur Kabanalouer. Comment le retirer ?",
            a: "Utilisez le lien « Retirer ma fiche » de nos courriels, ou écrivez-nous. La fiche est retirée du site, ses photos et ses textes sont supprimés de nos serveurs, et nous ne vous écrivons plus.",
          },
        ],
      },
      {
        id: "photos",
        title: "Photos",
        items: [
          {
            id: "combien-de-photos",
            q: "Combien de photos puis-je ajouter ?",
            a: "Jusqu'à 80 photos par annonce, avec un minimum de 5 pour publier. Vous pouvez les réordonner par glisser-déposer et ajouter une légende de 100 caractères au plus à chacune.",
          },
          {
            id: "exigences-photos",
            q: "Quelles sont les exigences pour les photos ?",
            a: "Des images JPG, PNG ou WebP d'au moins 1 200 px sur le grand côté et 800 px sur le petit côté. Kabanalouer les convertit automatiquement en WebP et les réduit à 3 840 px au maximum ; chaque photo doit peser 8 Mo ou moins après la conversion.",
          },
          {
            id: "quelles-photos-fonctionnent-le-mieux",
            q: "Quelles photos fonctionnent le mieux ?",
            a: "La première photo est la vignette de votre annonce : choisissez la plus attrayante, en format paysage et prise de jour. Privilégiez la lumière naturelle, puis montrez chaque pièce et les équipements que les voyageurs recherchent : spa, bord de l'eau, foyer, vue.",
          },
        ],
      },
      {
        id: "calendrier",
        title: "Calendrier et disponibilités",
        items: [
          {
            id: "gerer-mes-disponibilites",
            q: "Comment gérer mes disponibilités ?",
            a: "Dans votre tableau de bord, ouvrez la section « Calendrier » de votre annonce. Vous pouvez bloquer des dates manuellement ou importer votre calendrier d'une autre plateforme avec un lien iCal (Airbnb, Booking.com, Lodgify, Guesty…).",
          },
          {
            id: "synchronisation-ical-automatique",
            q: "La synchronisation iCal est-elle automatique ?",
            a: "Oui, elle se fait toutes les heures. Vous pouvez aussi cliquer sur « Synchroniser maintenant » dans la section Calendrier. Elle fonctionne dans un seul sens : Kabanalouer lit le calendrier de l'autre plateforme, mais ne modifie pas ses dates. Si vous louez par Kabanalouer, pensez à bloquer ces dates ailleurs.",
          },
        ],
      },
      {
        id: "demandes-et-voyageurs",
        title: "Demandes et voyageurs",
        items: [
          {
            id: "comment-les-voyageurs-me-contactent",
            q: "Comment les voyageurs me contactent-ils ?",
            a: "Par la messagerie intégrée ou par une demande de prix depuis votre fiche. Vous recevez une notification par courriel à chaque nouveau message, et par texto si vous l'activez dans votre profil.",
          },
          {
            id: "coordonnees-des-voyageurs",
            q: "Les coordonnées des voyageurs sont-elles visibles ?",
            a: "Non. Les voyageurs vous écrivent par la messagerie intégrée de Kabanalouer et vous leur répondez au même endroit, ou directement par courriel en répondant à la notification reçue.",
          },
          {
            id: "devis-automatiques",
            q: "Comment fonctionnent les devis automatiques ?",
            a: "Quand un voyageur demande un prix, vous ouvrez le devis dans la conversation : son nom, ses dates et son nombre de voyageurs sont déjà remplis. Vous ajoutez votre prix, ajustez le texte au besoin, puis vous envoyez. Vous pouvez enregistrer votre texte comme modèle pour vos prochains devis.",
          },
          {
            id: "repondre-rapidement",
            q: "Dois-je répondre rapidement ?",
            a: "Oui, c'est ce qui fait la différence : répondez idéalement dans la journée. Les demandes sont dans la messagerie de votre tableau de bord. Si un voyageur n'a toujours pas de réponse après 2 ou 3 jours, nous lui suggérons des chalets semblables.",
          },
          {
            id: "voyageur-dans-une-autre-langue",
            q: "Un voyageur m'écrit dans une autre langue. Que faire ?",
            a: "Répondez normalement. Les messages entre un voyageur francophone et un proprio anglophone (ou l'inverse) sont traduits automatiquement et signalés comme tels. Vous pouvez désactiver la traduction dans votre profil.",
          },
          {
            id: "avis-des-voyageurs",
            q: "Les voyageurs peuvent-ils laisser un avis ?",
            a: "Oui. Les avis s'affichent sur la fiche de votre chalet. Vous recevez un courriel pour chaque nouvel avis et vous pouvez y répondre publiquement.",
          },
        ],
      },
      {
        id: "paiement-et-reservation",
        title: "Paiement et réservation",
        items: [
          {
            id: "comment-suis-je-paye",
            q: "Comment suis-je payé ?",
            a: "Directement par le voyageur, selon vos modalités : virement, dépôt, votre propre système de réservation. Kabanalouer ne touche pas à l'argent.",
          },
          {
            id: "depot-et-contrat",
            q: "Puis-je demander un dépôt ou faire signer un contrat ?",
            a: "Oui, c'est entre vous et le voyageur. Conseil : confirmez par écrit les dates, le prix total, le dépôt et la politique d'annulation avant que le voyageur paie.",
          },
          {
            id: "afficher-mes-prix",
            q: "Dois-je afficher mes prix ?",
            a: "Non. Vous pouvez afficher votre prix de base ou choisir « Prix sur demande » : le voyageur vous envoie alors une demande de prix et vous lui répondez par un devis.",
          },
          {
            id: "offrir-des-promotions",
            q: "Puis-je offrir des promotions ?",
            a: "Oui. Trois types sont disponibles : un rabais, une promotion selon la durée du séjour et une promotion de dernière minute. Elles s'affichent par un badge sur votre annonce.",
          },
        ],
      },
      {
        id: "mon-compte",
        title: "Mon compte",
        items: [
          {
            id: "modifier-ou-mettre-en-pause-mon-annonce",
            q: "Comment modifier ou mettre en pause mon annonce ?",
            a: "Modifiez-la à tout moment depuis « Mes chalets ». Pour mettre un chalet en pause, bloquez ses dates dans le calendrier. Pour le retirer, vous pouvez supprimer l'annonce (photos comprises) : c'est définitif. « Désactiver mon compte » dépublie tous vos chalets d'un coup.",
          },
          {
            id: "supprimer-mon-compte",
            q: "Comment supprimer mon compte ?",
            a: "Dans votre profil, la zone de danger propose « Désactiver mon compte » : tous vos chalets sont dépubliés immédiatement. Pour supprimer votre compte et vos données, ou pour réactiver un compte désactivé, écrivez-nous : on s'en occupe.",
          },
        ],
      },
    ],
  },
  en: {
    meta: {
      title: "Owner FAQ · List your cabin for free | Kabanalouer",
      description: "All the answers to list your cabin on Kabanalouer: free, commission, Airbnb import, CITQ, photos, calendar, payment. 100% free, no commission.",
    },
    header: {
      eyebrow: "Owner FAQ",
      h1: "Your owner questions, our straight answers.",
      sub: "Everything you need to know to list your cabin on Kabanalouer. In short: it's 100% free, with no commission.",
    },
    search: {
      label: "Search for a question",
      placeholder: "Search for a question: CITQ, photos, Airbnb…",
      none: "No answer found.",
      noneLink: "Write to us",
    },
    toc: { label: "Categories" },
    help: {
      title: "Didn't find your answer?",
      text: "Write to Simon, we usually reply within 24 business hours.",
      button: "Write to us",
      photoAlt: "Simon Lemay",
    },
    end: { title: "Ready to add your cabin?", sub: "Fast and 100% free." },
    linkLabels: { copy: "Copy the link to this question", copied: "Link copied" },
    categories: [
      {
        id: "gratuite-et-modele",
        title: "Free and our model",
        items: [
          {
            id: "est-ce-vraiment-gratuit",
            q: "Is it really free?",
            a: "Yes. Listing, receiving requests and renting out is free, with no credit card. There is no commission on your bookings and no transaction fees: the traveler pays you directly.",
            band: ["$0 to list", "0% commission", "$0 in transaction fees"],
          },
          {
            id: "comment-kabanalouer-gagne-de-l-argent",
            q: "How does Kabanalouer make money?",
            a: "Eventually, owners who want to will be able to boost their listing to get more visibility. It's a paid option, never mandatory. Everything else stays free: listing, receiving requests and renting out, with no commission.",
          },
          {
            id: "annonce-penalisee-sans-boost",
            q: "If I don't boost my listing, is it penalized?",
            a: "No. Your listing stays online, visible in search and on the region and theme pages, as it is today. Boosted listings may appear more prominently, and they will be clearly labeled as such.",
          },
          {
            id: "plusieurs-chalets",
            q: "I manage several cabins. Is it free too?",
            a: "Yes, no matter how many cabins. One account is enough to manage all your listings, requests and messages. Write to us if you'd like help adding your whole portfolio.",
          },
        ],
      },
      {
        id: "demarrage",
        title: "Getting started",
        items: [
          {
            id: "comment-creer-mon-annonce",
            q: "How do I create my listing?",
            a: "Create a free owner account, then fill in your cabin's listing: general information, photos, description, amenities, calendar and rates. The form shows what's left to complete before publishing (at least 5 photos). Your listing stays a draft until you publish it.",
          },
          {
            id: "combien-de-temps-pour-creer-une-annonce",
            q: "How long does it take to create a listing?",
            a: "Allow 15 to 30 minutes for a complete listing. Our AI tool can suggest a title and write a description from your information: you can then edit them.",
          },
          {
            id: "importer-mon-annonce-airbnb",
            q: "Can I import my Airbnb listing?",
            a: "Yes. Paste your Airbnb listing link when you create a listing: we bring over the title, the description (reworded), the photos, the capacity, the bedrooms, the bathrooms, the recognized amenities and the location. Rates, calendar, reviews and the CITQ number are not imported. The listing arrives as a draft: you review it before publishing. Only Airbnb is supported for now.",
          },
          {
            id: "dois-je-quitter-airbnb",
            q: "Do I have to leave Airbnb or my other platforms?",
            a: "No. Kabanalouer adds to your other channels. You keep your calendars, your prices and your rules. Sync your calendar (iCal) to avoid double bookings.",
          },
          {
            id: "ai-je-besoin-d-un-numero-citq",
            q: "Do I need a CITQ number?",
            a: "Yes, for short-term rentals: in Quebec, tourist accommodations must be registered with the CITQ, and the 6-digit registration number must appear in the listing. Enter it in “General info”: it shows in the practical information of the listing. It doesn't block publishing, but a listing without a number stays marked as incomplete.",
          },
          {
            id: "annonce-visible-en-anglais",
            q: "Will my listing be visible in English?",
            a: "Yes. The site exists in French and in English. In your listing, an automatic translation button offers an English version of the title and the description, which you can review and correct.",
          },
          {
            id: "fixer-mes-regles",
            q: "Can I set my own rules (dogs, smoking, check-in times)?",
            a: "Yes. The “General info” section covers check-in and check-out times, dogs (number, size, fees), smoking, minimum age, minimum and maximum stay and cleaning fees. These rules show on your listing.",
          },
          {
            id: "mieux-ressortir-dans-la-recherche",
            q: "How can I stand out in search?",
            a: "Complete your listing: the most complete listings appear first. Your dashboard shows a score from 0 to 100 with tips (photos, description, amenities, CITQ number, synced calendar, reviews).",
          },
        ],
      },
      {
        id: "fiche-deja-en-ligne",
        title: "My listing is already online",
        items: [
          {
            id: "pourquoi-mon-chalet-est-deja-sur-kabanalouer",
            q: "Why is my cabin already on Kabanalouer?",
            a: "So that travelers can find cabins across Quebec from day one, we created listings from public information (name, description, photos and CITQ number) for cabins whose owner didn't have an account yet. They are labeled “unclaimed listing”. You can claim it for free, or have it removed.",
          },
          {
            id: "comment-reclamer-ma-fiche",
            q: "How do I claim my listing?",
            a: "Search for it with “Find my listing” (by cabin name or city), then click “This is my cabin”. We send a confirmation link to the email address on file, shown partly masked. If you no longer have access to it, create an account and send us a copy of your CITQ permit: we review your request. Once the listing is yours, you can edit it and reply to travelers.",
          },
          {
            id: "retirer-ma-fiche",
            q: "I don't want my cabin on Kabanalouer. How do I remove it?",
            a: "Use the “Remove my listing” link in our emails, or write to us. The listing is taken off the site, its photos and texts are deleted from our servers, and we stop writing to you.",
          },
        ],
      },
      {
        id: "photos",
        title: "Photos",
        items: [
          {
            id: "combien-de-photos",
            q: "How many photos can I add?",
            a: "Up to 80 photos per listing, with a minimum of 5 to publish. You can reorder them by drag and drop and add a caption of up to 100 characters to each.",
          },
          {
            id: "exigences-photos",
            q: "What are the photo requirements?",
            a: "JPG, PNG or WebP images at least 1,200 px on the long side and 800 px on the short side. Kabanalouer automatically converts them to WebP and reduces them to 3,840 px at most; each photo must be 8 MB or less after conversion.",
          },
          {
            id: "quelles-photos-fonctionnent-le-mieux",
            q: "Which photos work best?",
            a: "The first photo is your listing's thumbnail: choose the most appealing one, in landscape format and taken in daylight. Favor natural light, then show every room and the amenities travelers look for: hot tub, waterfront, fireplace, view.",
          },
        ],
      },
      {
        id: "calendrier",
        title: "Calendar and availability",
        items: [
          {
            id: "gerer-mes-disponibilites",
            q: "How do I manage my availability?",
            a: "In your dashboard, open the “Calendar” section of your listing. You can block dates manually or import your calendar from another platform with an iCal link (Airbnb, Booking.com, Lodgify, Guesty…).",
          },
          {
            id: "synchronisation-ical-automatique",
            q: "Is iCal sync automatic?",
            a: "Yes, it runs every hour. You can also click “Sync now” in the Calendar section. It works in one direction only: Kabanalouer reads the other platform's calendar but doesn't change its dates. If you rent through Kabanalouer, remember to block those dates elsewhere.",
          },
        ],
      },
      {
        id: "demandes-et-voyageurs",
        title: "Requests and travelers",
        items: [
          {
            id: "comment-les-voyageurs-me-contactent",
            q: "How do travelers contact me?",
            a: "Through the built-in messaging or a price request from your listing. You get an email notification for every new message, and a text message if you turn it on in your profile.",
          },
          {
            id: "coordonnees-des-voyageurs",
            q: "Are travelers' contact details visible?",
            a: "No. Travelers write to you through Kabanalouer's built-in messaging and you reply in the same place, or directly by email by replying to the notification you receive.",
          },
          {
            id: "devis-automatiques",
            q: "How do automatic quotes work?",
            a: "When a traveler asks for a price, you open the quote in the conversation: their name, dates and number of guests are already filled in. You add your price, adjust the text if needed, then send. You can save your text as a template for your next quotes.",
          },
          {
            id: "repondre-rapidement",
            q: "Do I need to reply quickly?",
            a: "Yes, it makes the difference: ideally reply within the day. Requests are in the messaging section of your dashboard. If a traveler still has no reply after 2 or 3 days, we suggest similar cabins to them.",
          },
          {
            id: "voyageur-dans-une-autre-langue",
            q: "A traveler writes to me in another language. What should I do?",
            a: "Reply as usual. Messages between a French-speaking traveler and an English-speaking owner (or the other way around) are translated automatically and labeled as such. You can turn translation off in your profile.",
          },
          {
            id: "avis-des-voyageurs",
            q: "Can travelers leave a review?",
            a: "Yes. Reviews appear on your cabin's listing. You get an email for every new review and you can reply to it publicly.",
          },
        ],
      },
      {
        id: "paiement-et-reservation",
        title: "Payment and booking",
        items: [
          {
            id: "comment-suis-je-paye",
            q: "How do I get paid?",
            a: "Directly by the traveler, on your terms: bank transfer, deposit, your own booking system. Kabanalouer never handles the money.",
          },
          {
            id: "depot-et-contrat",
            q: "Can I ask for a deposit or have a contract signed?",
            a: "Yes, that's between you and the traveler. Tip: confirm the dates, the total price, the deposit and the cancellation policy in writing before the traveler pays.",
          },
          {
            id: "afficher-mes-prix",
            q: "Do I have to show my prices?",
            a: "No. You can show your base price or choose “Price on request”: the traveler then sends you a price request and you reply with a quote.",
          },
          {
            id: "offrir-des-promotions",
            q: "Can I offer promotions?",
            a: "Yes. Three types are available: a discount, a promotion based on the length of stay and a last-minute promotion. They show as a badge on your listing.",
          },
        ],
      },
      {
        id: "mon-compte",
        title: "My account",
        items: [
          {
            id: "modifier-ou-mettre-en-pause-mon-annonce",
            q: "How do I edit or pause my listing?",
            a: "Edit it any time from “My cabins”. To pause a cabin, block its dates in the calendar. To take it down, you can delete the listing (photos included): this is permanent. “Deactivate my account” unpublishes all your cabins at once.",
          },
          {
            id: "supprimer-mon-compte",
            q: "How do I delete my account?",
            a: "In your profile, the danger zone offers “Deactivate my account”: all your cabins are unpublished immediately. To delete your account and your data, or to reactivate a deactivated account, write to us: we'll take care of it.",
          },
        ],
      },
    ],
  },
};
