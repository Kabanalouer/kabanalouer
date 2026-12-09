import { CITIES, getCityGeo, type CityGeo } from "@/content/geo/cities";
import { SECTORS, sectorOfCity, type SectorDef } from "@/content/geo/sectors";
import { getRegionByDbValue, type RegionConfig } from "@/lib/regions";
import { slugify } from "@/lib/slugify";
import { GROUP_THEME_MIN_CAPACITY, teleMatches } from "@/lib/themeStats";
import { hasPrice, median, type DealRow } from "@/lib/dealsStats";

// Pages région et ville : calculs purs sur les fiches publiées (lib/dealsData.ts les lit avec leurs promos, cache 1 h).
// Aucune donnée inventée : tout vient des fiches et de content/geo/*. Les temps de route sont indicatifs (OSRM, arrondis à 15 min).

export const NEARBY_RADIUS_KM = 20;
// Région indexée : au moins 5 fiches ET 2 exploitants. Ville : voir isCityIndexed.
export const MIN_REGION_LISTINGS = 5;
export const MIN_REGION_OWNERS = 2;
export const MIN_CITY_LISTINGS = 5;
export const MIN_CITY_OWNERS = 2;
export const DEST_MIN_LISTINGS = 8;
export const DEST_MIN_OWNERS = 3;
export const MIN_SECTOR_LISTINGS = 3;
export const MIN_TABLE_CITY_LISTINGS = 3;
export const MIN_THEME_CHIP = 5;
export const GRID = 24;
export const PER_OWNER = 2;

export type ThemeKey = "spa" | "eau" | "chiens" | "sauna" | "billard" | "borne" | "tele" | "accessible" | "piscine" | "groupe" | "promo";

// Thèmes : pastille, page thème (lien et recherche) et test sur une fiche
export const PLACE_THEMES: { key: ThemeKey; slug: string; label: string; test: (r: DealRow) => boolean }[] = [
  { key: "spa", slug: "avec-spa", label: "Avec spa", test: (r) => r.spa },
  { key: "eau", slug: "bord-de-l-eau", label: "Au bord de l'eau", test: (r) => r.direct || r.lake },
  { key: "chiens", slug: "chiens-acceptes", label: "Chiens acceptés", test: (r) => r.dogs },
  { key: "sauna", slug: "avec-sauna", label: "Avec sauna", test: (r) => r.sauna },
  { key: "billard", slug: "table-de-billard", label: "Table de billard", test: (r) => r.billiard },
  { key: "borne", slug: "borne-de-recharge", label: "Borne de recharge", test: (r) => r.ev },
  { key: "tele", slug: "teletravail", label: "Télétravail", test: (r) => teleMatches(r) },
  { key: "accessible", slug: "accessible-mobilite-reduite", label: "Mobilité réduite", test: (r) => r.acc },
  { key: "piscine", slug: "avec-piscine", label: "Avec piscine", test: (r) => r.pool },
  { key: "groupe", slug: "groupe-20-personnes", label: "Groupe 20+", test: (r) => r.capacity >= GROUP_THEME_MIN_CAPACITY },
  { key: "promo", slug: "pas-cher", label: "En promo", test: (r) => !!r.promo },
];

export const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): number => {
  const rad = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(x));
};

export const ownerCount = (rows: DealRow[]) => new Set(rows.map((r) => r.ownerKey)).size;

const percentile = (values: number[], p: number): number | null => {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)));
  return s[i];
};

// Le centre d'une ville : table content/geo/cities.ts, sinon le centre de ses fiches (jamais inventé)
export function cityCenter(regionSlug: string, cityName: string, rows: DealRow[]): { lat: number; lng: number } | null {
  const geo = getCityGeo(regionSlug, slugify(cityName));
  if (geo) return { lat: geo.lat, lng: geo.lng };
  const pts = rows.filter((r) => r.lat !== null && r.lng !== null);
  if (pts.length === 0) return null;
  return { lat: pts.reduce((s, r) => s + (r.lat as number), 0) / pts.length, lng: pts.reduce((s, r) => s + (r.lng as number), 0) / pts.length };
}

