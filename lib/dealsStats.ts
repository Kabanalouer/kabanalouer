import { getRegionByDbValue } from "@/lib/regions";
import { promoFamily, type PromoDisplay, type PromoFamily } from "@/lib/promoLabel";
import { MAX_PER_OWNER, GRID_SIZE, MIN_LISTINGS_CHIP, type ThemeRow } from "@/lib/themeStats";

// Page « chalets pas chers » (/chalets/pas-cher) : calculs purs sur les fiches publiées et leurs promos visibles.
// Deux listes : les chalets les moins chers (prix affiché seulement) et les promos en cours. Aucune donnée inventée.

// Un chalet est « à petit prix » s'il coûte au plus ce montant par nuit, OU au plus ce montant par personne et par nuit
// (les grands chalets économiques pour les groupes). Choix de Simon, 2026-11-29.
export const DEALS_NIGHT_MAX = 150;
export const DEALS_PERSON_MAX = 35;
// Pastille « Moins de 125 $/nuit » et « Pour un groupe » (au moins 6 voyageurs et un prix par personne sous le seuil)
export const DEALS_CHEAP_NIGHT = 125;
export const DEALS_GROUP_MIN_CAPACITY = 6;
// Une page région est indexée avec au moins 3 chalets à petit prix de 2 exploitants différents
export const DEALS_MIN_REGION_LISTINGS = 3;
export const DEALS_MIN_REGION_OWNERS = 2;
// Les promos affichées sous la grille (cartes d'offre et promos uniques)
export const DEALS_MAX_OFFERS = 12;

export interface DealRow extends ThemeRow {
  // Nom du site ou de l'exploitant tel qu'écrit (ownerKey est en minuscules et peut être un courriel : jamais affiché)
  ownerLabel: string | null;
  promo: PromoDisplay | null;
}

export type DealsFilterKey = "moins125" | "groupe" | "promo" | "nuit-gratuite" | "derniere-minute" | "spa" | "chiens";

export const hasPrice = (r: Pick<ThemeRow, "price" | "priceOnRequest">) => !r.priceOnRequest && Number.isFinite(r.price) && r.price > 0;
export const perPerson = (r: Pick<ThemeRow, "price" | "priceOnRequest" | "capacity">): number | null =>
  hasPrice(r) && r.capacity > 0 ? r.price / r.capacity : null;
export const isAffordable = (r: Pick<ThemeRow, "price" | "priceOnRequest" | "capacity">) => {
  if (!hasPrice(r)) return false;
  const pp = perPerson(r);
  return r.price <= DEALS_NIGHT_MAX || (pp !== null && pp <= DEALS_PERSON_MAX);
};
export const isCheapNight = (r: Pick<ThemeRow, "price" | "priceOnRequest">) => hasPrice(r) && r.price <= DEALS_CHEAP_NIGHT;
export const isGroupDeal = (r: Pick<ThemeRow, "price" | "priceOnRequest" | "capacity">) => {
  const pp = perPerson(r);
  return pp !== null && pp <= DEALS_PERSON_MAX && r.capacity >= DEALS_GROUP_MIN_CAPACITY;
};

const familyOf = (r: DealRow): PromoFamily | null => (r.promo ? promoFamily(r.promo.type) : null);

// Pastilles : « kind » dit dans quelle liste la pastille filtre (prix = grille des moins chers, promo = section des promos)
export const DEALS_FILTERS: { key: DealsFilterKey; label: string; suffix: string; kind: "price" | "promo"; test: (r: DealRow) => boolean }[] = [
  { key: "moins125", label: "Moins de 125 $/nuit", suffix: "à moins de 125 $ la nuit", kind: "price", test: (r) => isCheapNight(r) },
  { key: "groupe", label: "Pour un groupe", suffix: "pour un groupe", kind: "price", test: (r) => isGroupDeal(r) },
  { key: "promo", label: "En promo", suffix: "en promo", kind: "promo", test: (r) => !!r.promo },
  { key: "nuit-gratuite", label: "Nuit gratuite", suffix: "avec une nuit gratuite", kind: "promo", test: (r) => familyOf(r) === "nuit-gratuite" },
  { key: "derniere-minute", label: "Dernière minute", suffix: "en dernière minute", kind: "promo", test: (r) => familyOf(r) === "derniere-minute" },
  { key: "spa", label: "Avec spa", suffix: "avec spa", kind: "price", test: (r) => r.spa },
  { key: "chiens", label: "Chiens acceptés", suffix: "qui acceptent les chiens", kind: "price", test: (r) => r.dogs },
];
export { MIN_LISTINGS_CHIP };

