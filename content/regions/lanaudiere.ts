import type { RegionContent } from "./types";

// Textes à fournir (60 à 100 mots chacun) : vides tant qu'ils ne sont pas rédigés.
const content: RegionContent = {
  slug: "lanaudiere",
  name: "Lanaudière",
  preposition: "dans Lanaudière",
  waterIntro: "",
  spaIntro: "",
  dogsIntro: "",
  saunaIntro: "",
  remoteIntro: "",
  billiardIntro: "",
  chargerIntro: "",
  accessibleIntro: "",
  dealsIntro: "",
  sectors: {
    "matawinie": { idealFor: "Idéal pour les chalets de lac de Chertsey, d'Entrelacs et de Saint-Côme, et pour skier à Val Saint-Côme." },
    "d-autray-montcalm": { idealFor: "Pour une escapade de campagne et de lac autour de Mandeville." },
  },
  seasons: {
    hiver: "Val Saint-Côme est une station de ski alpin de Saint-Côme. Les chalets de Chertsey, d'Entrelacs et de Saint-Côme se louent aussi pour la neige, la raquette et un moment au spa.",
    printemps: "C'est le temps des sucres au Québec. La région compte de nombreux lacs, dont le lac Archambault à Saint-Donat.",
    ete: "Le lac Archambault, à Saint-Donat, est l'un des lacs de la région. Beaucoup de chalets sont au bord d'un lac ou d'une rivière, pour la baignade et le kayak.",
    automne: "Les feuillus de la Matawinie changent de couleur. C'est une saison de marche en forêt et de soirées au chalet.",
  },
};

export default content;
