import { getRegionByDbValue } from "@/lib/regions";
import { isKnownMunicipality } from "@/lib/municipalities";

// Calculs des pages thème (gabarit ThemeLandingPage) : fonctions pures sur des lignes déjà lues (voir lib/themeData.ts
// pour la lecture en base et le cache de 24 h). Aucune donnée inventée : tout vient des fiches publiées.

// Seuil d'une page région ou ville indexée (même règle que lib/comboLandings.ts)
export const MIN_LISTINGS_INDEXED = 3;
// Une page ville n'est indexée qu'à partir de ce nombre de fiches (2026-11-28) ; en dessous : noindex + canonical vers la région
export const MIN_LISTINGS_CITY_INDEXED = 5;
// Une page ville dont toutes les fiches viennent du même exploitant n'est pas indexée (contenu qui n'apporte pas de choix)
export const MIN_OWNERS_CITY_INDEXED = 2;
// Une page région n'est indexée qu'avec au moins 3 fiches ET 2 exploitants différents (un seul exploitant = une seule offre)
export const MIN_OWNERS_REGION_INDEXED = 2;
// Part du même exploitant au-delà de laquelle une région est présentée comme « concentrée » (intro et tableau le disent)
export const CONCENTRATION_SHARE = 0.7;
export const CONCENTRATION_MIN_LISTINGS = 5;
// Un chalet « grand groupe » reçoit au moins ce nombre de voyageurs
export const LARGE_GROUP_GUESTS = 10;
// Une sous-catégorie sous ce nombre de fiches n'a pas de pastille
export const MIN_LISTINGS_CHIP = 5;
export const GRID_SIZE = 24;
// Thème « Groupe 20+ » : capacité minimale (listings.capacity), aussi dans lib/amenityLandings.ts
export const GROUP_THEME_MIN_CAPACITY = 20;
export const MAX_PER_OWNER = 2;
const TRIM_SHARE = 0.05;

// Équipements dont l'un suffit pour appartenir au thème (même règle que lib/amenityLandings.ts)
export const THEME_AMENITY_IDS: Record<string, string[]> = {
  "bord-de-l-eau": ["bord-eau", "acces-lac"],
  "avec-spa": ["spa"],
  "avec-piscine": ["piscine-interieure", "piscine-exterieure"],
  // Groupe 20+ : pas un équipement, une colonne (listings.capacity) ; voir THEME_FILTER_QUERY["groupe-20-personnes"]._base
  "avec-sauna": ["sauna"],
  "table-de-billard": ["table-billard"],
  "borne-de-recharge": ["borne-recharge-vr"],
  // Télétravail : superset pour la recherche (espace de travail OU Wifi) ; la règle exacte est teleMatches()
  teletravail: ["espace-travail", "wifi"],
  // Chiens acceptés : pas un équipement, une colonne (listings.dogs_allowed) ; voir THEME_FILTER_QUERY["chiens-acceptes"]._base
};

export interface ThemeRow {
  id: string;
  title: string;
  titleEn: string | null;
  region: string; // dbValue
  city: string | null;
  price: number;
  priceOnRequest: boolean;
  capacity: number;
  bedrooms: number;
  photos: string[];
  listingNumber: number | null;
  customSlug: string | null;
  lat: number | null;
  lng: number | null;
  rank: number; // unclaimed_rank : revendiquées d'abord
  score: number;
  createdAt: string;
  // Exploitant : nom du site de chalets, sinon courriel au dossier, sinon propriétaire
  ownerKey: string;
  // Thème bord de l'eau
  direct: boolean;
  lake: boolean;
  lakeAccess: "prive" | "public" | null;
  beach: boolean;
  boats: boolean;
  dogs: boolean;
  // Thème spa (détails de l'équipement « spa » ; null = non renseigné)
  spa: boolean;
  spaAccess: "prive" | "partage" | null;
  spaPlaces: number | null;
  spaYear: boolean | null;
  sauna: boolean;
  saunaAccess: "prive" | "partage" | null;
  // Thème billard
  billiard: boolean;
  billiardAccess: "prive" | "partage" | null;
  games: boolean; // baby-foot, ping-pong ou arcade
  pool: boolean; // piscine intérieure ou extérieure
  // Thème piscine
  poolIndoor: boolean;
  poolOutdoor: boolean;
  poolPrivate: boolean; // au moins une piscine déclarée privée
  // Thème borne de recharge (détails déclarés par le proprio ; null = non renseigné)
  ev: boolean;
  evLevel: 1 | 2 | 3 | null;
  evConnector: "j1772" | "tesla" | "both" | null;
  evFee: "included" | "paid" | null;
  evExclusive: boolean | null;
  // Thème télétravail (Internet et espace de travail, déclarés par le proprio ; null = non renseigné)
  ws: boolean; // équipement « Espace de travail » coché
  wsKind: "piece" | "coin" | "table" | null;
  weekly: boolean;
  monthly: boolean;
  net: "fibre" | "cable" | "satellite" | "cellulaire" | "dsl" | "aucun" | null;
  down: number | null;
  up: number | null;
  cell: "bonne" | "faible" | "aucune" | null;
  // Thème mobilité réduite (listings.reduced_mobility, accessibility_features, certification Kéroul)
  acc: boolean;
  accFeatures: string[];
  kerouel: "accessible" | "partiel" | null;
  // Thème chiens (listings.dogs_* ; null = non renseigné)
  dogMax: number | null;
  dogSize: "small" | "medium" | "all" | null;
  dogFee: "free" | "per_night" | "per_stay" | null;
  dogFeeAmount: number | null;
}

export type AccessKey = "direct" | "lake" | "beach" | "boats";
export const ACCESS_KEYS: AccessKey[] = ["direct", "lake", "beach", "boats"];