export const median = (values: number[]): number | null => {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

const ownerCount = (rows: ThemeRow[]) => new Set(rows.map((r) => r.ownerKey)).size;

// Tri des fiches « moins chères » : prix par nuit croissant, puis par personne, puis l'ordre habituel (score, récence)
export function sortByPrice<T extends ThemeRow>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.price - b.price || (perPerson(a) ?? 1e9) - (perPerson(b) ?? 1e9) || a.rank - b.rank || b.score - a.score || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
}

// Au plus 2 fiches par exploitant dans la grille (24 au plus)
export function pickCheapest<T extends ThemeRow>(rows: T[], limit = GRID_SIZE, perOwner = MAX_PER_OWNER): T[] {
  const picked: T[] = [];
  const left: T[] = [];
  const taken = new Map<string, number>();
  for (const r of sortByPrice(rows)) {
    const n = taken.get(r.ownerKey) ?? 0;
    if (picked.length < limit && n < perOwner) {
      picked.push(r);
      taken.set(r.ownerKey, n + 1);
    } else left.push(r);
  }
  // Pas de complément : au plus 2 fiches par exploitant dans la grille, même si elle compte moins de 24 fiches (choix de Simon)
  void left;
  return picked;
}

// ── Promos ──────────────────────────────────────────────────────────────────────────────────────────────────────
export interface DealOffer {
  key: string;
  // Plusieurs chalets d'un même exploitant avec la même promo = une seule carte d'offre ; un chalet seul = sa carte habituelle
  rows: DealRow[];
  promo: PromoDisplay;
  // Début le plus tôt et fin de la période (null = pas de date : dernière minute)
  start: string | null;
  end: string | null;
}

// Même exploitant + même type + mêmes conditions + même date de fin = une offre. Le début peut varier d'un chalet à l'autre
// (la promo commence quand le propriétaire l'a créée) : l'offre affiche le début le plus tôt. Pour une nuit gratuite, la
// valeur (0 ou 1 nuit payée) fait partie des conditions.
export function groupOffers(rows: DealRow[]): DealOffer[] {
  const groups = new Map<string, DealOffer>();
  for (const r of rows) {
    const p = r.promo;
    if (!p) continue;
    const key = [r.ownerKey, p.type, p.value, p.min_nights ?? "", p.days_before ?? "", p.end_date ?? "", p.date_basis].join("|");
    const g = groups.get(key);
    if (g) {
      g.rows.push(r);
      if (p.start_date && (!g.start || p.start_date < g.start)) g.start = p.start_date;
    } else groups.set(key, { key, rows: [r], promo: p, start: p.start_date, end: p.end_date });
  }
  // Date de fin la plus proche d'abord ; les promos sans date (dernière minute) à la fin
  return [...groups.values()].sort((a, b) => (a.end ?? "9999").localeCompare(b.end ?? "9999") || b.rows.length - a.rows.length || a.key.localeCompare(b.key));
}

// ── Statistiques ────────────────────────────────────────────────────────────────────────────────────────────────
export interface DealsRegionStat { region: string; count: number; owners: number; priceFrom: number; priceMedian: number | null }
export interface DealsCityStat { region: string; city: string; count: number; priceFrom: number }

