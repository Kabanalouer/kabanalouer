import type { Metadata } from "next";
import { THEMES, getActiveTheme, isThemeContentReady } from "@/content/themes";
import type { ThemeContent } from "@/content/themes/types";
import { REGIONS, getRegionByDbValue, getRegionBySlug, type RegionConfig } from "@/lib/regions";
import { getComboThemeBySlug } from "@/lib/comboLandings";
import { translateStrings } from "@/lib/translateTheme";
import { slugify } from "@/lib/slugify";
import { SITE_URL } from "@/lib/siteUrl";
import { fr, frInt } from "@/lib/frTypography";
import { seoDescription, seoTitle } from "@/lib/seoText";
import { themeImage } from "@/lib/themeImages";
import { getThemeData } from "@/lib/themeData";
import { MIN_LISTINGS_CITY_INDEXED, MIN_LISTINGS_INDEXED, MIN_OWNERS_CITY_INDEXED, MIN_OWNERS_REGION_INDEXED, computeStats, inScope, yearRoundKnownEnough, type ThemeRow, type ThemeStats } from "@/lib/themeStats";

// Pages thème (gabarit ThemeLandingPage) : /chalets/{thème}, /chalets/{thème}/{région}, /chalets/{thème}/{région}/{ville}.
// Français seulement : l'anglais garde le gabarit actuel.

export interface ThemeTarget {
  theme: ThemeContent;
  region?: RegionConfig;
  city?: string; // nom officiel de la ville
}

// Adresse anglaise du thème (/en/cabins/hot-tub) : même table que les pages région × type (lib/comboLandings.ts)
export const themeSlugFor = (theme: ThemeContent, locale: string): string =>
  locale === "en" ? (getComboThemeBySlug(theme.slug, false)?.slugEn ?? theme.slug) : theme.slug;

export const themePath = (t: ThemeTarget, locale = "fr"): string => {
  const en = locale === "en";
  const base = en ? `/en/cabins/${themeSlugFor(t.theme, "en")}` : `/chalets/${t.theme.slug}`;
  if (!t.region) return base;
  return `${base}/${en ? t.region.slugEn : t.region.slug}${t.city ? `/${slugify(t.city)}` : ""}`;
};

// « au Québec » · « dans les Laurentides » · « à Saint-Sauveur »
export const placeOf = (t: ThemeTarget): string => (t.city ? `à ${t.city}` : t.region ? t.region.locative : "au Québec");

export interface ThemeScope {
  target: ThemeTarget;
  rows: ThemeRow[]; // toutes les fiches du thème (province)
  scoped: ThemeRow[]; // fiches du lieu de la page
  stats: ThemeStats; // statistiques du lieu de la page
  national: ThemeStats;
  regionStats?: ThemeStats; // statistiques de la région (page ville)
}

// Segments de l'adresse → page thème. null = ce n'est pas une page thème activée (le reste du site s'en occupe).
export async function resolveThemeTarget(segments: string[], locale = "fr"): Promise<ThemeScope | "not-found" | null> {
  const en = locale === "en";
  const frSlug = en ? getComboThemeBySlug(segments[0], true)?.slugFr : segments[0];
  const theme = frSlug ? getActiveTheme(frSlug) : undefined;
  if (!theme) return null;
  const { rows, updatedAt } = await getThemeData(theme.slug);
  const national = computeStats(rows, updatedAt);
  if (segments.length === 1) return { target: { theme }, rows, scoped: rows, stats: national, national };

  const region = en ? REGIONS.find((r) => r.slugEn === segments[1]) : getRegionBySlug(segments[1]);
  if (!region) return "not-found";
  const regionRows = inScope(rows, region.dbValue);
  if (regionRows.length === 0) return "not-found";
  const regionStats = computeStats(rows, updatedAt, region.dbValue);
  if (segments.length === 2) {
    return { target: { theme, region }, rows, scoped: regionRows, stats: regionStats, national };
  }
  if (segments.length !== 3) return "not-found";

  const city = [...new Set(regionRows.map((r) => r.city).filter((c): c is string => !!c))].find((c) => slugify(c) === segments[2]);
  if (!city) return "not-found";
  const cityRows = inScope(rows, region.dbValue, city);
  return {
    target: { theme, region, city },
    rows,
    scoped: cityRows,
    stats: computeStats(rows, updatedAt, region.dbValue, city),
    national,
    regionStats,
  };
}

