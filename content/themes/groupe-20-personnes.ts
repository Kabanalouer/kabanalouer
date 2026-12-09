import type { ThemeContent } from "./types";

// Textes rédigés le 2026-12-09, à relire par Simon. Apostrophes droites : fr() (lib/frTypography.ts) applique l'apostrophe ’ et
// les espaces insécables au rendu. Les liens se notent [texte](adresse). Seuil : capacité de 20 personnes ou plus (choix de Simon).
const content: ThemeContent = {
  slug: "groupe-20-personnes",
  label: "pour groupe de 20 personnes et plus",
  labelPlural: "chalets pour groupe de 20 personnes et plus",
  breadcrumbLabel: "Groupe 20+",
  h1Base: "Location de chalet pour groupe de 20 personnes et plus",
  active: true,
  meta: {
    titleBase: "Chalet pour groupe de 20 personnes et plus",
    description: "{N} chalets pour groupe de 20 personnes et plus à louer {lieu}{prix}. Réunion de famille, fête, week-end entre amis : écrivez directement au propriétaire, sans frais de service.",
  },
  nationalRegionParagraph: "{topRegionsParagraph}{autresRegions}",
  regionBlockTitle: "Les chalets pour grand groupe",
  guide: {
    title: "Bien choisir un chalet pour un groupe de 20 personnes et plus",
    intro: "",
    blocks: [
      {
        h3: "Comptez les lits, pas seulement les voyageurs",
        p: "La capacité annoncée inclut parfois des divans-lits, des lits superposés ou des mezzanines. Regardez le nombre de chambres et de salles de bain sur la fiche, ou demandez la répartition des lits au propriétaire avant de réserver.",
      },
      {
        h3: "Salles de bain et cuisine",
        p: "À 20 personnes, une seule salle de bain devient vite un problème. Cherchez un chalet avec plusieurs salles de bain et une cuisine équipée pour cuisiner en grand : vaisselle, grandes casseroles, réfrigérateurs.",
      },
      {
        h3: "Les règles de la maison",
        p: "Plusieurs propriétaires limitent le bruit, les fêtes et le nombre de visiteurs de jour. Lisez les règles sur la fiche et décrivez clairement votre groupe dans votre premier message : c'est le meilleur moyen d'éviter un refus ou un dépôt retenu.",
      },
      {
        h3: "De quoi occuper tout le monde",
        p: "Un spa, une piscine, une table de billard ou un accès à un lac donnent de quoi s'amuser quand il pleut. Les filtres « Avec piscine », « Avec spa » et « Avec table de billard » les regroupent.",
      },
      {
        h3: "Comparez le prix par personne",
        p: "Divisez le prix par nuit par le nombre de voyageurs : pour un grand groupe, le coût par personne reste souvent très raisonnable. Demandez au propriétaire s'il offre un tarif pour un séjour de deux ou trois nuits.",
      },
      {
        h3: "Réservez tôt",
        p: "Les grands chalets sont rares et partent vite pour les fins de semaine, le temps des Fêtes et les réunions de famille d'été. Réservez de 3 à 6 mois d'avance pour ces dates.",
      },
    ],
  },
  faq: {
    // Page nationale : questions générales
    national: [
      {
        q: "Combien coûte un chalet pour 20 personnes et plus au Québec ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit. La plupart se situent entre {prixP10} $ et {prixP90} $, selon la taille du chalet, la région et la saison. Divisé entre tous les voyageurs, le prix par personne reste souvent très raisonnable.",
        needs: ["prixMin"],
      },
      {
        q: "Quelle est la plus grande capacité d'un chalet sur Kabanalouer ?",
        a: "Le plus grand chalet de cette page accueille {capMax} voyageurs. {nGrands30}",
        needs: ["capMax"],
      },
      {
        q: "Où trouver un chalet pour grand groupe près de Québec ?",
        a: "La région de Québec compte {nQuebec} chalets pour 20 personnes et plus, surtout à {villesQuebec}.",
        needs: ["villesQuebec"],
      },
      {
        q: "Où trouver un chalet pour grand groupe près de Montréal ?",
        a: "Les Laurentides en comptent {nLaurentides} et Lanaudière {nLanaudiere}, à environ une heure de Montréal. {villesMontreal} sont parmi les endroits où l'on en trouve le plus.",
        needs: ["villesMontreal"],
      },
      {
        q: "Y a-t-il des chalets pour grand groupe avec piscine ou spa ?",
        a: "{nGroupePiscine}{nGroupeSpa}",
        needs: ["nGroupePiscine"],
      },
      {
        q: "Peut-on organiser une fête ou une réunion de famille dans ces chalets ?",
        a: "Ça dépend du chalet. Les règles sur le bruit, les fêtes et les visiteurs de jour sont propres à chaque propriétaire : décrivez votre groupe et votre événement dans votre premier message, avant de réserver.",
      },
      {
        q: "Y a-t-il des frais de service ?",
        a: "Non. Vous contactez directement le propriétaire, sans frais de service ni commission.",
      },
    ],
    // Pages région : questions calculées sur les chalets de la région
    region: [
      {
        q: "Combien coûte un chalet pour 20 personnes et plus {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Dans quelles villes {deRegion} trouver un chalet pour grand groupe ?",
        a: "{villesTop} regroupent le plus de chalets pour 20 personnes et plus de la région sur Kabanalouer.",
        needs: ["villesTop"],
      },
      {
        q: "Combien de voyageurs peuvent dormir dans ces chalets {lieu} ?",
        a: "{capacite}",
        needs: ["capacite"],
      },
      {
        q: "Y a-t-il des chalets pour grand groupe {lieu} qui acceptent les chiens ?",
        a: "Oui, {chaletsChiens} {lieu} {accepte} les chiens. {lienChiens}",
        aNone: "Pas pour l'instant {lieu}.{ailleursChiens}",
      },
    ],
    // Pages ville : questions calculées sur les chalets de la ville
    city: [
      {
        q: "Combien coûte un chalet pour 20 personnes et plus {lieu} ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit {lieu}.{fourchette} Le propriétaire confirme le prix final pour vos dates.",
        needs: ["prixMin"],
      },
      {
        q: "Combien de voyageurs peuvent dormir dans les chalets {lieu} ?",
        a: "{capacite}",
        needs: ["capacite"],
      },
      {
        q: "Où trouver d'autres chalets pour grand groupe près {deVille} ?",
        a: "{voisines}[l'ensemble {deRegion}]({lienRegion}) ({nRegion}).",
      },
    ],
  },
  titleOwner: "Votre chalet accueille 20 personnes et plus ? Ajoutez-le gratuitement",
};

export default content;
