import type { Metadata } from "next";
import { getCityGeo } from "@/content/geo/cities";
import { getDealsData } from "@/lib/dealsData";
import type { DealRow } from "@/lib/dealsStats";
import { frInt, fr } from "@/lib/frTypography";
import type { RegionConfig } from "@/lib/regions";
import { slugify } from "@/lib/slugify";
import { SITE_URL } from "@/lib/siteUrl";
import { seoDescription, seoTitle } from "@/lib/seoText";
import { translateStrings } from "@/lib/translateTheme";
import {
  computePlaceStats, formatDrive, isCityIndexed, isRegionIndexed, nearbyRows, nearestOrigin,
  type CityStat, type PlaceStats,
} from "@/lib/placeStats";

// Balises, chemins et temps de route des pages région (/chalets/laurentides) et ville (/chalets/laurentides/mont-tremblant), FR et EN.

export const regionPath = (region: RegionConfig, locale = "fr") => (locale === "en" ? `/en/cabins/${region.slugEn}` : `/chalets/${region.slug}`);
export const cityPath = (region: RegionConfig, citySlug: string, locale = "fr") => `${regionPath(region, locale)}/${citySlug}`;

// « dans les Laurentides », « dans Lanaudière » : la forme « en Lanaudière » du fichier des régions est corrigée, comme sur les pages thème
export const regionPlace = (region: RegionConfig): string => region.locative.replace(/^en Lanaudière/, "dans Lanaudière");

// Temps de route typique d'une région : médiane des villes, pondérée par leur nombre de fiches, depuis l'origine la plus proche
export function typicalDrive(regionSlug: string, cities: CityStat[]): { origin: "Montréal" | "Québec"; minutes: number } | null {
  const pts = cities
    .map((c) => ({ n: nearestOrigin(getCityGeo(regionSlug, c.slug)), w: c.count }))
    .filter((p): p is { n: NonNullable<ReturnType<typeof nearestOrigin>>; w: number } => !!p.n);
  if (pts.length === 0) return null;
  const weight = (o: "Montréal" | "Québec") => pts.filter((p) => p.n.origin === o).reduce((s, p) => s + p.w, 0);
  const origin = weight("Montréal") >= weight("Québec") ? "Montréal" : "Québec";
  const list = pts.filter((p) => p.n.origin === origin).sort((a, b) => a.n.minutes - b.n.minutes);
  const half = list.reduce((s, p) => s + p.w, 0) / 2;
  let acc = 0;
  for (const p of list) {
    acc += p.w;
    if (acc >= half) return { origin, minutes: p.n.minutes };
  }
  return null;
}

const chalets = (n: number) => (n === 1 ? "chalet" : "chalets");
const aroundDrive = (min: number | null, origin: string | null) => (min !== null && origin ? `, à environ ${formatDrive(min)} de ${origin}` : "");

async function localized(locale: string, title: string, description: string): Promise<{ title: string; description: string }> {
  if (locale !== "en") return { title, description };
  const dict = await translateStrings([title, description]);
  return { title: dict.get(title) ?? title, description: dict.get(description) ?? description };
}