// Index et canonical : page nationale toujours indexée ; région indexée à 3 fiches ou plus ; ville indexée à 3 fiches
// ou plus et seulement si elle ne reprend pas toute la région (même règle que lib/comboLandings.ts).
export function indexingOf(scope: ThemeScope, locale = "fr"): { index: boolean; canonicalPath: string } {
  const { target, stats, regionStats, scoped } = scope;
  if (!target.region) return { index: true, canonicalPath: themePath(target, locale) };
  if (!target.city) {
    const regionOwners = new Set(scoped.map((r) => r.ownerKey)).size;
    const ok = stats.count >= MIN_LISTINGS_INDEXED && regionOwners >= MIN_OWNERS_REGION_INDEXED;
    // Région non indexée : le canonical renvoie à la page nationale du thème
    return { index: ok, canonicalPath: ok ? themePath(target, locale) : themePath({ theme: target.theme }, locale) };
  }
  const redundant = regionStats ? stats.count === regionStats.count : false;
  const owners = new Set(scoped.map((r) => r.ownerKey)).size;
  if (stats.count >= MIN_LISTINGS_CITY_INDEXED && owners >= MIN_OWNERS_CITY_INDEXED && !redundant) return { index: true, canonicalPath: themePath(target, locale) };
  return { index: false, canonicalPath: themePath({ theme: target.theme, region: target.region }, locale) };
}

export async function buildThemeMetadata(scope: ThemeScope, locale = "fr"): Promise<Metadata> {
  const { target, stats } = scope;
  const { theme } = target;
  const place = placeOf(target);
  const n = stats.count;
  const prix = stats.priceMin !== null ? `, à partir de ${frInt(stats.priceMin)} $/nuit` : "";
  // Le site ajoute déjà « | Kabanalouer » aux titres (gabarit du layout) : on ne le répète pas dans `title`
  const titleFr = fr(
    theme.meta
      ? `${target.region ? theme.meta.titleBase : (theme.meta.titleBaseNational ?? theme.meta.titleBase)} ${place}${n >= (theme.meta.minCountInTitle ?? 0) ? ` · ${n} chalets` : ""}`
      : target.region ? `Chalet à louer ${theme.label} ${place} · ${n} chalets` : `${theme.h1Base} au Québec · ${n} chalets`
  );
  const sx = stats.sauna;
  const saunaPieces = [
    sx.spa > 0 ? `${sx.spa} ${sx.spa === 1 ? "a" : "ont"} aussi un spa` : "",
    sx.eau > 0 ? `${sx.eau} ${sx.eau === 1 ? "est" : "sont"} au bord de l'eau` : "",
  ].filter(Boolean);
  const saunaInfos = theme.slug === "avec-sauna" && saunaPieces.length > 0 ? ` ${saunaPieces.join(", ")}.` : "";
  const bx = stats.billiard;
  const billiardPieces = [
    bx.groupes > 0 ? `${bx.groupes} ${bx.groupes === 1 ? "accueille" : "accueillent"} 10 personnes ou plus` : "",
    bx.spa > 0 ? `${bx.spa} ${bx.spa === 1 ? "a" : "ont"} aussi un spa` : "",
  ].filter(Boolean);
  const billardInfos = theme.slug === "table-de-billard" && billiardPieces.length > 0 ? ` ${billiardPieces.join(", ")}.` : "";
  const tl = stats.tele;
  const teleFibre = theme.slug === "teletravail" && tl.typeKnown >= 0.3 * n && tl.fibre > 0 ? ` et ${tl.fibre} en fibre optique` : "";
  const prixTele = stats.priceMin !== null ? ` À partir de ${frInt(stats.priceMin)} $/nuit.` : "";
  const ex = stats.ev;
  const evInfos =
    theme.slug === "borne-de-recharge" && ex.levelKnown >= 0.3 * n && ex.niveau2 > 0
      ? ` ${ex.niveau2} ${ex.niveau2 === 1 ? "borne de niveau 2" : "bornes de niveau 2"}.`
      : "";
  const saunaPrive = theme.slug === "avec-sauna" && sx.prive === n ? " privé" : "";
  const ouvertAnnee = yearRoundKnownEnough(stats)
    ? ` ${stats.spa.annee} ${stats.spa.annee === 1 ? "a un spa ouvert" : "ont un spa ouvert"} à l'année.`
    : "";
  const d = stats.dog;
  const dogPieces = [
    d.feeKnown >= 0.3 * stats.count && d.gratuit > 0 ? `${d.gratuit} sans frais pour le chien` : "",
    d.sizeKnown >= 0.3 * stats.count && d.toutesTailles > 0 ? `${d.toutesTailles} ${d.toutesTailles === 1 ? "accepte" : "acceptent"} les gros chiens` : "",
  ].filter(Boolean);
  const chiensInfos = theme.slug === "chiens-acceptes" && dogPieces.length > 0 ? ` ${dogPieces.join(", ")}.` : "";
  const descriptionFr = fr(
    theme.meta
      ? theme.meta.description
          .replace("{N}", String(n))
          .replace("{lieu}", place)
          .replace("{prix}", prix)
          .replace("{ouvertAnnee}", ouvertAnnee)
          .replace("{chiensInfos}", chiensInfos)
          .replace("{saunaInfos}", saunaInfos)
          .replace("{evInfos}", evInfos)
          .replace("{teleFibre}", teleFibre)
          .replace("{prixTele}", prixTele)
          .replace("{billardInfos}", billardInfos)
          .replace("{saunaPrive}", saunaPrive)
      : `${n} ${theme.labelPlural} à louer ${place}${prix}. Lac, rivière ou fleuve : écrivez directement au propriétaire, sans frais de service.`
  );
  const en = locale === "en";
  let title = titleFr;
  let description = descriptionFr;
  if (en) {
    const dict = await translateStrings([titleFr, descriptionFr]);
    title = dict.get(titleFr) ?? titleFr;
    description = dict.get(descriptionFr) ?? descriptionFr;
  }
  const { index, canonicalPath } = indexingOf(scope, locale);
  const url = `${SITE_URL}${canonicalPath}`;
  const t = seoTitle(title);
  description = seoDescription(description);
  const image = themeImage(getComboThemeBySlug(theme.slug, false)?.key ?? "");
  const ogImages = image ? { images: [{ url: image, width: 1600, height: 900 }] } : {};
  return {
    title: t.meta,
    description,
    ...(index ? {} : { robots: { index: false, follow: true } }),
    alternates: {
      canonical: canonicalPath,
      languages: { fr: themePath(target, "fr"), en: themePath(target, "en"), "x-default": themePath(target, "fr") },
    },
    openGraph: { title: t.og, description, url, siteName: "Kabanalouer", locale: en ? "en_CA" : "fr_CA", type: "website", ...ogImages },
    twitter: { card: "summary_large_image", title: t.og, description, ...(image ? { images: [image] } : {}) },
  };
}

