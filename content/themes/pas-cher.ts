import type { ThemeGuide, ThemeFaqItem } from "./types";

// Contenu de la page /chalets/pas-cher (textes fournis par Simon, 2026-11-29). Apostrophes droites : fr()
// (lib/frTypography.ts) applique l'apostrophe ’ et les espaces insécables au rendu ; l'anglais est la traduction
// du français (lib/translateTheme.ts). Variables entre accolades : voir app/chalets/[...segments]/_components/PasCherLanding.tsx.
// Cette page a sa propre logique de sélection (prix et promos, lib/dealsStats.ts) : elle n'utilise pas ThemeLandingPage.

export const dealsContent = {
  slug: "pas-cher",
  h1Base: "Location de chalet pas cher",
  breadcrumbLabel: "Pas chers",
  titleOwner: "Offrez une promo à vos dates libres : ajoutez votre chalet gratuitement",
  guide: {
    title: "Comment payer moins cher son chalet",
    intro: "",
    blocks: [
      {
        h3: "Partez en semaine",
        p: "Du dimanche au jeudi, les chalets sont plus disponibles et souvent moins chers qu'en fin de semaine. Plusieurs propriétaires réservent leurs promos à ces nuits-là.",
      },
      {
        h3: "Visez les saisons creuses",
        p: "Novembre, avril et le début de mai, ainsi que la fin août après la rentrée, sont les périodes les plus calmes. C'est là qu'on trouve le plus de promos. Le temps des Fêtes, la semaine de relâche et juillet sont les plus chers.",
      },
      {
        h3: "Divisez par le nombre de personnes",
        p: "Un grand chalet à 400 $/nuit pour 12 personnes revient à environ 33 $ par personne, moins qu'un petit chalet à 150 $ pour 2. Le prix par personne est indiqué sous chaque prix.",
      },
      {
        h3: "Profitez des nuits gratuites",
        p: "Avec une offre de nuit gratuite, rester une nuit de plus coûte peu ou rien. Lisez les conditions : durée minimale du séjour et dates admissibles.",
      },
      {
        h3: "Réservez à la dernière minute… ou très tôt",
        p: "Les promos de dernière minute baissent le prix des dates encore libres quelques jours avant l'arrivée. À l'inverse, certains propriétaires offrent un rabais aux réservations faites longtemps d'avance.",
      },
      {
        h3: "Évitez les frais de service",
        p: "Sur les grandes plateformes, des frais de service s'ajoutent souvent au prix du chalet. Sur Kabanalouer, vous écrivez directement au propriétaire : il n'y a aucuns frais de service. Demandez aussi les frais de ménage et les taxes, pour comparer le prix total.",
      },
    ],
  } satisfies ThemeGuide,
  faq: {
    national: [
      {
        q: "Combien coûte un chalet pas cher au Québec ?",
        a: "Sur Kabanalouer, les prix de départ commencent à {prixMin} $ la nuit. Les {nAbordables} chalets à petit prix coûtent en moyenne {prixMedianAbordables} $ la nuit. Pour un groupe, comptez à partir de {prixParPersMin} $ par personne par nuit.",
        needs: ["prixMin", "prixMedianAbordables", "prixParPersMin"],
      },
      {
        q: "Où trouver un chalet pas cher au Québec ?",
        a: "{regionsBas} ont les prix de départ les plus bas sur Kabanalouer, avec un prix médian de {prixRegionsBas} la nuit.",
        needs: ["regionsBas"],
      },
      {
        q: "Quand est-ce le moins cher de louer un chalet ?",
        a: "En semaine (du dimanche au jeudi) et pendant les saisons creuses : novembre, avril et début mai, et la fin août. Le temps des Fêtes, la semaine de relâche et juillet sont les périodes les plus chères.",
      },
      {
        q: "Quelles promos sont offertes en ce moment ?",
        a: "{promosPhrase}, chez {nExploitantsPromo} {proprios}. Chaque offre indique ses conditions et sa date de fin.",
        needs: ["promosPhrase"],
      },
      {
        q: "C'est quoi une promo de dernière minute ?",
        a: "C'est un rabais sur les séjours qui commencent bientôt : le propriétaire baisse son prix pour les réservations faites quelques jours (7 à 21) avant l'arrivée, afin de remplir les dates encore libres.",
      },
      {
        q: "Est-ce moins cher de louer un grand chalet en groupe ?",
        a: "Souvent, oui. Divisé par le nombre de personnes, un grand chalet revient régulièrement moins cher qu'un petit. Sur Kabanalouer, le prix par personne descend à {prixParPersMin} $ la nuit.",
        needs: ["prixParPersMin"],
      },
      {
        q: "Y a-t-il des frais de service ?",
        a: "Non. Vous contactez directement le propriétaire, sans frais de service ni commission. Demandez-lui le prix total, avec le ménage et les taxes.",
      },
    ] satisfies ThemeFaqItem[],
    region: [
      {
        q: "Combien coûte un chalet pas cher {lieu} ?",
        a: "{lieuMaj}, {nAbordables} {chaletsAbordables} {seLouent} à petit prix, dès {prixMin} $ la nuit (prix médian : {prixMedianAbordables} $).",
        needs: ["prixMin", "prixMedianAbordables"],
      },
      {
        q: "Quelles villes ont les chalets les moins chers {lieu} ?",
        a: "{villesBas}",
        needs: ["villesBas"],
      },
      {
        q: "Y a-t-il des promos {lieu} en ce moment ?",
        a: "{promosPhrase}. Chaque offre indique ses conditions et sa date de fin.",
        needs: ["promosPhrase"],
      },
    ] satisfies ThemeFaqItem[],
  },
};