export function hasDisplayedPrice(r: ThemeRow): boolean {
  return !r.priceOnRequest && Number.isFinite(r.price) && r.price > 0;
}

// Retire les 5 % de prix les plus bas et les 5 % les plus hauts (aucun retrait sous 20 fiches)
export function trimExtremes(sortedAsc: number[]): number[] {
  const k = Math.floor(sortedAsc.length * TRIM_SHARE);
  return sortedAsc.slice(k, sortedAsc.length - k);
}

// Rang le plus proche : percentile(…, 10) = prix sous lequel se trouvent 10 % des fiches
export function percentile(sortedAsc: number[], p: number): number | null {
  if (sortedAsc.length === 0) return null;
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, Math.ceil((p / 100) * sortedAsc.length) - 1));
  return sortedAsc[idx];
}

function averageRoundedTo5(prices: number[]): number {
  const kept = trimExtremes([...prices].sort((a, b) => a - b));
  const avg = kept.reduce((s, p) => s + p, 0) / kept.length;
  return Math.round(avg / 5) * 5;
}

export function matchesAccess(r: ThemeRow, key: AccessKey): boolean {
  return r[key];
}

export function inScope(rows: ThemeRow[], regionDb?: string, city?: string): ThemeRow[] {
  return rows.filter((r) => (!regionDb || r.region === regionDb) && (!city || r.city === city));
}

// Ordre habituel du site (revendiquées d'abord, meilleur score, plus récentes), avec en tête, à égalité, les fiches
// qui ont une photo et un prix affiché.
export function sortRows(rows: ThemeRow[]): ThemeRow[] {
  const complete = (r: ThemeRow) => (r.photos.length > 0 && hasDisplayedPrice(r) ? 1 : 0);
  return [...rows].sort(
    (a, b) =>
      a.rank - b.rank ||
      complete(b) - complete(a) ||
      b.score - a.score ||
      Number(dogConditionsComplete(b) && b.dogs) - Number(dogConditionsComplete(a) && a.dogs) ||
      b.createdAt.localeCompare(a.createdAt) ||
      a.id.localeCompare(b.id)
  );
}

// Les `limit` premières fiches, au plus `perOwner` par exploitant ; si ça ne suffit pas, on complète avec les suivantes.
export function pickDiverse(rows: ThemeRow[], limit = GRID_SIZE, perOwner = MAX_PER_OWNER): ThemeRow[] {
  const sorted = sortRows(rows);
  const taken = new Map<string, number>();
  const picked: ThemeRow[] = [];
  const left: ThemeRow[] = [];
  for (const r of sorted) {
    const n = taken.get(r.ownerKey) ?? 0;
    if (picked.length < limit && n < perOwner) {
      picked.push(r);
      taken.set(r.ownerKey, n + 1);
    } else left.push(r);
  }
  return picked.length >= limit ? picked : [...picked, ...left.slice(0, limit - picked.length)];
}

export interface RegionStat { region: string; count: number; priceFrom: number | null; yearRound: number; dogFree: number; saunaSpa: number; groupes: number; ev2: number; fibre: number }
export interface CityStat { region: string; city: string; count: number; priceFrom: number | null; yearRound: number; dogFree: number; saunaSpa: number; groupes: number; ev2: number; fibre: number }

// Un chalet entre dans le thème télétravail s'il a un espace de travail OU une connexion déclarée de 50 Mbps ou plus en téléchargement
export const TELE_MIN_DOWN = 50;
export const TELE_VISIO_DOWN = 50;
export const TELE_VISIO_UP = 10;
export const TELE_FAST_DOWN = 100;
export function teleMatches(r: Pick<ThemeRow, "ws" | "down">): boolean {
  return r.ws || (r.down !== null && r.down >= TELE_MIN_DOWN);
}
export const teleVisio = (r: Pick<ThemeRow, "down" | "up">) => r.down !== null && r.down >= TELE_VISIO_DOWN && r.up !== null && r.up >= TELE_VISIO_UP;

// Même règles lues directement sur la colonne `amenities` (recherche : une comparaison de nombres ne s'écrit pas en filtre SQL)
function amenityDetails(amenities: unknown, id: string): Record<string, unknown> | null {
  if (!Array.isArray(amenities)) return null;
  const e = (amenities as { id?: string; details?: Record<string, unknown> }[]).find((a) => a?.id === id);
  return e ? (e.details ?? {}) : null;
}
const numOf = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
export const THEME_CODE_BASE: Record<string, (amenities: unknown) => boolean> = {
  teletravail: (am) => !!amenityDetails(am, "espace-travail") || (numOf(amenityDetails(am, "wifi")?.descente) ?? 0) >= TELE_MIN_DOWN,
};
export const THEME_CODE_FILTERS: Record<string, Record<string, (amenities: unknown) => boolean>> = {
  teletravail: {
    visio: (am) => {
      const w = amenityDetails(am, "wifi");
      return (numOf(w?.descente) ?? 0) >= TELE_VISIO_DOWN && (numOf(w?.televersement) ?? 0) >= TELE_VISIO_UP;
    },
  },
};

// Régions où le réseau de recharge public est plus clairsemé (valeurs de listings.region)
export const EV_REMOTE_REGIONS = ["Gaspésie–Îles-de-la-Madeleine", "Côte-Nord", "Abitibi-Témiscamingue", "Saguenay–Lac-Saint-Jean", "Bas-Saint-Laurent"];

// Les 9 éléments d'accessibilité (lib/accessibility.ts)
export const ACC_FEATURE_IDS = [
  "step_free_entrance", "wide_entrance_door", "flat_threshold",
  "step_free_shower", "grab_bars", "turning_space",
  "ground_floor_living", "bed_clearance", "wide_hallways",
];