export async function buildRegionMetadata(region: RegionConfig, locale = "fr"): Promise<Metadata> {
  const { rows, updatedAt } = await getDealsData();
  const stats = computePlaceStats(rows, region, updatedAt);
  const drive = typicalDrive(region.slug, stats.byCity);
  const place = regionPlace(region);
  const titleFr = fr(`Location de chalet ${region.headingName ? `· ${region.headingName}` : place}${stats.count > 0 ? ` · ${stats.count} ${chalets(stats.count)}` : ""}`);
  const from = stats.prixMin !== null ? `, dès ${frInt(stats.prixMin)} $/nuit` : "";
  const descFr = fr(
    stats.count > 0
      ? `${stats.count} ${chalets(stats.count)} à louer ${place}${from}${aroundDrive(drive?.minutes ?? null, drive?.origin ?? null)}. Spa, bord de l'eau, chiens acceptés : écrivez directement au propriétaire, sans frais de service.`
      : `Chalets à louer ${place} : écrivez directement aux propriétaires, sans frais de service.`
  );
  const { title, description } = await localized(locale, titleFr, descFr);
  const en = locale === "en";
  const indexed = isRegionIndexed(rows, region);
  const url = `${SITE_URL}${regionPath(region, locale)}`;
  const t = seoTitle(title);
  return {
    title: t.meta,
    description: seoDescription(description),
    ...(indexed ? {} : { robots: { index: false, follow: true } }),
    alternates: {
      canonical: regionPath(region, locale),
      languages: { fr: regionPath(region, "fr"), en: regionPath(region, "en"), "x-default": regionPath(region, "fr") },
    },
    openGraph: { title: t.og, description: seoDescription(description), url, siteName: "Kabanalouer", locale: en ? "en_CA" : "fr_CA", type: "website", images: [{ url: region.heroImage, width: 1920, height: 1080 }] },
    twitter: { card: "summary_large_image", title: t.og, description: seoDescription(description), images: [region.heroImage] },
  };
}

export interface CityContext {
  rows: DealRow[];
  updatedAt: string;
  stats: PlaceStats;
  nearby: ReturnType<typeof nearbyRows>;
}

export async function loadCityContext(region: RegionConfig, cityName: string): Promise<CityContext> {
  const { rows, updatedAt } = await getDealsData();
  return { rows, updatedAt, stats: computePlaceStats(rows, region, updatedAt, cityName), nearby: nearbyRows(rows, region, cityName) };
}

export async function buildCityMetadata(region: RegionConfig, cityName: string, locale = "fr"): Promise<Metadata> {
  const ctx = await loadCityContext(region, cityName);
  const { rows, stats, nearby } = ctx;
  const geo = getCityGeo(region.slug, slugify(cityName));
  const origin = nearestOrigin(geo);
  const prices = [...rows.filter((r) => r.region === region.dbValue && r.city === cityName), ...nearby.map((n) => n.row)].filter((r) => !r.priceOnRequest && r.price > 0).map((r) => r.price);
  const from = prices.length ? `, dès ${frInt(Math.min(...prices))} $/nuit` : "";
  const titleFr = fr(`Location de chalet à ${cityName} · ${stats.count} ${chalets(stats.count)}${nearby.length > 0 ? ` + ${nearby.length} autour` : ""}`);
  const descFr = fr(
    `${stats.count} ${chalets(stats.count)} à louer à ${cityName}${nearby.length > 0 ? ` et ${nearby.length} dans les environs` : ""}${from}${aroundDrive(origin?.minutes ?? null, origin?.origin ?? null)}. Écrivez directement au propriétaire, sans frais de service.`
  );
  const { title, description } = await localized(locale, titleFr, descFr);
  const en = locale === "en";
  const indexed = isCityIndexed(rows, region, cityName);
  const citySlug = slugify(cityName);
  const canonicalPath = indexed ? cityPath(region, citySlug, locale) : regionPath(region, locale);
  const url = `${SITE_URL}${canonicalPath}`;
  const t = seoTitle(title);
  return {
    title: t.meta,
    description: seoDescription(description),
    ...(indexed ? {} : { robots: { index: false, follow: true } }),
    alternates: {
      canonical: canonicalPath,
      languages: { fr: cityPath(region, citySlug, "fr"), en: cityPath(region, citySlug, "en"), "x-default": cityPath(region, citySlug, "fr") },
    },
    openGraph: { title: t.og, description: seoDescription(description), url, siteName: "Kabanalouer", locale: en ? "en_CA" : "fr_CA", type: "website", images: [{ url: region.heroImage, width: 1920, height: 1080 }] },
    twitter: { card: "summary_large_image", title: t.og, description: seoDescription(description), images: [region.heroImage] },
  };
}
