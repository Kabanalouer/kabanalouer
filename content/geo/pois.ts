// Points d'intérêt par région : seulement des lieux réels et vérifiables (stations de ski, parcs nationaux, lacs, sites connus).
// Coordonnées : géocodage OpenStreetMap (Nominatim) contrôlé le 2026-11-29, arrondies à 4 décimales (environ 10 m) ; pour un parc ou
// un lac, le point est le centre indiqué par OpenStreetMap, jamais une entrée précise. Aucune adresse, aucun horaire, aucun prix.
// `source` : site officiel (les parcs de la Sépaq répondent par un blocage aux robots : adresses connues, non testables par script).
// En cas de doute sur un lieu ou son emplacement, il est retiré plutôt que deviné.
export type PoiType = "ski" | "parc" | "lac" | "village" | "autre";

export interface Poi {
  name: string;
  nameEn?: string;
  type: PoiType;
  lat: number;
  lng: number;
  source: string;
}

export const POIS: Record<string, Poi[]> = {
  laurentides: [
    { name: "Station Mont Tremblant", type: "ski", lat: 46.2087, lng: -74.5851, source: "https://www.tremblant.ca/" },
    { name: "Parc national du Mont-Tremblant", nameEn: "Mont-Tremblant National Park", type: "parc", lat: 46.4152, lng: -74.44, source: "https://www.sepaq.com/pq/mot/" },
    { name: "Mont Saint-Sauveur", type: "ski", lat: 45.8775, lng: -74.1448, source: "https://www.montsaintsauveur.com/" },
    { name: "Ski Mont Blanc", type: "ski", lat: 46.1075, lng: -74.4908, source: "https://www.skimontblanc.com/" },
    { name: "Ski Morin Heights", type: "ski", lat: 45.8991, lng: -74.2707, source: "https://www.skimorinheights.com/" },
    { name: "Parc national d'Oka", nameEn: "Oka National Park", type: "parc", lat: 45.4788, lng: -74.0191, source: "https://www.sepaq.com/pq/oka/" },
  ],
  lanaudiere: [
    { name: "Val Saint-Côme", type: "ski", lat: 46.2698, lng: -73.8706, source: "https://www.valsaintcome.com/" },
    { name: "Lac Archambault", type: "lac", lat: 46.3015, lng: -74.2475, source: "https://www.saint-donat.ca/" },
  ],
  quebec: [
    { name: "Station touristique Stoneham", type: "ski", lat: 47.0291, lng: -71.3925, source: "https://www.ski-stoneham.com/" },
    { name: "Parc national de la Jacques-Cartier", nameEn: "Jacques-Cartier National Park", type: "parc", lat: 47.293, lng: -71.3472, source: "https://www.sepaq.com/pq/jac/" },
    { name: "Vallée Bras-du-Nord", type: "autre", lat: 46.9007, lng: -71.8138, source: "https://www.valleebrasdunord.com/" },
    { name: "Mont-Sainte-Anne", type: "ski", lat: 47.0877, lng: -70.9261, source: "https://www.mont-sainte-anne.com/" },
  ],
  "cantons-de-lest": [
    { name: "Parc national du Mont-Orford", nameEn: "Mont-Orford National Park", type: "parc", lat: 45.3488, lng: -72.2086, source: "https://www.sepaq.com/pq/mor/" },
    { name: "Parc national du Mont-Mégantic", nameEn: "Mont-Mégantic National Park", type: "parc", lat: 45.4477, lng: -71.1523, source: "https://www.sepaq.com/pq/meg/" },
    { name: "Parc national de Frontenac", nameEn: "Frontenac National Park", type: "parc", lat: 45.8427, lng: -71.1967, source: "https://www.sepaq.com/pq/fro/" },
    { name: "Mont Sutton", type: "ski", lat: 45.1036, lng: -72.5618, source: "https://www.montsutton.com/" },
  ],
  mauricie: [
    { name: "Parc national de la Mauricie", nameEn: "La Mauricie National Park", type: "parc", lat: 46.7829, lng: -72.9648, source: "https://www.sepaq.com/pq/mau/" },
    { name: "Cité de l'énergie", nameEn: "Cité de l'énergie (Shawinigan)", type: "autre", lat: 46.5363, lng: -72.7571, source: "https://www.citedelenergie.com/" },
  ],
  outaouais: [
    { name: "Parc de la Gatineau", nameEn: "Gatineau Park", type: "parc", lat: 45.552, lng: -75.9542, source: "https://ncc-ccn.gc.ca/" },
    { name: "Parc national de Plaisance", nameEn: "Plaisance National Park", type: "parc", lat: 45.5893, lng: -75.1604, source: "https://www.sepaq.com/pq/pla/" },
  ],
  gaspesie: [
    { name: "Parc national de Forillon", nameEn: "Forillon National Park", type: "parc", lat: 48.8669, lng: -64.3339, source: "https://parcs.canada.ca/pn-np/qc/forillon" },
    { name: "Parc national de l'Île-Bonaventure-et-du-Rocher-Percé", nameEn: "Île-Bonaventure-et-du-Rocher-Percé National Park", type: "parc", lat: 48.4956, lng: -64.1603, source: "https://www.sepaq.com/pq/bon/" },
    { name: "Parc national de la Gaspésie", nameEn: "Gaspésie National Park", type: "parc", lat: 48.9718, lng: -66.2875, source: "https://www.sepaq.com/pq/gas/" },
  ],
  "saguenay-lac-saint-jean": [
    { name: "Parc national du Fjord-du-Saguenay", nameEn: "Saguenay Fjord National Park", type: "parc", lat: 48.2814, lng: -70.3228, source: "https://www.sepaq.com/pq/sag/" },
    { name: "Parc national de la Pointe-Taillon", nameEn: "Pointe-Taillon National Park", type: "parc", lat: 48.716, lng: -71.9784, source: "https://www.sepaq.com/pq/poi/" },
    { name: "Mont-Édouard", type: "ski", lat: 48.152, lng: -70.2836, source: "https://www.mont-edouard.com/" },
  ],
  charlevoix: [
    { name: "Le Massif de Charlevoix", type: "ski", lat: 47.2787, lng: -70.5707, source: "https://www.lemassif.com/" },
    { name: "Parc national des Hautes-Gorges-de-la-Rivière-Malbaie", nameEn: "Hautes-Gorges-de-la-Rivière-Malbaie National Park", type: "parc", lat: 47.9215, lng: -70.4907, source: "https://www.sepaq.com/pq/hau/" },
    { name: "Parc national des Grands-Jardins", nameEn: "Grands-Jardins National Park", type: "parc", lat: 47.6873, lng: -70.8284, source: "https://www.sepaq.com/pq/gra/" },
  ],
  "bas-saint-laurent": [
    { name: "Parc national du Bic", nameEn: "Bic National Park", type: "parc", lat: 48.3454, lng: -68.8057, source: "https://www.sepaq.com/pq/bic/" },
    { name: "Parc national du Lac-Témiscouata", nameEn: "Lac-Témiscouata National Park", type: "parc", lat: 47.7522, lng: -68.8026, source: "https://www.sepaq.com/pq/tem/" },
  ],
  "chaudiere-appalaches": [
    { name: "Massif du Sud", type: "ski", lat: 46.6292, lng: -70.4659, source: "https://www.massifdusud.com/" },
  ],
};