// Chiffres propres au thème mobilité réduite
export interface AccStats {
  keroul: number;
  byFeature: Record<string, number>;
  unspecified: number; // accessible sans aucun des 9 éléments rempli
}

// Chiffres propres au thème télétravail
export interface TeleStats {
  fibre: number;
  rapide: number; // 100 Mbps ou plus en téléchargement
  visio: number; // 50 Mbps ou plus en téléchargement et 10 Mbps ou plus en téléversement
  downMedian: number | null;
  pieceFermee: number;
  semaine: number;
  mois: number;
  tarif: number; // prix à la semaine ou au mois
  typeKnown: number;
  downKnown: number;
  upKnown: number;
  wsKnown: number;
  spa: number;
  eau: number;
  chiens: number;
}

// Chiffres propres au thème borne de recharge (calculés pour tous les thèmes, affichés seulement pour ce thème)
export interface EvStats {
  niveau2: number;
  incluse: number;
  tesla: number; // connecteur Tesla ou les deux
  exclusive: number;
  levelKnown: number;
  feeKnown: number;
  connKnown: number;
  exclKnown: number;
  eloignees: number;
  spa: number;
  chiens: number;
  eau: number;
}

// Chiffres propres au thème billard (calculés pour tous les thèmes, affichés seulement pour ce thème)
export interface BilliardStats {
  prive: number;
  partage: number;
  groupes: number; // 10 voyageurs ou plus
  grands: number; // 16 voyageurs ou plus
  capaciteMediane: number | null;
  chambresMediane: number | null;
  spa: number;
  eau: number;
  pool: number;
  games: number; // autres jeux (baby-foot, ping-pong, arcade)
  chiens: number;
  parPersonneMediane: number | null; // prix de départ ÷ capacité, sur les fiches avec prix
  parPersonneConnu: number;
}

// Chiffres propres au thème sauna (calculés pour tous les thèmes, affichés seulement pour ce thème)
export interface SaunaStats {
  prive: number;
  partage: number;
  spa: number; // sauna + spa
  eau: number; // sauna + bord de l'eau ou accès au lac
  circuit: number; // sauna + spa + eau
  chiens: number;
}

// Conditions « chiens » d'une fiche : nombre maximum, poids et frais (frais payants = avec montant)
export function dogConditionsComplete(r: ThemeRow): boolean {
  const feeOk = r.dogFee === "free" || ((r.dogFee === "per_night" || r.dogFee === "per_stay") && !!r.dogFeeAmount);
  return r.dogMax !== null && r.dogSize !== null && feeOk;
}

// Chiffres propres au thème chiens (calculés pour tous les thèmes, affichés seulement pour ce thème)
export interface DogStats {
  complete: number; // les 3 conditions remplies
  gratuit: number;
  feeKnown: number; // type de frais renseigné
  fraisNuitMedian: number | null;
  fraisSejourMedian: number | null;
  toutesTailles: number;
  max50: number;
  max25: number;
  sizeKnown: number;
  deuxPlus: number; // 2 chiens ou plus
  maxKnown: number;
  maxChiens: number;
  bordEau: number;
  spa: number;
}

// Chiffres propres au thème spa (calculés pour tous les thèmes, affichés seulement pour le spa)
export interface SpaStats {
  prive: number;
  partage: number;
  annee: number; // spa ouvert à l'année
  anneeConnu: number; // fiches où l'info est remplie
  placesConnu: number; // fiches où le nombre de places est rempli
  placesMediane: number | null;
  places6plus: number;
  deux: number; // chalets de 2 à 4 voyageurs
  groupes: number; // 10 voyageurs ou plus
  bordEau: number;
  sauna: number;
  chiens: number;
}

export interface ThemeStats {
  count: number;
  priceMin: number | null; // après retrait des 5 % extrêmes
  priceMinRaw: number | null; // plus bas prix réel, sans retrait
  priceP10: number | null;
  priceP90: number | null;
  guestsMin: number | null;
  guestsMax: number | null;
  regionsCount: number;
  citiesCount: number;
  byRegion: RegionStat[]; // régions avec au moins 1 fiche, plus de fiches d'abord
  byCity: CityStat[]; // villes avec au moins MIN_LISTINGS_INDEXED fiches
  byAccess: { direct: number; lake: number; lakePrivate: number; lakePublic: number; beach: number; boats: number };
  dogs: number;
  spa: SpaStats;
  dog: DogStats;
  sauna: SaunaStats;
  billiard: BilliardStats;
  ev: EvStats;
  tele: TeleStats;
  acc: AccStats;
  large: number; // chalets de LARGE_GROUP_GUESTS voyageurs ou plus
  pricedCount: number; // fiches avec un prix affiché
  updatedAt: string;
}

const yearRoundOf = (rows: ThemeRow[]) => rows.filter((r) => r.spaYear === true).length;

function medianOf(sortedAsc: number[]): number | null {
  if (sortedAsc.length === 0) return null;
  const mid = Math.floor(sortedAsc.length / 2);
  return sortedAsc.length % 2 ? sortedAsc[mid] : (sortedAsc[mid - 1] + sortedAsc[mid]) / 2;
}

function spaStatsOf(rows: ThemeRow[]): SpaStats {
  const places = rows.map((r) => r.spaPlaces).filter((n): n is number => n !== null).sort((a, b) => a - b);
  return {
    prive: rows.filter((r) => r.spaAccess === "prive").length,
    partage: rows.filter((r) => r.spaAccess === "partage").length,
    annee: yearRoundOf(rows),
    anneeConnu: rows.filter((r) => r.spaYear !== null).length,
    placesConnu: places.length,
    placesMediane: medianOf(places),
    places6plus: places.filter((n) => n >= 6).length,
    deux: rows.filter((r) => r.capacity >= 2 && r.capacity <= 4).length,
    groupes: rows.filter((r) => r.capacity >= LARGE_GROUP_GUESTS).length,
    bordEau: rows.filter((r) => r.spa && (r.direct || r.lake)).length,
    sauna: rows.filter((r) => r.spa && r.sauna).length,
    chiens: rows.filter((r) => r.spa && r.dogs).length,
  };
}

