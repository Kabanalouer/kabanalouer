import type { Listing } from "@/components/ListingCard";
import { frInt } from "@/lib/frTypography";
import type { RegionConfig } from "@/lib/regions";
import { activeThemesInRegion, comboPath, type ComboIndex } from "@/lib/comboLandings";
import { PLACE_THEMES, type ThemeKey } from "@/lib/placeStats";
import type { DealRow } from "@/lib/dealsStats";

// Éléments communs aux pages région (RegionLandingPage) et ville (CityLandingPage) : textes calculés, cartes, liens vers les thèmes.

export const upperFirst = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const joinFr = (items: string[]) => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`);
// « des Laurentides » → « les Laurentides » ; « de Lanaudière » → « Lanaudière » ; « de la région de Québec » → « la région de Québec »
export const withArticle = (genitive: string) =>
  genitive.replace(/^des /, "les ").replace(/^de la /, "la ").replace(/^du /, "le ").replace(/^de l'/, "l'").replace(/^d'/, "").replace(/^de /, "");
export const fill = (text: string, vars: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
export const chalets = (n: number) => (n === 1 ? "chalet" : "chalets");
export const money = (n: number, en: boolean) => (en ? `$${n.toLocaleString("en-CA")}` : `${frInt(n)} $`);

export function toCardListing(r: DealRow, en: boolean): Listing {
  return {
    id: r.id,
    title: en && r.titleEn ? r.titleEn : r.title,
    region: r.region,
    city: r.city,
    listing_number: r.listingNumber,
    custom_slug: r.customSlug,
    price: r.price,
    priceOnRequest: r.priceOnRequest,
    capacity: r.capacity,
    bedrooms: r.bedrooms,
    photos: r.photos,
    tags: [],
    hasPromo: !!r.promo,
    promoData: r.promo,
  };
}

// Fin de phrase d'une pastille ou d'un titre : « 94 chalets avec spa dans les Laurentides »
export const THEME_SUFFIX: Record<ThemeKey, string> = {
  spa: "avec spa",
  eau: "au bord de l'eau",
  chiens: "qui acceptent les chiens",
  sauna: "avec sauna",
  billard: "avec table de billard",
  borne: "avec borne de recharge",
  tele: "pour le télétravail",
  accessible: "accessibles aux personnes à mobilité réduite",
  piscine: "avec piscine",
  groupe: "pour groupe de 20 personnes et plus",
  promo: "en promo",
};

export const themeBySlug = (slug: string | undefined) => PLACE_THEMES.find((t) => t.slug === slug);

// Clé du thème dans lib/comboLandings.ts (pages thème × région)
const COMBO_KEY: Partial<Record<ThemeKey, string>> = { spa: "spa", eau: "waterfront", chiens: "dogs", sauna: "sauna", billard: "pool-table", borne: "ev-charger", tele: "remote-work", accessible: "accessible", piscine: "pool", groupe: "group-20" };

// Lien vers la page thème × région, seulement si elle existe (jamais vers une page vide)
export function themeRegionLink(index: ComboIndex, region: RegionConfig, key: ThemeKey, en: boolean): { href: string; hrefFr: string; count: number; label: string } | null {
  const ck = COMBO_KEY[key];
  if (!ck) return null;
  const link = activeThemesInRegion(index, region).find((l) => l.theme.key === ck);
  if (!link) return null;
  return { href: comboPath(link.theme, region, null, en), hrefFr: comboPath(link.theme, region, null, false), count: link.count, label: en ? link.theme.linkEn : link.theme.linkFr };
}

// Recherche filtrée (le bouton « Voir les N chalets » suit la pastille choisie)
export function searchHref(region: RegionConfig, city: string | null, key: ThemeKey | null): string {
  const p = new URLSearchParams({ region: region.dbValue, ...(city ? { city } : {}) });
  if (key === "promo") {
    p.set("theme", "pas-cher");
    p.set("sub", "promo");
  } else if (key) {
    const t = PLACE_THEMES.find((x) => x.key === key);
    if (t) p.set("theme", t.slug);
  }
  return `/chalets?${p.toString()}`;
}
