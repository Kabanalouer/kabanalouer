import { getMunicipalityByName } from "@/lib/municipalities";

// Secteurs d'une région : regroupement de villes par MRC officielle (lib/municipalities.json, répertoire MAMH), avec un nom usuel.
// Un secteur n'apparaît sur la page que s'il compte au moins 3 fiches. Une région qui n'a pas de secteur n'affiche pas la section.
// `extraCities` : villes qui ne sont pas dans une MRC du répertoire (villes qui sont leur propre territoire).
export interface SectorDef {
  slug: string;
  name: string;
  nameEn: string;
  mrcs: string[];
  extraCities?: string[];
}

export const SECTORS: Record<string, SectorDef[]> = {
  laurentides: [
    { slug: "pays-d-en-haut", name: "Pays-d'en-Haut", nameEn: "Pays-d'en-Haut", mrcs: ["MRC Les Pays-d'en-Haut", "MRC La Rivière-du-Nord"] },
    { slug: "secteur-tremblant", name: "Secteur Tremblant", nameEn: "Tremblant area", mrcs: ["MRC Les Laurentides"] },
    { slug: "hautes-laurentides", name: "Hautes-Laurentides", nameEn: "Upper Laurentians", mrcs: ["MRC Antoine-Labelle"] },
    { slug: "argenteuil", name: "Argenteuil", nameEn: "Argenteuil", mrcs: ["MRC Argenteuil"] },
  ],
  lanaudiere: [
    { slug: "matawinie", name: "Matawinie", nameEn: "Matawinie", mrcs: ["MRC Matawinie"] },
    { slug: "d-autray-montcalm", name: "D'Autray et Montcalm", nameEn: "D'Autray and Montcalm", mrcs: ["MRC D'Autray", "MRC Montcalm"] },
  ],
  "capitale-nationale": [
    { slug: "portneuf", name: "Portneuf", nameEn: "Portneuf", mrcs: ["MRC Portneuf"] },
    { slug: "capitale-nationale", name: "Québec, île d'Orléans et Côte-de-Beaupré", nameEn: "Quebec City, Île d'Orléans and Côte-de-Beaupré", mrcs: ["MRC L'Île-d'Orléans", "MRC La Côte-de-Beaupré", "MRC La Jacques-Cartier"], extraCities: ["Québec"] },
  ],
  "cantons-de-lest": [
    { slug: "memphremagog", name: "Memphrémagog et Sherbrooke", nameEn: "Memphremagog and Sherbrooke", mrcs: ["MRC Memphrémagog"], extraCities: ["Sherbrooke"] },
    { slug: "le-granit", name: "Le Granit (Lac-Mégantic)", nameEn: "Le Granit (Lac-Mégantic)", mrcs: ["MRC Le Granit"] },
  ],
  mauricie: [
    { slug: "maskinonge", name: "Maskinongé", nameEn: "Maskinongé", mrcs: ["MRC Maskinongé"] },
    { slug: "haute-mauricie", name: "Haute-Mauricie", nameEn: "Haute-Mauricie", mrcs: [], extraCities: ["La Tuque"] },
  ],
};

export function sectorOfCity(regionSlug: string, cityName: string): SectorDef | undefined {
  const sectors = SECTORS[regionSlug];
  if (!sectors) return undefined;
  const mrc = getMunicipalityByName(cityName)?.mrc;
  return sectors.find((s) => (s.extraCities ?? []).includes(cityName) || (!!mrc && s.mrcs.includes(mrc)));
}