function accStatsOf(rows: ThemeRow[]): AccStats {
  const a = rows.filter((r) => r.acc);
  return {
    keroul: a.filter((r) => r.kerouel !== null).length,
    byFeature: Object.fromEntries(ACC_FEATURE_IDS.map((id) => [id, a.filter((r) => r.accFeatures.includes(id)).length])),
    unspecified: a.filter((r) => r.accFeatures.length === 0).length,
  };
}

const fibreOf = (rows: ThemeRow[]) => rows.filter((r) => r.net === "fibre").length;

function teleStatsOf(rows: ThemeRow[]): TeleStats {
  const t = rows.filter(teleMatches);
  const downs = t.map((r) => r.down).filter((n): n is number => n !== null).sort((a, b) => a - b);
  return {
    fibre: fibreOf(t),
    rapide: t.filter((r) => r.down !== null && r.down >= TELE_FAST_DOWN).length,
    visio: t.filter(teleVisio).length,
    downMedian: medianOf(downs),
    pieceFermee: t.filter((r) => r.wsKind === "piece").length,
    semaine: t.filter((r) => r.weekly).length,
    mois: t.filter((r) => r.monthly).length,
    tarif: t.filter((r) => r.weekly || r.monthly).length,
    typeKnown: t.filter((r) => r.net !== null).length,
    downKnown: downs.length,
    upKnown: t.filter((r) => r.up !== null).length,
    wsKnown: t.filter((r) => r.wsKind !== null).length,
    spa: t.filter((r) => r.spa).length,
    eau: t.filter((r) => r.direct || r.lake).length,
    chiens: t.filter((r) => r.dogs).length,
  };
}

const ev2Of = (rows: ThemeRow[]) => rows.filter((r) => r.evLevel === 2).length;

function evStatsOf(rows: ThemeRow[]): EvStats {
  const e = rows.filter((r) => r.ev);
  return {
    niveau2: e.filter((r) => r.evLevel === 2).length,
    incluse: e.filter((r) => r.evFee === "included").length,
    tesla: e.filter((r) => r.evConnector === "tesla" || r.evConnector === "both").length,
    exclusive: e.filter((r) => r.evExclusive === true).length,
    levelKnown: e.filter((r) => r.evLevel !== null).length,
    feeKnown: e.filter((r) => r.evFee !== null).length,
    connKnown: e.filter((r) => r.evConnector !== null).length,
    exclKnown: e.filter((r) => r.evExclusive !== null).length,
    eloignees: e.filter((r) => EV_REMOTE_REGIONS.includes(r.region)).length,
    spa: e.filter((r) => r.spa).length,
    chiens: e.filter((r) => r.dogs).length,
    eau: e.filter((r) => r.direct || r.lake).length,
  };
}

const groupesOf = (rows: ThemeRow[]) => rows.filter((r) => r.capacity >= LARGE_GROUP_GUESTS).length;

function billiardStatsOf(rows: ThemeRow[]): BilliardStats {
  const b = rows.filter((r) => r.billiard);
  const caps = b.map((r) => r.capacity).filter((n) => Number.isFinite(n) && n > 0).sort((a, c) => a - c);
  const beds = b.map((r) => r.bedrooms).filter((n) => Number.isFinite(n) && n > 0).sort((a, c) => a - c);
  const perPerson = b.filter((r) => hasDisplayedPrice(r) && r.capacity > 0).map((r) => r.price / r.capacity).sort((a, c) => a - c);
  return {
    prive: b.filter((r) => r.billiardAccess === "prive").length,
    partage: b.filter((r) => r.billiardAccess === "partage").length,
    groupes: b.filter((r) => r.capacity >= LARGE_GROUP_GUESTS).length,
    grands: b.filter((r) => r.capacity >= 16).length,
    capaciteMediane: medianOf(caps),
    chambresMediane: medianOf(beds),
    spa: b.filter((r) => r.spa).length,
    eau: b.filter((r) => r.direct || r.lake).length,
    pool: b.filter((r) => r.pool).length,
    games: b.filter((r) => r.games).length,
    chiens: b.filter((r) => r.dogs).length,
    parPersonneMediane: perPerson.length ? Math.round(medianOf(perPerson) as number) : null,
    parPersonneConnu: perPerson.length,
  };
}

const saunaSpaOf = (rows: ThemeRow[]) => rows.filter((r) => r.sauna && r.spa).length;

function saunaStatsOf(rows: ThemeRow[]): SaunaStats {
  const s = rows.filter((r) => r.sauna);
  return {
    prive: s.filter((r) => r.saunaAccess === "prive").length,
    partage: s.filter((r) => r.saunaAccess === "partage").length,
    spa: s.filter((r) => r.spa).length,
    eau: s.filter((r) => r.direct || r.lake).length,
    circuit: s.filter((r) => r.spa && (r.direct || r.lake)).length,
    chiens: s.filter((r) => r.dogs).length,
  };
}

const dogFreeOf = (rows: ThemeRow[]) => rows.filter((r) => r.dogFee === "free").length;