export interface NearbyRow { row: DealRow; km: number }

// Fiches à moins de 20 km du centre de la ville, hors ville (toutes régions confondues : la distance seule compte)
export function nearbyRows(allRows: DealRow[], region: RegionConfig, cityName: string, radius = NEARBY_RADIUS_KM): NearbyRow[] {
  const inCity = allRows.filter((r) => r.region === region.dbValue && r.city === cityName);
  const center = cityCenter(region.slug, cityName, inCity);
  if (!center) return [];
  return allRows
    .filter((r) => !(r.region === region.dbValue && r.city === cityName) && r.lat !== null && r.lng !== null)
    .map((row) => ({ row, km: km(center, { lat: row.lat as number, lng: row.lng as number }) }))
    .filter((n) => n.km <= radius)
    .sort((a, b) => a.km - b.km || a.row.id.localeCompare(b.row.id));
}

export interface CityStat { city: string; slug: string; count: number; owners: number; priceFrom: number | null; spa: number; eau: number }
export interface SectorStat { sector: SectorDef; cities: CityStat[]; count: number; priceFrom: number | null }

export interface PlaceStats {
  count: number;
  nExploitants: number;
  prixMin: number | null;
  prixMedian: number | null;
  prixP10: number | null;
  prixP90: number | null;
  nAvecPrix: number;
  capaciteMin: number | null;
  capaciteMax: number | null;
  nGroupes: number;
  nDeux: number;
  themes: Record<ThemeKey, number>;
  byCity: CityStat[];
  bySector: SectorStat[];
  updatedAt: string;
}

export function computePlaceStats(allRows: DealRow[], region: RegionConfig, updatedAt: string, cityName?: string): PlaceStats {
  const rows = allRows.filter((r) => r.region === region.dbValue && (!cityName || r.city === cityName));
  const priced = rows.filter(hasPrice);
  const prices = priced.map((r) => r.price);
  const caps = rows.map((r) => r.capacity).filter((c) => Number.isFinite(c) && c > 0);
  const themes = Object.fromEntries(PLACE_THEMES.map((t) => [t.key, rows.filter(t.test).length])) as Record<ThemeKey, number>;

  const cityMap = new Map<string, DealRow[]>();
  for (const r of allRows.filter((x) => x.region === region.dbValue && x.city)) cityMap.set(r.city as string, [...(cityMap.get(r.city as string) ?? []), r]);
  const byCity: CityStat[] = [...cityMap.entries()]
    .map(([city, rs]) => {
      const p = rs.filter(hasPrice).map((r) => r.price);
      return { city, slug: slugify(city), count: rs.length, owners: ownerCount(rs), priceFrom: p.length ? Math.min(...p) : null, spa: rs.filter((r) => r.spa).length, eau: rs.filter((r) => r.direct || r.lake).length };
    })
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, "fr"));

  const sectors = SECTORS[region.slug] ?? [];
  const bySector: SectorStat[] = sectors
    .map((sector) => {
      const cities = byCity.filter((c) => sectorOfCity(region.slug, c.city)?.slug === sector.slug);
      const count = cities.reduce((s, c) => s + c.count, 0);
      const from = cities.map((c) => c.priceFrom).filter((v): v is number => v !== null);
      return { sector, cities, count, priceFrom: from.length ? Math.min(...from) : null };
    })
    .filter((s) => s.count >= MIN_SECTOR_LISTINGS)
    .sort((a, b) => b.count - a.count);

  return {
    count: rows.length,
    nExploitants: ownerCount(rows),
    prixMin: prices.length ? Math.min(...prices) : null,
    prixMedian: median(prices),
    prixP10: percentile(prices, 0.1),
    prixP90: percentile(prices, 0.9),
    nAvecPrix: priced.length,
    capaciteMin: caps.length ? Math.min(...caps) : null,
    capaciteMax: caps.length ? Math.max(...caps) : null,
    nGroupes: rows.filter((r) => r.capacity >= 10).length,
    nDeux: rows.filter((r) => r.capacity > 0 && r.capacity <= 4).length,
    themes,
    byCity,
    bySector,
    updatedAt,
  };
}

