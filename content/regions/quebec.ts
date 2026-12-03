import type { RegionContent } from "./types";

// Textes à fournir (60 à 100 mots chacun) : vides tant qu'ils ne sont pas rédigés.
const content: RegionContent = {
  slug: "capitale-nationale",
  name: "Québec",
  preposition: "dans la région de Québec",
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
    "portneuf": { idealFor: "Idéal pour la Vallée Bras-du-Nord, à Saint-Raymond, et pour les chalets de Sainte-Christine-d'Auvergne." },
    "capitale-nationale": { idealFor: "Pour skier à la Station touristique Stoneham ou au Mont-Sainte-Anne, avec la ville de Québec à proximité." },
  },
  seasons: {
    hiver: "La Station touristique Stoneham et le Mont-Sainte-Anne sont des stations de ski alpin de la région de Québec. Les chalets de Portneuf se louent aussi pour la neige et le spa.",
    printemps: "C'est le temps des sucres au Québec. La Vallée Bras-du-Nord, à Saint-Raymond, compte des sentiers de randonnée.",
    ete: "Le Parc national de la Jacques-Cartier compte des sentiers de randonnée. Plusieurs chalets de Portneuf sont au bord d'un lac ou d'une rivière.",
    automne: "Les feuillus changent de couleur. Le Parc national de la Jacques-Cartier et la Vallée Bras-du-Nord sont deux repères pour une marche en forêt.",
  },
};

export default content;