function dogStatsOf(rows: ThemeRow[]): DogStats {
  const nuit = rows.filter((r) => r.dogFee === "per_night" && r.dogFeeAmount).map((r) => r.dogFeeAmount as number).sort((a, b) => a - b);
  const sejour = rows.filter((r) => r.dogFee === "per_stay" && r.dogFeeAmount).map((r) => r.dogFeeAmount as number).sort((a, b) => a - b);
  const maxes = rows.map((r) => r.dogMax).filter((n): n is number => n !== null);
  return {
    complete: rows.filter(dogConditionsComplete).length,
    gratuit: dogFreeOf(rows),
    feeKnown: rows.filter((r) => r.dogFee !== null).length,
    fraisNuitMedian: medianOf(nuit),
    fraisSejourMedian: medianOf(sejour),
    toutesTailles: rows.filter((r) => r.dogSize === "all").length,
    max50: rows.filter((r) => r.dogSize === "medium").length,
    max25: rows.filter((r) => r.dogSize === "small").length,
    sizeKnown: rows.filter((r) => r.dogSize !== null).length,
    deuxPlus: rows.filter((r) => (r.dogMax ?? 0) >= 2).length,
    maxKnown: maxes.length,
    maxChiens: maxes.length ? Math.max(...maxes) : 0,
    bordEau: rows.filter((r) => r.direct || r.lake).length,
    spa: rows.filter((r) => r.spa).length,
  };
}

function priceFromOf(rows: ThemeRow[]): number | null {
  const prices = rows.filter(hasDisplayedPrice).map((r) => r.price);
  return prices.length >= MIN_LISTINGS_INDEXED ? averageRoundedTo5(prices) : null;
}

export function computeStats(allRows: ThemeRow[], updatedAt: string, regionDb?: string, city?: string): ThemeStats {
  const rows = inScope(allRows, regionDb, city);
  const sortedPrices = rows.filter(hasDisplayedPrice).map((r) => r.price).sort((a, b) => a - b);
  const trimmed = trimExtremes(sortedPrices);
  const caps = rows.map((r) => r.capacity).filter((n) => Number.isFinite(n) && n > 0);

  const regionGroups = new Map<string, ThemeRow[]>();
  const cityGroups = new Map<string, ThemeRow[]>();
  for (const r of rows) {
    if (!getRegionByDbValue(r.region)) continue;
    regionGroups.set(r.region, [...(regionGroups.get(r.region) ?? []), r]);
    if (r.city && isKnownMunicipality(r.city)) {
      const key = `${r.region}|${r.city}`;
      cityGroups.set(key, [...(cityGroups.get(key) ?? []), r]);
    }
  }

  const byRegion: RegionStat[] = [...regionGroups.entries()]
    .map(([region, list]) => ({ region, count: list.length, priceFrom: priceFromOf(list), yearRound: yearRoundOf(list), dogFree: dogFreeOf(list), saunaSpa: saunaSpaOf(list), groupes: groupesOf(list), ev2: ev2Of(list), fibre: fibreOf(list) }))
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region, "fr"));
  const byCity: CityStat[] = [...cityGroups.entries()]
    .map(([key, list]) => {
      const [region, cityName] = key.split("|");
      return { region, city: cityName, count: list.length, priceFrom: priceFromOf(list), yearRound: yearRoundOf(list), dogFree: dogFreeOf(list), saunaSpa: saunaSpaOf(list), groupes: groupesOf(list), ev2: ev2Of(list), fibre: fibreOf(list) };
    })
    .filter((c) => c.count >= MIN_LISTINGS_INDEXED)
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, "fr"));

  return {
    count: rows.length,
    priceMin: trimmed[0] ?? null,
    priceMinRaw: sortedPrices[0] ?? null,
    priceP10: percentile(trimmed, 10),
    priceP90: percentile(trimmed, 90),
    guestsMin: caps.length ? Math.min(...caps) : null,
    guestsMax: caps.length ? Math.max(...caps) : null,
    regionsCount: regionGroups.size,
    citiesCount: new Set(rows.filter((r) => r.city && isKnownMunicipality(r.city)).map((r) => `${r.region}|${r.city}`)).size,
    byRegion,
    byCity,
    byAccess: {
      direct: rows.filter((r) => r.direct).length,
      lake: rows.filter((r) => r.lake).length,
      lakePrivate: rows.filter((r) => r.lakeAccess === "prive").length,
      lakePublic: rows.filter((r) => r.lakeAccess === "public").length,
      beach: rows.filter((r) => r.beach).length,
      boats: rows.filter((r) => r.boats).length,
    },
    dogs: rows.filter((r) => r.dogs).length,
    spa: spaStatsOf(rows),
    dog: dogStatsOf(rows),
    sauna: saunaStatsOf(rows),
    billiard: billiardStatsOf(rows),
    ev: evStatsOf(rows),
    tele: teleStatsOf(rows),
    acc: accStatsOf(rows),
    large: rows.filter((r) => r.capacity >= LARGE_GROUP_GUESTS).length,
    pricedCount: sortedPrices.length,
    updatedAt,
  };
}

// Pastilles de sous-catégories à afficher (au moins MIN_LISTINGS_CHIP fiches)
export function visibleAccessChips(stats: ThemeStats): AccessKey[] {
  const counts: Record<AccessKey, number> = {
    direct: stats.byAccess.direct,
    lake: stats.byAccess.lake,
    beach: stats.byAccess.beach,
    boats: stats.byAccess.boats,
  };
  return ACCESS_KEYS.filter((k) => counts[k] >= MIN_LISTINGS_CHIP);
}

// Libellé du badge d'une carte : « Bord de l'eau », « Accès au lac · privé », plus « · plage » si applicable
export function accessBadge(r: ThemeRow): string {
  const base = r.direct
    ? "Bord de l'eau"
    : r.lakeAccess === "prive"
      ? "Accès au lac · privé"
      : r.lakeAccess === "public"
        ? "Accès au lac · public"
        : "Accès au lac";
  return r.beach ? `${base} · plage` : base;
}

// ── Sous-catégories (pastilles) et badge des cartes, par thème ──
// suffix : fin de phrase du bouton « Voir les N chalets avec spa … » quand la pastille est choisie
export interface ThemeFilter { key: string; label: string; suffix: string; test: (r: ThemeRow) => boolean }