// Grille : 2 fiches par exploitant au plus, dans l'ordre habituel du site (revendiquées, score, récence)
export function pickGrid(rows: DealRow[], limit = GRID, perOwner = PER_OWNER): DealRow[] {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank || b.score - a.score || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  const taken = new Map<string, number>();
  const picked: DealRow[] = [];
  for (const r of sorted) {
    const n = taken.get(r.ownerKey) ?? 0;
    if (picked.length < limit && n < perOwner) {
      picked.push(r);
      taken.set(r.ownerKey, n + 1);
    }
  }
  return picked;
}

// ── Indexation ────────────────────────────────────────────────────────────────────────────────────────────────────
export function isRegionIndexed(allRows: DealRow[], region: RegionConfig): boolean {
  const rs = allRows.filter((r) => r.region === region.dbValue);
  return rs.length >= MIN_REGION_LISTINGS && ownerCount(rs) >= MIN_REGION_OWNERS;
}

export function isCityIndexed(allRows: DealRow[], region: RegionConfig, cityName: string): boolean {
  const inCity = allRows.filter((r) => r.region === region.dbValue && r.city === cityName);
  if (inCity.length === 0) return false;
  if (inCity.length >= MIN_CITY_LISTINGS && ownerCount(inCity) >= MIN_CITY_OWNERS) return true;
  const geo = getCityGeo(region.slug, slugify(cityName));
  if (!geo?.isDestination) return false;
  const around = [...inCity, ...nearbyRows(allRows, region, cityName).map((n) => n.row)];
  return around.length >= DEST_MIN_LISTINGS && ownerCount(around) >= DEST_MIN_OWNERS;
}

export interface IndexedCity { region: RegionConfig; city: string; slug: string; count: number }
export function indexedCities(allRows: DealRow[]): IndexedCity[] {
  const seen = new Set<string>();
  const out: IndexedCity[] = [];
  for (const r of allRows) {
    if (!r.city) continue;
    const region = getRegionByDbValue(r.region);
    if (!region) continue;
    const key = `${region.slug}|${r.city}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (isCityIndexed(allRows, region, r.city)) out.push({ region, city: r.city, slug: slugify(r.city), count: allRows.filter((x) => x.region === r.region && x.city === r.city).length });
  }
  return out;
}

// ── Temps de route (indicatifs) ───────────────────────────────────────────────────────────────────────────────────
export function formatDrive(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
}

// Origine la plus proche (Montréal ou Québec) pour une ville ; null si aucun temps n'est connu
export function nearestOrigin(geo: CityGeo | undefined): { origin: "Montréal" | "Québec"; minutes: number } | null {
  if (!geo) return null;
  const m = geo.driveFromMontreal;
  const q = geo.driveFromQuebec;
  if (m === null && q === null) return null;
  if (q === null || (m !== null && m <= q)) return { origin: "Montréal", minutes: m as number };
  return { origin: "Québec", minutes: q };
}

// Fourchette pour un ensemble de villes, depuis l'origine la plus proche de la majorité
export function driveRange(cities: { regionSlug: string; slug: string }[]): { origin: "Montréal" | "Québec"; min: number; max: number } | null {
  const geos = cities.map((c) => getCityGeo(c.regionSlug, c.slug)).filter((g): g is CityGeo => !!g);
  const near = geos.map((g) => nearestOrigin(g)).filter((n): n is NonNullable<ReturnType<typeof nearestOrigin>> => !!n);
  if (near.length === 0) return null;
  const montreal = near.filter((n) => n.origin === "Montréal").length;
  const origin = montreal >= near.length - montreal ? "Montréal" : "Québec";
  const times = near.filter((n) => n.origin === origin).map((n) => n.minutes);
  return { origin, min: Math.min(...times), max: Math.max(...times) };
}

export { CITIES };
