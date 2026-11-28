import type { RegionContent } from "./types";

// Textes à fournir (60 à 100 mots chacun) : vides tant qu'ils ne sont pas rédigés.
const content: RegionContent = {
  slug: "cantons-de-lest",
  name: "Cantons-de-l'Est",
  preposition: "dans les Cantons-de-l'Est",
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
    "memphremagog": { idealFor: "Idéal pour le lac Memphrémagog, à Magog, pour le Parc national du Mont-Orford et pour la ville de Sherbrooke." },
    "le-granit": { idealFor: "Pour séjourner à Lac-Mégantic, dans une région qui compte le Parc national du Mont-Mégantic et le Parc national de Frontenac." },
  },
  seasons: {
    hiver: "Le Mont Sutton est une station de ski alpin des Cantons-de-l'Est. Plusieurs chalets de la région ont un spa, pour prolonger la journée au chaud.",
    printemps: "C'est le temps des sucres au Québec. Le Parc national du Mont-Orford et le Parc national de Frontenac ont des sentiers de randonnée.",
    ete: "Magog est au bord du lac Memphrémagog. Le Parc national du Mont-Orford, le Parc national du Mont-Mégantic et le Parc national de Frontenac sont des repères pour la randonnée.",
    automne: "Les forêts de feuillus changent de couleur. Le Parc national du Mont-Mégantic est reconnu comme réserve internationale de ciel étoilé, un but de sortie quand les nuits s'allongent.",
  },
};

export default content;