export const THEME_FILTERS: Record<string, { param: "acces" | "filtre"; filters: ThemeFilter[] }> = {
  "bord-de-l-eau": {
    param: "acces",
    filters: [
      { key: "direct", label: "Directement au bord de l'eau", suffix: "directement sur la rive", test: (r) => r.direct },
      { key: "lake", label: "Accès au lac", suffix: "avec accès à un lac", test: (r) => r.lake },
      { key: "beach", label: "Avec plage", suffix: "avec plage", test: (r) => r.beach },
      { key: "boats", label: "Embarcations incluses", suffix: "avec embarcations incluses", test: (r) => r.boats },
    ],
  },
  "chiens-acceptes": {
    param: "filtre",
    filters: [
      { key: "gratuit", label: "Sans frais pour le chien", suffix: "sans frais pour le chien", test: (r) => r.dogFee === "free" },
      { key: "gros", label: "Gros chiens acceptés", suffix: "qui acceptent les gros chiens", test: (r) => r.dogSize === "all" },
      { key: "deux", label: "2 chiens ou plus", suffix: "qui acceptent 2 chiens ou plus", test: (r) => (r.dogMax ?? 0) >= 2 },
      { key: "eau", label: "Au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "spa", label: "Avec spa", suffix: "avec spa", test: (r) => r.spa },
    ],
  },
  "accessible-mobilite-reduite": {
    param: "filtre",
    filters: [
      { key: "plain", label: "Plain-pied complet", suffix: "de plain-pied complet", test: (r) => r.accFeatures.includes("ground_floor_living") },
      { key: "douche", label: "Douche sans seuil", suffix: "avec douche sans seuil", test: (r) => r.accFeatures.includes("step_free_shower") },
      { key: "keroul", label: "Certifié Kéroul", suffix: "certifiés Kéroul", test: (r) => r.kerouel !== null },
      { key: "eau", label: "Au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
    ],
  },
  teletravail: {
    param: "filtre",
    filters: [
      { key: "fibre", label: "Fibre optique", suffix: "avec fibre optique", test: (r) => r.net === "fibre" },
      { key: "visio", label: "Assez rapide pour la visio", suffix: "assez rapides pour la visio", test: (r) => teleVisio(r) },
      { key: "piece", label: "Bureau fermé", suffix: "avec bureau fermé", test: (r) => r.wsKind === "piece" },
      { key: "tarif", label: "Prix à la semaine ou au mois", suffix: "avec prix à la semaine ou au mois", test: (r) => r.weekly || r.monthly },
      { key: "eau", label: "Au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "spa", label: "Avec spa", suffix: "et spa", test: (r) => r.spa },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "borne-de-recharge": {
    param: "filtre",
    filters: [
      { key: "niveau2", label: "Niveau 2", suffix: "avec borne de niveau 2", test: (r) => r.evLevel === 2 },
      { key: "incluse", label: "Recharge incluse", suffix: "où la recharge est incluse", test: (r) => r.evFee === "included" },
      { key: "tesla", label: "Compatible Tesla", suffix: "compatibles Tesla", test: (r) => r.evConnector === "tesla" || r.evConnector === "both" },
      { key: "eloignee", label: "En région éloignée", suffix: "en région éloignée", test: (r) => EV_REMOTE_REGIONS.includes(r.region) },
      { key: "spa", label: "Avec spa", suffix: "et spa", test: (r) => r.spa },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "table-de-billard": {
    param: "filtre",
    filters: [
      { key: "groupes", label: "10 personnes et plus", suffix: "pour 10 personnes ou plus", test: (r) => r.capacity >= LARGE_GROUP_GUESTS },
      { key: "grands", label: "16 personnes et plus", suffix: "pour 16 personnes ou plus", test: (r) => r.capacity >= 16 },
      { key: "spa", label: "Billard + spa", suffix: "et spa", test: (r) => r.spa },
      { key: "eau", label: "Au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "piscine", label: "Avec piscine", suffix: "avec piscine", test: (r) => r.pool },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "avec-sauna": {
    param: "filtre",
    filters: [
      { key: "spa", label: "Sauna + spa", suffix: "et spa", test: (r) => r.spa },
      { key: "eau", label: "Sauna au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "circuit", label: "Circuit complet (sauna, spa et eau)", suffix: "avec spa et au bord de l'eau", test: (r) => r.spa && (r.direct || r.lake) },
      { key: "deux", label: "Pour 2 à 4 personnes", suffix: "pour 2 à 4 personnes", test: (r) => r.capacity >= 2 && r.capacity <= 4 },
      { key: "groupes", label: "Grands groupes (10+)", suffix: "pour 10 personnes ou plus", test: (r) => r.capacity >= LARGE_GROUP_GUESTS },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "avec-piscine": {
    param: "filtre",
    filters: [
      { key: "interieure", label: "Piscine intérieure", suffix: "avec piscine intérieure", test: (r) => r.poolIndoor },
      { key: "exterieure", label: "Piscine extérieure", suffix: "avec piscine extérieure", test: (r) => r.poolOutdoor },
      { key: "privee", label: "Piscine privée", suffix: "avec piscine privée", test: (r) => r.poolPrivate },
      { key: "groupes", label: "Grands groupes (10+)", suffix: "pour 10 personnes ou plus", test: (r) => r.capacity >= LARGE_GROUP_GUESTS },
      { key: "spa", label: "Piscine + spa", suffix: "et spa", test: (r) => r.spa },
      { key: "eau", label: "Piscine + bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "groupe-20-personnes": {
    param: "filtre",
    filters: [
      { key: "grands", label: "30 personnes et plus", suffix: "pour 30 personnes ou plus", test: (r) => r.capacity >= 30 },
      { key: "piscine", label: "Avec piscine", suffix: "avec piscine", test: (r) => r.pool },
      { key: "spa", label: "Avec spa", suffix: "avec spa", test: (r) => r.spa },
      { key: "billard", label: "Avec table de billard", suffix: "avec table de billard", test: (r) => r.billiard },
      { key: "eau", label: "Au bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
  "avec-spa": {
    param: "filtre",
    filters: [
      { key: "annee", label: "Spa ouvert à l'année", suffix: "dont le spa est ouvert à l'année", test: (r) => r.spaYear === true },
      { key: "deux", label: "Pour 2 à 4 personnes", suffix: "pour 2 à 4 personnes", test: (r) => r.capacity >= 2 && r.capacity <= 4 },
      { key: "groupes", label: "Grands groupes (10+)", suffix: "pour 10 personnes ou plus", test: (r) => r.capacity >= LARGE_GROUP_GUESTS },
      { key: "eau", label: "Spa + bord de l'eau", suffix: "au bord de l'eau", test: (r) => r.direct || r.lake },
      { key: "sauna", label: "Spa + sauna", suffix: "et sauna", test: (r) => r.sauna },
      { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", test: (r) => r.dogs },
    ],
  },
};

// « Ouvert à l'année » n'est affiché (intro, chiffre clé, tableau, description) que si l'info est remplie sur au moins
// 30 % des fiches : sinon un « 15 » laisserait croire que les autres spas ferment.
export function yearRoundKnownEnough(stats: ThemeStats): boolean {
  return stats.spa.annee > 0 && stats.spa.anneeConnu >= 0.3 * stats.count;
}

// Même sous-catégories vues par la recherche (/chalets?theme=…&sub=…) : le bouton « Voir les N chalets » d'une page thème
// filtrée mène à une liste du même nombre. Chaque filtre ci-dessus doit avoir son équivalent ici (et inversement).
// or : au moins un de ces motifs d'équipement (JSON de confinement) ; capMin / capMax : voyageurs ; dogs : chiens acceptés.
export interface FilterQuery { reducedMobility?: boolean; contains?: Record<string, string[]>; or?: object[][]; orAlso?: object[][]; regionIn?: string[]; capMin?: number; capMax?: number; dogs?: boolean; eq?: Record<string, string>; gte?: Record<string, number> }
export const THEME_FILTER_QUERY: Record<string, Record<string, FilterQuery>> = {
  // Page « pas cher » : le prix et les promos se filtrent en code (lib/dealsStats.ts, lib/searchListings.ts)
  "pas-cher": {
    moins125: {},
    groupe: {},
    spa: { or: [[{ id: "spa" }]] },
    chiens: { dogs: true },
  },
  "bord-de-l-eau": {
    direct: { or: [[{ id: "bord-eau" }]] },
    lake: { or: [[{ id: "acces-lac" }]] },
    beach: { or: [[{ id: "acces-lac", details: { plage: true } }]] },
    boats: {
      or: [
        [{ id: "acces-lac", details: { locationEmbarcations: true, gratuitPayant: "Gratuit" } }],
        [{ id: "embarcations", details: { gratuitPayant: "Gratuit" } }],
      ],
    },
  },
  "chiens-acceptes": {
    // Base du thème : toujours appliquée à la recherche ?theme=chiens-acceptes
    _base: { dogs: true },
    gratuit: { eq: { dogs_fee_type: "free" } },
    gros: { eq: { dogs_size_limit: "all" } },
    deux: { gte: { dogs_max: 2 } },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    spa: { or: [[{ id: "spa" }]] },
  },
  "accessible-mobilite-reduite": {
    // Base du thème : toujours appliquée à la recherche ?theme=accessible-mobilite-reduite
    _base: { reducedMobility: true },
    plain: { contains: { accessibility_features: ["ground_floor_living"] } },
    douche: { contains: { accessibility_features: ["step_free_shower"] } },
    keroul: { or: [[{ id: "certification-keroul" }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
  },
  teletravail: {
    fibre: { or: [[{ id: "wifi", details: { connexion: "Fibre optique" } }]] },
    // « visio » : comparaison de nombres, appliquée en code (THEME_CODE_FILTERS)
    visio: {},
    piece: { or: [[{ id: "espace-travail", details: { espace: "Pièce fermée" } }]] },
    tarif: { or: [[{ id: "espace-travail", details: { semaine: true } }], [{ id: "espace-travail", details: { mois: true } }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    spa: { or: [[{ id: "spa" }]] },
    chiens: { dogs: true },
  },
  "borne-de-recharge": {
    niveau2: { or: [[{ id: "borne-recharge-vr", details: { niveau: "Niveau 2 (240 V)" } }]] },
    incluse: { or: [[{ id: "borne-recharge-vr", details: { recharge: "Incluse" } }]] },
    tesla: { or: [[{ id: "borne-recharge-vr", details: { connecteur: "Tesla" } }], [{ id: "borne-recharge-vr", details: { connecteur: "Les deux" } }]] },
    eloignee: { regionIn: EV_REMOTE_REGIONS },
    spa: { or: [[{ id: "spa" }]] },
    chiens: { dogs: true },
  },
  "table-de-billard": {
    groupes: { capMin: LARGE_GROUP_GUESTS },
    grands: { capMin: 16 },
    spa: { or: [[{ id: "spa" }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    piscine: { or: [[{ id: "piscine-interieure" }], [{ id: "piscine-exterieure" }]] },
    chiens: { dogs: true },
  },
  "avec-sauna": {
    spa: { or: [[{ id: "spa" }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    // Circuit complet : sauna (le thème) + spa + eau
    circuit: { or: [[{ id: "spa" }]], orAlso: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    deux: { capMin: 2, capMax: 4 },
    groupes: { capMin: LARGE_GROUP_GUESTS },
    chiens: { dogs: true },
  },
  "avec-piscine": {
    interieure: { or: [[{ id: "piscine-interieure" }]] },
    exterieure: { or: [[{ id: "piscine-exterieure" }]] },
    privee: { or: [[{ id: "piscine-interieure", details: { acces: "Privé" } }], [{ id: "piscine-exterieure", details: { acces: "Privé" } }]] },
    groupes: { capMin: LARGE_GROUP_GUESTS },
    spa: { or: [[{ id: "spa" }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    chiens: { dogs: true },
  },
  "groupe-20-personnes": {
    // Base du thème : toujours appliquée à la recherche ?theme=groupe-20-personnes
    _base: { capMin: GROUP_THEME_MIN_CAPACITY },
    grands: { capMin: 30 },
    piscine: { or: [[{ id: "piscine-interieure" }], [{ id: "piscine-exterieure" }]] },
    spa: { or: [[{ id: "spa" }]] },
    billard: { or: [[{ id: "table-billard" }]] },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    chiens: { dogs: true },
  },
  "avec-spa": {
    annee: { or: [[{ id: "spa", details: { disponibleAnnee: true } }]] },
    deux: { capMin: 2, capMax: 4 },
    groupes: { capMin: LARGE_GROUP_GUESTS },
    eau: { or: [[{ id: "bord-eau" }], [{ id: "acces-lac" }]] },
    sauna: { or: [[{ id: "sauna" }]] },
    chiens: { dogs: true },
  },
};

// Badge d'une carte (null = aucun). Spa : l'information utile (places, ouverture à l'année), jamais « Spa · Privé » seul.
export function spaBadge(r: ThemeRow): string | null {
  if (r.spaAccess === "partage") return "Spa partagé";
  if (r.spaPlaces !== null && r.spaYear) return `Spa ${r.spaPlaces} places · à l'année`;
  if (r.spaPlaces !== null) return `Spa ${r.spaPlaces} places`;
  if (r.spaYear) return "Spa à l'année";
  return null;
}

// Badge mobilité réduite : « 7 éléments d'accessibilité sur 9 » (ou « Accessible, détails sur la fiche »)
export function accBadge(r: ThemeRow): string {
  const n = r.accFeatures.length;
  return n === 0 ? "Accessible, détails sur la fiche" : `${n} élément${n > 1 ? "s" : ""} d'accessibilité sur ${ACC_FEATURE_IDS.length}`;
}

// Badge télétravail : la vitesse quand elle existe (« Fibre · 500 Mbps », « 120 Mbps », « Satellite »), sinon le bureau (null = aucun)
export function teleBadge(r: ThemeRow): string | null {
  if (r.net === "fibre") return r.down !== null ? `Fibre · ${r.down} Mbps` : "Fibre";
  if (r.down !== null) return `${r.down} Mbps`;
  if (r.net === "satellite") return "Satellite";
  if (r.wsKind === "piece") return "Bureau fermé";
  if (r.wsKind === "coin") return "Coin bureau";
  return null;
}

// Badge borne : les détails quand ils existent (« Niveau 2 · recharge incluse », « Niveau 2 · J1772 », « Prise 120 V »), sinon « Borne VE »
export function evBadge(r: ThemeRow): string {
  const level = r.evLevel === 1 ? "Prise 120 V" : r.evLevel === 2 ? "Niveau 2" : r.evLevel === 3 ? "Niveau 3" : null;
  const conn = r.evConnector === "j1772" ? "J1772" : r.evConnector === "tesla" ? "Tesla" : r.evConnector === "both" ? "J1772 et Tesla" : null;
  if (r.evFee === "included") return level ? `${level} · recharge incluse` : "Recharge incluse";
  if (level && conn) return `${level} · ${conn}`;
  return level ?? conn ?? "Borne VE";
}

// Badge billard : le plus utile, jamais « Table de billard · Privé » seul (null = aucun)
export function billiardBadge(r: ThemeRow): string | null {
  if (r.games) return "Salle de jeux";
  if (r.spa) return "Billard + spa";
  if (r.pool) return "Billard + piscine";
  if (r.billiardAccess === "partage") return "Billard partagé";
  return null;
}

// Badge sauna : le plus informatif, jamais « Sauna · Privé » seul (null = aucun)
export function saunaBadge(r: ThemeRow): string | null {
  const eau = r.direct || r.lake;
  if (r.spa && eau) return "Sauna, spa et lac";
  if (r.spa) return "Sauna + spa";
  if (eau) return "Sauna au bord de l'eau";
  if (r.saunaAccess === "partage") return "Sauna partagé";
  return null;
}

// Badge piscine : intérieure, extérieure ou les deux (jamais « Piscine · Privée » seul)
export function poolBadge(r: ThemeRow): string | null {
  if (r.poolIndoor && r.poolOutdoor) return "Piscine intérieure et extérieure";
  if (r.poolIndoor) return "Piscine intérieure";
  if (r.poolOutdoor) return "Piscine extérieure";
  return null;
}

export function themeBadge(themeSlug: string, r: ThemeRow): string | null {
  if (themeSlug === "chiens-acceptes") return null;
  if (themeSlug === "groupe-20-personnes") return null; // la capacité est déjà sur la carte
  if (themeSlug === "avec-piscine") return poolBadge(r); // les conditions s'affichent sous la carte
  if (themeSlug === "avec-sauna") return saunaBadge(r);
  if (themeSlug === "table-de-billard") return billiardBadge(r);
  if (themeSlug === "borne-de-recharge") return evBadge(r);
  if (themeSlug === "teletravail") return teleBadge(r);
  if (themeSlug === "accessible-mobilite-reduite") return accBadge(r);
  return themeSlug === "avec-spa" ? spaBadge(r) : accessBadge(r);
}
