import type { ThemeContent } from "./types";

// Textes rédigés le 2026-12-09, à relire par Simon. Apostrophes droites : fr() (lib/frTypography.ts) applique l'apostrophe ’ et
// les espaces insécables au rendu. Les liens se notent [texte](adresse). Piscine intérieure OU extérieure (choix de Simon).
const content: ThemeContent = {
  slug: "avec-piscine",
  label: "avec piscine",
  labelPlural: "chalets avec piscine",
  breadcrumbLabel: "Avec piscine",
  h1Base: "Location de chalet avec piscine",
  active: true,
  meta: {
    titleBase: "Chalet à louer avec piscine",
    description: "{N} chalets avec piscine intérieure ou extérieure à louer {lieu}{prix}. Écrivez directement au propriétaire, sans frais de service.",
  },
  nationalRegionParagraph: "{topRegionsParagraph}{autresRegions}",
  regionBlockTitle: "Les chalets avec piscine",
  guide: {
    title: "Bien choisir son chalet avec piscine",
    intro: "",
    blocks: [
      {
        h3: "Intérieure ou extérieure ?",
        p: "Une piscine intérieure se savoure en toute saison, même sous la neige. Une piscine extérieure se prête surtout à l'été. La fiche indique le type de piscine, et plusieurs chalets en ont une de chaque sorte.",
      },
      {
        h3: "Ouverte à quelles dates ?",
        p: "Une piscine extérieure n'est souvent accessible qu'une partie de l'année. Si vous partez au printemps ou à l'automne, confirmez avec le propriétaire qu'elle sera ouverte à vos dates, et si elle est chauffée.",
      },
      {
        h3: "Privée ou partagée ?",
        p: "Une piscine privée est réservée à votre groupe pendant le séjour. Une piscine partagée est utilisée avec d'autres chalets du même domaine, parfois selon un horaire. La fiche l'indique quand le propriétaire l'a précisé.",
      },
      {
        h3: "Pensez à la sécurité des enfants",
        p: "Avec de jeunes enfants, demandez si la piscine est clôturée ou verrouillée, quelle est sa profondeur et si une surveillance est exigée. Ce sont des questions normales à poser avant de réserver.",
      },
      {
        h3: "Pour un groupe ou une famille",
        p: "Une piscine fait le bonheur des familles et des grands groupes. Comparez la capacité du chalet à votre nombre de voyageurs : le filtre « Grands groupes (10+) » regroupe les chalets pour 10 personnes ou plus.",
      },
      {
        h3: "Quand réserver",
        p: "Les fins de semaine d'été et les vacances de la construction partent en premier. Réservez de 3 à 6 mois d'avance pour ces dates. Une piscine intérieure rend aussi les séjours d'hiver et de relâche très populaires.",
      },
    ],
  },
  faq: {
    // Page nationale : questions générales
    national: [
      {
        q: "Combien coûte un chalet avec piscine au Québec ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit. La plupart se situent entre {prixP10} $ et {prixP90} $, selon la taille du chalet, la région et la saison. Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Piscine intérieure ou extérieure : combien de chalets de chaque sorte ?",
        a: "{poolSplit}",
        needs: ["poolSplit"],
      },
      {
        q: "Où trouver un chalet avec piscine près de Montréal ?",
        a: "Les Laurentides ({nLaurentides} chalets) et Lanaudière ({nLanaudiere}) sont à environ une heure de Montréal. {villesMontreal} sont parmi les endroits où l'on en trouve le plus.",
        needs: ["villesMontreal"],
      },
      {
        q: "Où trouver un chalet avec piscine près de Québec ?",
        a: "La région de Québec compte {nQuebec} chalets avec piscine, surtout à {villesQuebec}.",
        needs: ["villesQuebec"],
      },
      {
        q: "La piscine est-elle privée ?",
        a: "Dans {nPoolPrive} chalets sur {N}, au moins une piscine est déclarée privée. Quand elle est partagée, la fiche l'indique.",
        needs: ["nPoolPrive"],
      },
      {
        q: "La piscine est-elle ouverte l'hiver ?",
        a: "Les {nPoolInt} chalets avec piscine intérieure peuvent en offrir une en toute saison. Une piscine extérieure est souvent accessible seulement l'été : confirmez avec le propriétaire avant de réserver.",
        needs: ["nPoolInt"],
      },
      {
        q: "Y a-t-il des frais de service ?",
        a: "Non. Vous contactez directement le propriétaire, sans frais de service ni commission.",
      },
    ],
    // Pages région : questions calculées sur les chalets de la région
    region: [
      {
        q: "Combien coûte un chalet avec piscine {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Dans quelles villes {deRegion} trouver un chalet avec piscine ?",
        a: "{villesTop} regroupent le plus de chalets avec piscine de la région sur Kabanalouer.",
        needs: ["villesTop"],
      },
      {
        q: "Piscine intérieure ou extérieure {lieu} ?",
        a: "{poolSplit}",
        needs: ["poolSplit"],
      },
      {
        q: "Y a-t-il des chalets avec piscine {lieu} qui acceptent les chiens ?",
        a: "Oui, {chaletsChiens} {lieu} {accepte} les chiens. {lienChiens}",
        aNone: "Pas pour l'instant {lieu}.{ailleursChiens}",
      },
    ],
    // Pages ville : questions calculées sur les chalets de la ville
    city: [
      {
        q: "Combien coûte un chalet avec piscine {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "La piscine des chalets {lieu} est-elle intérieure ou extérieure ?",
        a: "{poolSplit}",
        needs: ["poolSplit"],
      },
      {
        q: "Où trouver d'autres chalets avec piscine près {deVille} ?",
        a: "{voisines}[l'ensemble {deRegion}]({lienRegion}) ({nRegion}).",
      },
    ],
  },
  titleOwner: "Votre chalet a une piscine ? Ajoutez-le gratuitement",
};

export default content;
