import type { ThemeContent } from "./types";

// Textes fournis par Simon (2026-11-29). Apostrophes droites : fr() (lib/frTypography.ts) applique l'apostrophe ’ et les
// espaces insécables au rendu. Les liens se notent [texte](adresse).
const content: ThemeContent = {
  slug: "accessible-mobilite-reduite",
  label: "accessible",
  labelPlural: "chalets accessibles",
  breadcrumbLabel: "Mobilité réduite",
  h1Base: "Location de chalet accessible aux personnes à mobilité réduite",
  active: true,
  meta: {
    titleBaseNational: "Chalet à louer accessible aux personnes à mobilité réduite",
    titleBase: "Chalet accessible à mobilité réduite",
    // Le nombre de chalets n'apparaît dans le titre qu'à partir de 10 chalets (« 4 chalets » ferait paraître la page vide)
    minCountInTitle: 10,
    description:
      "Trouvez un chalet à louer {lieu} adapté aux personnes à mobilité réduite : entrée de plain-pied, douche sans seuil, barres d'appui, rez-de-chaussée complet. Détails sur chaque fiche, contact direct avec les propriétaires.",
  },
  nationalRegionParagraph: "",
  regionBlockTitle: "Les chalets accessibles",
  regionIntroKey: "accessibleIntro",
  guide: {
    title: "Choisir un chalet accessible",
    intro: "",
    blocks: [
      {
        h3: "Comparez les mesures à votre fauteuil",
        p: "La largeur des portes, la hauteur des seuils et l'espace de rotation sont indiqués en centimètres et en pouces. Mesurez votre fauteuil ou votre marchette (largeur et rayon de rotation) et comparez avant d'écrire au propriétaire.",
      },
      {
        h3: "Du stationnement à la porte",
        p: "Le chemin compte autant que l'entrée : gravier, pente, marches de patio, éclairage le soir. L'hiver, demandez qui déneige l'allée et la rampe, et à quel moment.",
      },
      {
        h3: "La salle de bain, point par point",
        p: "Douche sans seuil, banc de douche, barres d'appui près de la toilette et dans la douche, hauteur de la toilette, espace libre sous le lavabo. Demandez une photo de chacun.",
      },
      {
        h3: "Tout au rez-de-chaussée ?",
        p: "Vérifiez qu'au moins une chambre, une salle de bain, la cuisine et le salon sont accessibles sans marches. Un chalet « partiellement accessible » peut avoir des chambres à l'étage pour le reste du groupe.",
      },
      {
        h3: "La certification Kéroul",
        p: "Kéroul est l'organisme québécois de référence en tourisme accessible. Il évalue les lieux sur place et les classe « accessible » ou « partiellement accessible ». Quand un chalet est certifié, la fiche l'indique.",
      },
      {
        h3: "Autour du chalet",
        p: "Demandez si le terrain, la terrasse, le quai ou la plage sont accessibles, et s'il y a du matériel sur place (fauteuil de plage, lève-personne, banc de douche). Certains propriétaires en prêtent.",
      },
    ],
  },
  faq: {
    // Page nationale
    national: [
      {
        q: "Comment trouver un chalet accessible aux personnes à mobilité réduite au Québec ?",
        a: "Tous les chalets de cette page ont été déclarés accessibles par leur propriétaire ({nChalets} en ce moment). Chaque fiche détaille l'entrée, la salle de bain, la chambre et la circulation. Vous pouvez aussi activer le filtre « Accessible aux personnes à mobilité réduite » dans la recherche. Certains chalets sont aussi certifiés par Kéroul, l'organisme québécois de référence en tourisme accessible.",
      },
      {
        q: "Quels critères d'accessibilité sont indiqués ?",
        a: "Les propriétaires peuvent préciser 9 éléments répartis en 3 zones : {accCriteria}.",
      },
      {
        q: "Qu'est-ce que la certification Kéroul ?",
        a: "Kéroul est un organisme québécois qui évalue l'accessibilité des lieux touristiques sur place et les classe « accessible » ou « partiellement accessible ». {accKerouel}",
      },
      {
        q: "Y a-t-il des chalets avec une douche sans seuil ?",
        a: "{accShower}",
        needs: ["accShower"],
      },
      {
        q: "Y a-t-il des chalets entièrement de plain-pied ?",
        a: "{accGround}",
        needs: ["accGround"],
      },
      {
        q: "Comment m'assurer que le chalet convient à mes besoins ?",
        a: "Contactez directement le propriétaire depuis la fiche pour lui demander des mesures ou des photos de l'entrée, de la salle de bain et de la chambre. Aucuns frais de service ni commission.",
      },
    ],
    // Pages région : calculées sur les chalets de la région
    region: [
      {
        q: "Quels éléments d'accessibilité trouve-t-on {lieu} ?",
        a: "{accElements}",
        needs: ["accElements"],
      },
      {
        q: "Y a-t-il des chalets accessibles {lieu} certifiés Kéroul ?",
        a: "{accKerouelRegion}",
      },
      {
        q: "Comment m'assurer que le chalet convient à mes besoins ?",
        a: "Contactez directement le propriétaire depuis la fiche pour lui demander des mesures ou des photos de l'entrée, de la salle de bain et de la chambre. Aucuns frais de service ni commission.",
      },
    ],
    // Pages ville
    city: [
      {
        q: "Quels éléments d'accessibilité trouve-t-on {lieu} ?",
        a: "{accElements}",
        needs: ["accElements"],
      },
      {
        q: "Où trouver d'autres chalets accessibles près {deVille} ?",
        a: "{voisines}[l'ensemble {deRegion}]({lienRegion}) ({nRegion}).",
      },
    ],
  },
  titleOwner: "Votre chalet est accessible ? Ajoutez-le gratuitement",
};

export default content;
