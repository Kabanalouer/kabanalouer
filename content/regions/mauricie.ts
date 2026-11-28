import type { RegionContent } from "./types";

// Textes à fournir (60 à 100 mots chacun) : vides tant qu'ils ne sont pas rédigés.
const content: RegionContent = {
  slug: "mauricie",
  name: "Mauricie",
  preposition: "en Mauricie",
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
    "maskinonge": { idealFor: "Pour séjourner à Saint-Alexis-des-Monts ou à Saint-Mathieu-du-Parc, dans la région du Parc national de la Mauricie." },
    "haute-mauricie": { idealFor: "Pour séjourner autour de La Tuque, au nord de la Mauricie." },
  },
  seasons: {
    hiver: "Le Parc national de la Mauricie offre des activités hivernales comme la raquette et le ski de fond. Les chalets de Saint-Alexis-des-Monts et de La Tuque se louent aussi pour la neige.",
    printemps: "C'est le temps des sucres au Québec. Le Parc national de la Mauricie compte des sentiers de randonnée.",
    ete: "Le Parc national de la Mauricie est connu pour ses lacs et son canot. À Shawinigan, la Cité de l'énergie est un but de sortie.",
    automne: "Les forêts de feuillus changent de couleur. Le Parc national de la Mauricie se parcourt à pied.",
  },
};

export default content;
