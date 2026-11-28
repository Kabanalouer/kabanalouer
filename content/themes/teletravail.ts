import type { ThemeContent } from "./types";

// Textes fournis par Simon (2026-11-29). Apostrophes droites : fr() (lib/frTypography.ts) applique l'apostrophe ’ et les
// espaces insécables au rendu. Les liens se notent [texte](adresse).
const content: ThemeContent = {
  slug: "teletravail",
  label: "pour le télétravail",
  labelPlural: "chalets pour le télétravail",
  breadcrumbLabel: "Télétravail",
  h1Base: "Location de chalet pour le télétravail",
  active: true,
  meta: {
    titleBase: "Chalet pour le télétravail",
    titleBaseNational: "Chalet à louer pour le télétravail",
    description: "{N} chalets pour le télétravail {lieu}, avec un espace de travail{teleFibre}.{prixTele} Écrivez directement au propriétaire, sans frais de service.",
  },
  nationalRegionParagraph: "{teleChoix}",
  regionBlockTitle: "Les chalets pour le télétravail",
  regionIntroKey: "remoteIntro",
  guide: {
    title: "Télétravailler au chalet",
    intro: "",
    blocks: [
      {
        h3: "La vitesse d'Internet, avant tout",
        p: "Pour des appels vidéo, visez au moins 50 Mbps en téléchargement et 10 Mbps en téléversement. Le téléversement compte autant que le téléchargement : c'est lui qui transmet votre image. Si vous êtes plusieurs à faire des visios en même temps, prévoyez plus.",
      },
      {
        h3: "Fibre, câble, satellite ou cellulaire",
        p: "La fibre optique est la plus fiable. Le satellite en orbite basse (comme Starlink) donne de bonnes vitesses en région éloignée, mais il peut couper brièvement par mauvais temps. Une connexion cellulaire dépend de la couverture du secteur. Le type de connexion est indiqué sur la fiche quand le propriétaire l'a précisé.",
      },
      {
        h3: "Prévoyez un plan B",
        p: "Vérifiez la couverture cellulaire de votre fournisseur au chalet, pour pouvoir partager la connexion de votre téléphone en cas de panne. Gardez vos fichiers importants hors ligne.",
      },
      {
        h3: "Bureau fermé ou coin bureau",
        p: "Si vous faites beaucoup d'appels, ou si vous partez en famille, choisissez un chalet avec un bureau dans une pièce fermée. Un coin bureau dans l'aire ouverte suffit si vous êtes seul ou à deux.",
      },
      {
        h3: "Le confort pour une journée complète",
        p: "Demandez s'il y a une vraie chaise de bureau et un écran. Apportez une rallonge, un support d'ordinateur et un casque. Une table de cuisine devient vite inconfortable après quelques heures.",
      },
      {
        h3: "Séjours en semaine et au mois",
        p: "Du dimanche au jeudi, les chalets sont plus disponibles et souvent moins chers. Plusieurs propriétaires offrent un prix à la semaine ou au mois. La pastille « Prix à la semaine ou au mois » les regroupe.",
      },
    ],
  },
  faq: {
    // Page nationale : questions générales
    national: [
      {
        q: "Quelle vitesse d'Internet faut-il pour télétravailler au chalet ?",
        a: "Pour des appels vidéo, au moins 50 Mbps en téléchargement et 10 Mbps en téléversement.{teleVisioPhrase}",
      },
      {
        q: "Y a-t-il des chalets branchés à la fibre optique ?",
        a: "{teleFibrePhrase}La vitesse et le type de connexion sont indiqués sur chaque fiche quand le propriétaire les a précisés.",
      },
      {
        q: "Où louer un chalet pour le télétravail près de Montréal ?",
        a: "Les Laurentides ({nLaurentides}) et Lanaudière ({nLanaudiere}), à environ une heure de route.",
      },
      {
        q: "Combien coûte un chalet pour le télétravail ?",
        a: "Les prix de départ commencent à {prixMin} $ la nuit.{teleTarifPhrase}",
        needs: ["prixMin"],
      },
      {
        q: "L'espace de travail est-il dans une pièce fermée ?",
        a: "{telePiecePhrase}",
        needs: ["telePiecePhrase"],
      },
      {
        q: "Y a-t-il des frais de service ?",
        a: "Non. Vous contactez directement le propriétaire, sans frais de service ni commission.",
      },
    ],
    // Pages région : 3 questions, toutes calculées sur les chalets de la région
    region: [
      {
        q: "Combien coûte un chalet pour le télétravail {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Quel type d'Internet et quelle vitesse trouve-t-on {lieu} ?",
        a: "{teleInternetRegion}",
        needs: ["teleInternetRegion"],
      },
      {
        q: "Dans quelles villes {deRegion} trouver un chalet pour le télétravail ?",
        a: "{villesTop} regroupent le plus de chalets pour le télétravail de la région sur Kabanalouer.",
        needs: ["villesTop"],
      },
    ],
    // Pages ville : 3 questions, toutes calculées sur les chalets de la ville
    city: [
      {
        q: "Combien coûte un chalet pour le télétravail {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Quel type d'Internet et quelle vitesse trouve-t-on {lieu} ?",
        a: "{teleInternetRegion}",
        needs: ["teleInternetRegion"],
      },
      {
        q: "Où trouver d'autres chalets pour le télétravail près {deVille} ?",
        a: "{voisines}[l'ensemble {deRegion}]({lienRegion}) ({nRegion}).",
      },
    ],
  },
  titleOwner: "Votre chalet a un bon Internet ? Ajoutez-le gratuitement",
};

export default content;
