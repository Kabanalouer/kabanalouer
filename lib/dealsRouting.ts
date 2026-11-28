import type { Metadata } from "next";
import { REGIONS, getRegionBySlug, type RegionConfig } from "@/lib/regions";
import { DEALS_SLUG_EN, DEALS_SLUG_FR } from "@/lib/promoLabel";
import { getDealsData } from "@/lib/dealsData";
import { computeDealsStats, isDealsRegionIndexed, type DealRow, type DealsStats } from "@/lib/dealsStats";
import { translateStrings } from "@/lib/translateTheme";
import { seoDescription, seoTitle } from "@/lib/seoText";
import { themeImage } from "@/lib/themeImages";
import { fr, frInt } from "@/lib/frTypography";
import { SITE_URL } from "@/lib/siteUrl";

// Routage et balises de la page /chalets/pas-cher[/région] (FR) et /en/cabins/deals[/région] (EN).

export interface DealsScope {
  region?: RegionConfig;
  rows: DealRow[];
  stats: DealsStats;
  national: DealsStats;
}

export const dealsPath = (region: RegionConfig | undefined, locale = "fr"): string => {
  const en = locale === "en";
  const base = en ? `/en/cabins/${DEALS_SLUG_EN}` : `/chalets/${DEALS_SLUG_FR}`;
  return region ? `${base}/${en ? region.slugEn : region.slug}` : base;
};

// « dans les Laurentides », « dans Lanaudière » (la forme « en Lanaudière » du fichier des régions est corrigée, comme sur les autres pages thème)
export const dealsPlace = (region?: RegionConfig): string =>
  region ? region.locative.replace(/^en Lanaudière/, "dans Lanaudière") : "au Québec";

export async function resolveDealsTarget(segments: string[], locale = "fr"): Promise<DealsScope | "not-found" | null> {
  const en = locale === "en";
  if (segments[0] !== (en ? DEALS_SLUG_EN : DEALS_SLUG_FR)) return null;
  if (segments.length > 2) return "not-found";
  const { rows, updatedAt } = await getDealsData();
  const national = computeDealsStats(rows, updatedAt);
  if (segments.length === 1) return { rows, stats: national, national };
  const region = en ? REGIONS.find((r) => r.slugEn === segments[1]) : getRegionBySlug(segments[1]);
  if (!region) return "not-found";
  const stats = computeDealsStats(rows, updatedAt, region.dbValue);
  // Une région sans aucun chalet à petit prix ni promo : 404 (jamais une page vide)
  if (stats.nAbordables === 0 && stats.nPromos === 0) return "not-found";
  return { region, rows, stats, national };
}

export function indexingOfDeals(scope: DealsScope, locale = "fr"): { index: boolean; canonicalPath: string } {
  const { region, rows, stats } = scope;
  if (!region) return { index: stats.nAbordables >= 3, canonicalPath: dealsPath(undefined, locale) };
  if (isDealsRegionIndexed(rows, region.dbValue)) return { index: true, canonicalPath: dealsPath(region, locale) };
  return { index: false, canonicalPath: dealsPath(undefined, locale) };
}

const chalets = (n: number) => (n === 1 ? "chalet" : "chalets");

export async function buildDealsMetadata(scope: DealsScope, locale = "fr"): Promise<Metadata> {
  const { region, stats } = scope;
  const place = dealsPlace(region);
  const from = stats.prixMin !== null ? ` · dès ${frInt(stats.prixMin)} $/nuit` : "";
  const titleFr = fr(`${region ? "Chalet pas cher" : "Location de chalet pas cher"} ${place}${from}`);
  const promos = stats.nPromos > 0 ? `, et ${stats.nPromos} ${chalets(stats.nPromos)} en promo en ce moment` : "";
  const descriptionFr = fr(
    `${stats.nAbordables} ${chalets(stats.nAbordables)} à louer à petit prix ${place}${stats.prixMin !== null ? `, dès ${frInt(stats.prixMin)} $/nuit` : ""}${promos}. Écrivez directement au propriétaire : aucuns frais de service.`
  );
  const en = locale === "en";
  let title = titleFr;
  let description = descriptionFr;
  if (en) {
    const dict = await translateStrings([titleFr, descriptionFr]);
    title = dict.get(titleFr) ?? titleFr;
    description = dict.get(descriptionFr) ?? descriptionFr;
  }
  const { index, canonicalPath } = indexingOfDeals(scope, locale);
  const url = `${SITE_URL}${canonicalPath}`;
  const t = seoTitle(title);
  description = seoDescription(description);
  const image = themeImage("deals");
  const ogImages = image ? { images: [{ url: image, width: 1600, height: 900 }] } : {};
  return {
    title: t.meta,
    description,
    ...(index ? {} : { robots: { index: false, follow: true } }),
    alternates: {
      canonical: canonicalPath,
      languages: { fr: dealsPath(region, "fr"), en: dealsPath(region, "en"), "x-default": dealsPath(region, "fr") },
    },
    openGraph: { title: t.og, description, url, siteName: "Kabanalouer", locale: en ? "en_CA" : "fr_CA", type: "website", ...ogImages },
    twitter: { card: "summary_large_image", title: t.og, description, ...(image ? { images: [image] } : {}) },
  };
}

// Pages région indexables (sitemap, llms.txt)
export async function indexableDealsRegions(): Promise<{ region: RegionConfig; count: number }[]> {
  const { rows, updatedAt } = await getDealsData();
  const national = computeDealsStats(rows, updatedAt);
  return national.byRegion
    .filter((r) => isDealsRegionIndexed(rows, r.region))
    .flatMap((r) => {
      const region = REGIONS.find((x) => x.dbValue === r.region);
      return region ? [{ region, count: r.count }] : [];
    });
}
