import type { RegionContent } from "./types";

// Textes à fournir (60 à 100 mots chacun) : vides tant qu'ils ne sont pas rédigés.
const content: RegionContent = {
  slug: "laurentides",
  name: "Laurentides",
  preposition: "dans les Laurentides",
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
    "pays-d-en-haut": { idealFor: "Idéal pour skier au Mont Saint-Sauveur et à Ski Morin Heights, avec des chalets au bord des lacs de Wentworth-Nord." },
    "secteur-tremblant": { idealFor: "Idéal pour skier à la Station Mont Tremblant ou à Ski Mont Blanc, et pour marcher dans le Parc national du Mont-Tremblant." },
    "hautes-laurentides": { idealFor: "Plus au nord, pour des chalets de lac autour de Nominingue et de La Macaza, à plus de distance de Montréal." },
    "argenteuil": { idealFor: "Pour des chalets de lac à Mille-Isles et à Harrington, plus près de Montréal que le secteur Tremblant." },
  },
  seasons: {
    hiver: "La Station Mont Tremblant, le Mont Saint-Sauveur, Ski Mont Blanc et Ski Morin Heights sont des stations de ski alpin des Laurentides. Après une journée sur les pentes, un chalet avec spa ou sauna prolonge le séjour.",
    printemps: "Les stations de ski terminent leur saison et c'est le temps des sucres au Québec. Les sentiers du Parc national du Mont-Tremblant et du Parc national d'Oka se parcourent à pied.",
    ete: "Plusieurs chalets de la région sont au bord d'un lac, pour la baignade, le kayak et le canot. Le Parc national du Mont-Tremblant compte des sentiers de randonnée et des lacs.",
    automne: "Les forêts de feuillus changent de couleur. Le Parc national du Mont-Tremblant et le Parc national d'Oka sont deux repères pour une marche en forêt.",
  },
};

export default content;