export interface DealsStats {
  nAbordables: number;
  prixMin: number | null;
  prixMedianAbordables: number | null;
  prixParPersMin: number | null;
  prixParPersMedian: number | null;
  nPromos: number;
  nPromosParType: { rabais: number; nuitGratuite: number; derniereMinute: number };
  nExploitantsPromo: number;
  byRegion: DealsRegionStat[];
  byCity: DealsCityStat[];
  updatedAt: string;
}

export function computeDealsStats(allRows: DealRow[], updatedAt: string, regionDb?: string): DealsStats {
  const rows = regionDb ? allRows.filter((r) => r.region === regionDb) : allRows;
  const priced = rows.filter(hasPrice);
  const abordables = priced.filter(isAffordable);
  const promos = rows.filter((r) => r.promo);
  const pps = priced.map((r) => perPerson(r)).filter((v): v is number => v !== null);
  const fam = (f: PromoFamily) => promos.filter((r) => familyOf(r) === f).length;

  const regionsMap = new Map<string, DealRow[]>();
  for (const r of allRows.filter(isAffordable)) regionsMap.set(r.region, [...(regionsMap.get(r.region) ?? []), r]);
  const byRegion: DealsRegionStat[] = [...regionsMap.entries()]
    .map(([region, rs]) => ({ region, count: rs.length, owners: ownerCount(rs), priceFrom: Math.min(...rs.map((r) => r.price)), priceMedian: median(rs.map((r) => r.price)) }))
    .sort((a, b) => b.count - a.count || a.priceFrom - b.priceFrom);

  const citiesMap = new Map<string, DealRow[]>();
  for (const r of abordables) if (r.city) citiesMap.set(`${r.region}|${r.city}`, [...(citiesMap.get(`${r.region}|${r.city}`) ?? []), r]);
  const byCity: DealsCityStat[] = [...citiesMap.entries()]
    .map(([k, rs]) => ({ region: k.split("|")[0], city: rs[0].city as string, count: rs.length, priceFrom: Math.min(...rs.map((r) => r.price)) }))
    .sort((a, b) => a.priceFrom - b.priceFrom || b.count - a.count || a.city.localeCompare(b.city));

  return {
    nAbordables: abordables.length,
    prixMin: priced.length ? Math.min(...priced.map((r) => r.price)) : null,
    prixMedianAbordables: median(abordables.map((r) => r.price)),
    prixParPersMin: pps.length ? Math.min(...pps) : null,
    prixParPersMedian: median(pps),
    nPromos: promos.length,
    nPromosParType: { rabais: fam("rabais"), nuitGratuite: fam("nuit-gratuite"), derniereMinute: fam("derniere-minute") },
    nExploitantsPromo: ownerCount(promos),
    byRegion,
    byCity,
    updatedAt,
  };
}

// Page région indexée : au moins 3 chalets à petit prix de 2 exploitants différents (sinon noindex + canonical vers la page nationale)
export function isDealsRegionIndexed(rows: DealRow[], regionDb: string): boolean {
  const rs = rows.filter((r) => r.region === regionDb && isAffordable(r));
  return rs.length >= DEALS_MIN_REGION_LISTINGS && ownerCount(rs) >= DEALS_MIN_REGION_OWNERS;
}

export const dealsRegionName = (db: string) => getRegionByDbValue(db)?.name ?? db;

// Pour la recherche (/chalets?theme=pas-cher&sub=…) : même règle que la page, appliquée sur une ligne de la base
export function dealsRowMatches(row: { price_low?: unknown; price_on_request?: unknown; capacity?: unknown }, sub: string | undefined): boolean {
  const r = { price: Number(row.price_low), priceOnRequest: !!row.price_on_request, capacity: Number(row.capacity) };
  if (!isAffordable(r)) return false;
  if (sub === "moins125") return isCheapNight(r);
  if (sub === "groupe") return isGroupDeal(r);
  return true;
}
export const DEALS_PROMO_SUBS = ["promo", "nuit-gratuite", "derniere-minute"] as const;
export const DEALS_SITE_SUB_PREFIX = "promo-site:";
