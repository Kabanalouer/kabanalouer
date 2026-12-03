import type { DealRow } from "@/lib/dealsStats";
import { REGIONS, type RegionConfig } from "@/lib/regions";
import { computePlaceStats, formatDrive, type PlaceStats } from "@/lib/placeStats";
import { typicalDrive } from "@/lib/placeRouting";

// Page d'index des régions (/regions) : calculs purs sur les fiches publiées (même source que les pages région : lib/dealsData.ts
// puis lib/placeStats.ts), donc mêmes chiffres. Une région sans fiche n'apparaît jamais ; elle reste accessible par son adresse (noindex).

export const BIG_CARD_MIN = 8; // au moins 8 fiches : grande carte avec photo ; de 1 à 7 : petite carte texte

export type GroupKey = "montreal" | "quebec" | "loin";
export const GROUPS: { key: GroupKey; slugs: string[] }[] = [
  { key: "montreal", slugs: ["laurentides", "lanaudiere", "cantons-de-lest", "outaouais", "monteregie"] },
  { key: "quebec", slugs: ["capitale-nationale", "charlevoix", "mauricie", "chaudiere-appalaches", "centre-du-quebec"] },
  { key: "loin", slugs: ["gaspesie", "saguenay-lac-saint-jean", "bas-saint-laurent", "cote-nord", "abitibi-temiscamingue"] },
];

export interface RegionEntry {
  region: RegionConfig;
  stats: PlaceStats;
  count: number;
  prixMin: number | null;
  // Les 3 villes qui ont le plus de fiches
  topCities: string[];
}

export interface RegionsIndex {
  total: number;
  nbRegions: number;
  prixMin: number | null;
  top3: RegionEntry[];
  top3Share: number;
  groups: { key: GroupKey; entries: RegionEntry[]; driveMin: number | null; driveMax: number | null }[];
  others: RegionEntry[];
}

export function buildRegionsIndex(rows: DealRow[], updatedAt: string): RegionsIndex {
  const all: RegionEntry[] = REGIONS.map((region) => {
    const stats = computePlaceStats(rows, region, updatedAt);
    return { region, stats, count: stats.count, prixMin: stats.prixMin, topCities: stats.byCity.slice(0, 3).map((c) => c.city) };
  })
    .filter((e) => e.count > 0)
    .sort((a, b) => b.count - a.count || a.region.name.localeCompare(b.region.name, "fr"));

  const total = all.reduce((s, e) => s + e.count, 0);
  const prices = all.map((e) => e.prixMin).filter((p): p is number => p !== null);
  const top3 = all.slice(0, 3);
  const big = all.filter((e) => e.count >= BIG_CARD_MIN);

  const groups = GROUPS.map((g) => {
    // Une région de 8 fiches ou plus sans groupe connu rejoint « Plus loin »
    const entries = big.filter((e) => g.slugs.includes(e.region.slug) || (g.key === "loin" && !GROUPS.some((x) => x.slugs.includes(e.region.slug))));
    const origin = g.key === "quebec" ? "Québec" : "Montréal";
    const minutes = entries
      .map((e) => typicalDrive(e.region.slug, e.stats.byCity))
      .filter((d): d is NonNullable<typeof d> => !!d && d.origin === origin)
      .map((d) => d.minutes);
    const useDrive = g.key !== "loin" && minutes.length > 0;
    return { key: g.key, entries, driveMin: useDrive ? Math.min(...minutes) : null, driveMax: useDrive ? Math.max(...minutes) : null };
  }).filter((g) => g.entries.length > 0);

  return {
    total,
    nbRegions: all.length,
    prixMin: prices.length ? Math.min(...prices) : null,
    top3,
    top3Share: total > 0 ? top3.reduce((s, e) => s + e.count, 0) / total : 0,
    groups,
    others: all.filter((e) => e.count < BIG_CARD_MIN),
  };
}

// Part en fraction lisible : « la moitié », « les deux tiers », « les trois quarts »… avec « près de » ou « plus de » quand
// la part réelle s'en écarte de plus de 2 points. Retourne la forme prête à insérer (« plus des deux tiers »).
const FRACTIONS = [
  { v: 1 / 3, fr: "le tiers", frDe: "du tiers", en: "a third" },
  { v: 1 / 2, fr: "la moitié", frDe: "de la moitié", en: "half" },
  { v: 2 / 3, fr: "les deux tiers", frDe: "des deux tiers", en: "two thirds" },
  { v: 3 / 4, fr: "les trois quarts", frDe: "des trois quarts", en: "three quarters" },
  { v: 4 / 5, fr: "les quatre cinquièmes", frDe: "des quatre cinquièmes", en: "four fifths" },
];

export function shareWords(share: number, lang: "fr" | "en"): string {
  const nearest = FRACTIONS.reduce((best, f) => (Math.abs(f.v - share) < Math.abs(best.v - share) ? f : best));
  const diff = share - nearest.v;
  if (lang === "en") return Math.abs(diff) <= 0.02 ? nearest.en : diff > 0 ? `more than ${nearest.en}` : `nearly ${nearest.en}`;
  if (Math.abs(diff) <= 0.02) return nearest.fr;
  return diff > 0 ? `plus ${nearest.frDe}` : `près ${nearest.frDe}`;
}

// Sous-titre d'un groupe : « À environ 1 h 15 à 2 h 30 de route » (temps typiques des régions du groupe, indicatifs)
export function driveLabel(min: number | null, max: number | null, lang: "fr" | "en"): string | null {
  if (min === null || max === null) return null;
  const a = formatDrive(min);
  const b = formatDrive(max);
  if (lang === "en") {
    const hm = (s: string) => s.replace(/^(\d+) h (\d+)$/, "$1 h $2 min");
    return a === b ? `About ${hm(a)} by road` : `About ${hm(a)} to ${hm(b)} by road`;
  }
  return a === b ? `À environ ${a} de route` : `À environ ${a} à ${b} de route`;
}