// Pages ville indexables de tous les thèmes actifs (sitemap, llms.txt) : même règle que `indexingOf`, mêmes données.
export async function indexableThemeCities(): Promise<{ target: ThemeTarget; count: number }[]> {
  const out: { target: ThemeTarget; count: number }[] = [];
  for (const theme of THEMES.filter(isThemeContentReady)) {
    const { rows, updatedAt } = await getThemeData(theme.slug);
    for (const c of computeStats(rows, updatedAt).byCity) {
      const region = getRegionByDbValue(c.region);
      if (!region) continue;
      const regionCount = inScope(rows, region.dbValue).length;
      const owners = new Set(inScope(rows, region.dbValue, c.city).map((r) => r.ownerKey)).size;
      if (c.count >= MIN_LISTINGS_CITY_INDEXED && owners >= MIN_OWNERS_CITY_INDEXED && c.count !== regionCount) out.push({ target: { theme, region, city: c.city }, count: c.count });
    }
  }
  return out;
}

// Pages région indexables de tous les thèmes actifs (sitemap, llms.txt) : même règle que `indexingOf`
export async function indexableThemeRegions(): Promise<{ target: ThemeTarget; count: number }[]> {
  const out: { target: ThemeTarget; count: number }[] = [];
  for (const theme of THEMES.filter(isThemeContentReady)) {
    const { rows, updatedAt } = await getThemeData(theme.slug);
    for (const r of computeStats(rows, updatedAt).byRegion) {
      const region = getRegionByDbValue(r.region);
      if (!region) continue;
      const owners = new Set(inScope(rows, region.dbValue).map((x) => x.ownerKey)).size;
      if (r.count >= MIN_LISTINGS_INDEXED && owners >= MIN_OWNERS_REGION_INDEXED) out.push({ target: { theme, region }, count: r.count });
    }
  }
  return out;
}
