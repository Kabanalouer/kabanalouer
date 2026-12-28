import { notFound, permanentRedirect } from "next/navigation";
import { LISTING_PUBLIC_COLUMNS } from "@/lib/listingColumns";
import { createClient } from "@/lib/supabase/server";
import { SITE_URL } from "@/lib/siteUrl";

// cookies() is used via createClient() → force dynamic to avoid DYNAMIC_SERVER_USAGE in production
export const dynamic = "force-dynamic";

import { getRegionBySlug, getRegionByEnSlug, getRegionByDbValue, getRegionSlugs } from "@/lib/regions";
import { getRegionContent } from "@/lib/regionsContent";
import { buildListingPath } from "@/lib/listingUrl";
import { normalizePhotos } from "@/lib/photo";
import { slugify } from "@/lib/slugify";
import { isKnownMunicipality } from "@/lib/municipalities";
import { expandSaintSlug } from "@/lib/normalizeCityName";
import { metaDescription, metaDescriptionWithCity, metaTitle } from "@/lib/metaText";
import { splitListingTitle } from "@/lib/splitListingTitle";
import { truncateToLastWord } from "@/lib/aiText";
import RegionLandingPage from "./_components/RegionLandingPage";
import CityLandingPage from "./_components/CityLandingPage";
import { buildRegionMetadata, buildCityMetadata } from "@/lib/placeRouting";
import DogFriendlyLanding, { buildDogFriendlyMeta } from "./_components/DogFriendlyLanding";
import { DOG_FRIENDLY_PATH_EN, DOG_FRIENDLY_PATH_FR, DOG_FRIENDLY_SLUG_EN, DOG_FRIENDLY_SLUG_FR } from "@/lib/dogPolicy";
import AccessibleLanding, { buildAccessibleMeta } from "./_components/AccessibleLanding";
import DealsLanding, { buildDealsMeta, countDealListings } from "./_components/DealsLanding";
import { DEALS_PATH_EN, DEALS_PATH_FR, DEALS_SLUG_EN, DEALS_SLUG_FR, MIN_DEAL_LISTINGS_FOR_INDEX } from "@/lib/promoLabel";
import { ACCESSIBLE_PATH_EN, ACCESSIBLE_PATH_FR, ACCESSIBLE_SLUG_EN, ACCESSIBLE_SLUG_FR } from "@/lib/accessibility";
import AmenityLanding, { buildAmenityLandingMeta } from "./_components/AmenityLanding";
import { countAmenityLandingsWith, getAmenityLandingBySlug } from "@/lib/amenityLandings";
import ListingDetail from "./_components/ListingDetail";
import ComboLanding, { buildComboDescription, buildComboTitle } from "./_components/ComboLanding";
import { MIN_LISTINGS_FOR_COMBO, isThemeFirstKey, comboPath, getComboIndex, getComboThemeBySlug, isRedundantCityCombo, type ComboTheme } from "@/lib/comboLandings";
import type { RegionConfig } from "@/lib/regions";
import { getLocale } from "next-intl/server";
import ThemeLandingPage from "./_components/ThemeLandingPage";
import PasCherLanding from "./_components/PasCherLanding";
import { resolveDealsTarget, buildDealsMetadata } from "@/lib/dealsRouting";
import { resolveThemeTarget, buildThemeMetadata } from "@/lib/themeRouting";

// SEO : une région sans chalet actif publié est du contenu quasi vide/dupliqué
// aux yeux de Google (même gabarit sur les 15 pages région) — reste non-indexable
// tant que ce seuil n'est pas atteint. Garder ce nombre synchronisé avec le
// seuil équivalent dans app/sitemap.ts (régions exclues du sitemap).
const MIN_CHALETS_FOR_INDEX = 1;

// Image de partage des pages par type (chiens, spa, promos…), qui n'ont pas
// de photo propre — sans elle, l'openGraph de la page remplace celui du site
// et le lien partagé s'affiche sans image.
const DEFAULT_OG_IMAGE = { url: `${SITE_URL}/images/og-default.jpg`, width: 1200, height: 630 };

const DEFAULT_PHOTO =
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80";

// Route "catch-all" volontaire (au lieu de deux dossiers dynamiques imbriqués
// app/chalets/[slug]/page.tsx + app/chalets/[slug]/[city]/[chaletSlug]/page.tsx) :
// cette dernière structure, bien que compilée sans erreur et listée dans le
// build, ne routait jamais correctement en production (confirmé par logs de
// diagnostic sur plusieurs déploiements — le code de la page n'était jamais
// atteint). Un seul segment catch-all évite ce problème (mécanisme de
// correspondance différent dans Next.js) tout en gardant les mêmes URLs :
// - 1 segment  : région (/chalets/laurentides) ou fiche historique (slug
//   plat / UUID, toujours redirigée vers le chemin canonique à 3 segments).
// - 2 segments : région/ville (page ville SEO, /chalets/laurentides/mille-isles).
//   Le premier segment littéral "ville" (FR) / "city" (EN) de l'ancien schéma
//   /chalets/ville/[slug] est détecté et redirigé vers ce nouveau chemin
//   région-scopé — voir renderTwoSegments().
// - 3 segments : région/ville/nom-du-chalet (fiche canonique).
interface Props {
  params: Promise<{ segments: string[] }>;
  searchParams: Promise<{ checkin?: string; checkout?: string; capacity?: string; dogs?: string; preview?: string; type?: string; acces?: string; filtre?: string; theme?: string }>;
}

type SearchParams = { checkin?: string; checkout?: string; capacity?: string; dogs?: string; preview?: string; type?: string; acces?: string; filtre?: string; theme?: string };

type ListingRow = Record<string, unknown> & {
  title: string | null;
  title_en: string | null;
  description: string | null;
  description_en: string | null;
  photos: unknown;
  region: string | null;
  city: string | null;
  is_published: boolean | null;
  custom_slug: string | null;
  listing_number: number | null;
  previous_custom_slug: string | null;
};

// Résout une fiche par son dernier segment d'URL : lien personnalisé
// (custom_slug) ou numéro d'annonce (listing_number, comparé uniquement si le
// segment est purement numérique). Si rien ne correspond, retombe sur
// previous_custom_slug — le proprio a changé son lien personnalisé depuis
// (voir CLAUDE.md section 9) — pour que l'ancien lien redirige vers le
// chemin canonique actuel au lieu de 404. `publishedOnly` restreint la
// recherche aux fiches publiées (utilisé pour les métadonnées uniquement ;
// renderThreeSegments laisse RLS trancher, comme pour l'aperçu de brouillon).
// Un custom_slug/slug_fr/slug_en valide ne contient jamais autre chose que
// [a-z0-9-] (voir validateCustomSlugFormat()/slugify()) — rejeter tout le
// reste AVANT de construire une chaîne de filtre PostgREST .or() évite
// l'injection de filtre plutôt que d'essayer d'échapper chaletSlug (issu
// directement du segment d'URL, donc contrôlé par le visiteur).
const SAFE_SEGMENT_PATTERN = /^[a-z0-9-]{1,60}$/;

async function findListingByChaletSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  chaletSlug: string,
  { publishedOnly = false }: { publishedOnly?: boolean } = {}
): Promise<ListingRow | null> {
  if (!SAFE_SEGMENT_PATTERN.test(chaletSlug)) return null;

  const asNumber = /^\d+$/.test(chaletSlug) ? Number(chaletSlug) : null;
  const orFilter = asNumber !== null
    ? `custom_slug.eq.${chaletSlug},listing_number.eq.${asNumber}`
    : `custom_slug.eq.${chaletSlug}`;

  let primaryQuery = supabase.from("listings").select(LISTING_PUBLIC_COLUMNS).or(orFilter);
  if (publishedOnly) primaryQuery = primaryQuery.eq("is_published", true);
  const { data: primary } = await primaryQuery.maybeSingle();
  if (primary) return primary as ListingRow;

  let previousQuery = supabase.from("listings").select(LISTING_PUBLIC_COLUMNS).eq("previous_custom_slug", chaletSlug);
  if (publishedOnly) previousQuery = previousQuery.eq("is_published", true);
  const { data: viaPrevious } = await previousQuery.maybeSingle();
  return (viaPrevious as ListingRow) ?? null;
}

// Nom de ville réel (accents, majuscules) d'un segment d'URL, parmi les villes
// qui ont au moins un chalet publié dans cette région — même règle que les
// pages ville (renderTwoSegments).
async function resolveCityName(
  supabase: Awaited<ReturnType<typeof createClient>>,
  regionConfig: RegionConfig,
  citySlug: string
): Promise<string | null> {
  const { data: cityRows } = await supabase
    .from("listings")
    .select("city")
    .eq("is_published", true)
    .eq("region", regionConfig.dbValue)
    .not("city", "is", null);
  return [...new Set((cityRows ?? []).map((r) => r.city as string).filter(Boolean))]
    .filter(isKnownMunicipality)
    .find((c) => slugify(c) === citySlug) ?? null;
}

// Métadonnées d'une page région × type ou ville × type (lib/comboLandings.ts).
// Sous le seuil, la page répond 404 : aucune métadonnée.
async function buildComboMetadata(theme: ComboTheme, regionConfig: RegionConfig, cityName: string | null, isEn: boolean) {
  const index = await getComboIndex();
  const counts = cityName ? index.city[`${regionConfig.dbValue}|${cityName}`] : index.region[regionConfig.dbValue];
  const count = counts?.[theme.key] ?? 0;
  if (count < MIN_LISTINGS_FOR_COMBO) return {};
  const title = buildComboTitle(theme, regionConfig, cityName, isEn);
  const description = buildComboDescription(theme, regionConfig, cityName, count, isEn);
  const pathFr = comboPath(theme, regionConfig, cityName, false);
  const pathEn = comboPath(theme, regionConfig, cityName, true);
  const canonical = isEn ? pathEn : pathFr;
  const redundant = cityName !== null && isRedundantCityCombo(index, theme, regionConfig, cityName);
  return {
    title,
    description,
    ...(redundant ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical, languages: { fr: pathFr, en: pathEn, "x-default": pathFr } },
    openGraph: { title, description, url: canonical, images: [{ url: regionConfig.heroImage, width: 1920, height: 1080 }] },
    twitter: { title, description, images: [regionConfig.heroImage] },
  };
}

export async function generateStaticParams() {
  return getRegionSlugs().map((s) => ({ segments: [s] }));
}

// Anciennes pastilles de /chalets/pas-cher?type=… vers les nouvelles (?filtre=…)
const DEALS_TYPE_ALIAS: Record<string, string> = {
  rabais: "promo", discounts: "promo",
  "nuit-gratuite": "nuit-gratuite", "free-night": "nuit-gratuite",
  "derniere-minute": "derniere-minute", "last-minute": "derniere-minute",
};

export async function generateMetadata({ params }: Props) {
  const { segments } = await params;
  const locale = await getLocale();
  const isEn = locale === "en";

  // Page « pas cher » (FR et EN) : /chalets/pas-cher[/région] · /en/cabins/deals[/région]
  {
    const dealsScope = await resolveDealsTarget(segments, locale);
    if (dealsScope && dealsScope !== "not-found") return buildDealsMetadata(dealsScope, locale);
  }

  // Pages thème (gabarit ThemeLandingPage, FR et EN) : /chalets/bord-de-l-eau[/région[/ville]] · /en/cabins/waterfront[/région[/ville]]
  {
    const themeScope = await resolveThemeTarget(segments, locale);
    if (themeScope && themeScope !== "not-found") return buildThemeMetadata(themeScope, locale);
  }

  const supabase = await createClient();

  if (segments.length === 1) {
    const [slug] = segments;

    if (slug === (isEn ? DOG_FRIENDLY_SLUG_EN : DOG_FRIENDLY_SLUG_FR)) {
      const { title, description } = buildDogFriendlyMeta(isEn);
      const { count: dogListingCount } = await supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("is_published", true)
        .eq("dogs_allowed", true);
      const canonical = isEn ? DOG_FRIENDLY_PATH_EN : DOG_FRIENDLY_PATH_FR;
      return {
        title,
        description,
        ...((dogListingCount ?? 0) < MIN_CHALETS_FOR_INDEX
          ? { robots: { index: false, follow: true } }
          : {}),
        alternates: {
          canonical,
          languages: { fr: DOG_FRIENDLY_PATH_FR, en: DOG_FRIENDLY_PATH_EN, "x-default": DOG_FRIENDLY_PATH_FR },
        },
        openGraph: { title, description, url: canonical, images: [DEFAULT_OG_IMAGE] },
        twitter: { title, description, images: [DEFAULT_OG_IMAGE.url] },
      };
    }

    if (slug === (isEn ? DEALS_SLUG_EN : DEALS_SLUG_FR)) {
      const { title, description } = buildDealsMeta(isEn);
      const dealCount = await countDealListings();
      const canonical = isEn ? DEALS_PATH_EN : DEALS_PATH_FR;
      return {
        title,
        description,
        ...(dealCount < MIN_DEAL_LISTINGS_FOR_INDEX
          ? { robots: { index: false, follow: true } }
          : {}),
        alternates: {
          canonical,
          languages: { fr: DEALS_PATH_FR, en: DEALS_PATH_EN, "x-default": DEALS_PATH_FR },
        },
        openGraph: { title, description, url: canonical, images: [DEFAULT_OG_IMAGE] },
        twitter: { title, description, images: [DEFAULT_OG_IMAGE.url] },
      };
    }

    if (slug === (isEn ? ACCESSIBLE_SLUG_EN : ACCESSIBLE_SLUG_FR)) {
      const { count: accessibleCount } = await supabase
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("is_published", true)
        .eq("reduced_mobility", true);
      const { title, description } = buildAccessibleMeta(isEn, accessibleCount ?? 0);
      const canonical = isEn ? ACCESSIBLE_PATH_EN : ACCESSIBLE_PATH_FR;
      return {
        title,
        description,
        ...((accessibleCount ?? 0) < MIN_CHALETS_FOR_INDEX
          ? { robots: { index: false, follow: true } }
          : {}),
        alternates: {
          canonical,
          languages: { fr: ACCESSIBLE_PATH_FR, en: ACCESSIBLE_PATH_EN, "x-default": ACCESSIBLE_PATH_FR },
        },
        openGraph: { title, description, url: canonical, images: [DEFAULT_OG_IMAGE] },
        twitter: { title, description, images: [DEFAULT_OG_IMAGE.url] },
      };
    }

    // Pages thématiques par équipement (spa, bord de l'eau… — lib/amenityLandings.ts)
    const amenityLanding = getAmenityLandingBySlug(slug, isEn);
    if (amenityLanding) {
      const { title, description } = buildAmenityLandingMeta(amenityLanding, isEn);
      const counts = await countAmenityLandingsWith(supabase);
      const { pathFr, pathEn } = amenityLanding;
      const canonical = isEn ? pathEn : pathFr;
      return {
        title,
        description,
        ...(counts[amenityLanding.key] < MIN_CHALETS_FOR_INDEX
          ? { robots: { index: false, follow: true } }
          : {}),
        alternates: {
          canonical,
          languages: { fr: pathFr, en: pathEn, "x-default": pathFr },
        },
        openGraph: { title, description, url: canonical, images: [DEFAULT_OG_IMAGE] },
        twitter: { title, description, images: [DEFAULT_OG_IMAGE.url] },
      };
    }

    // Region landing page — slug résolu dans la langue de la route (FR sur
    // /chalets/[slug], EN sur /en/cabins/[slug]) puisque les slugs de région
    // divergent désormais entre les deux langues (voir lib/regions.ts).
    const region = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
    if (region) return buildRegionMetadata(region, locale);

    // Legacy listing URL (slug plat ou UUID) — la vraie page canonique à 3
    // segments a sa propre generateMetadata ; visiter cette URL ne produit de
    // toute façon qu'une redirection 308 pour une annonce publiée, donc pas
    // de métadonnées à calculer ici.
    return {};
  }

  if (segments.length === 2) {
    const [slug, citySlug] = segments;

    // Ancien schéma /chalets/ville/[slug] (FR) ou /en/cabins/city/[slug]
    // (EN) — ne produit qu'une redirection 308, jamais de métadonnées ici.
    if (slug === (isEn ? "city" : "ville")) return {};

    const regionConfig = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
    if (!regionConfig) return {};

    // Région × type (/chalets/laurentides/avec-spa) — avant les villes
    const comboTheme = getComboThemeBySlug(citySlug, isEn);
    if (comboTheme) return buildComboMetadata(comboTheme, regionConfig, null, isEn);

    const { data: cityRows } = await supabase
      .from("listings")
      .select("city")
      .eq("is_published", true)
      .eq("region", regionConfig.dbValue)
      .not("city", "is", null);
    const cityName = [...new Set((cityRows ?? []).map((r) => r.city as string).filter(Boolean))]
      .filter(isKnownMunicipality)
      .find((c) => slugify(c) === citySlug);
    if (!cityName) return {};

    return buildCityMetadata(regionConfig, cityName, locale);
  }

  if (segments.length === 3) {
    const [slug, citySeg, chaletSlug] = segments;

    const regionConfig = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
    if (!regionConfig) return {};

    // Ville × type (/chalets/laurentides/mille-isles/bord-de-l-eau) — ces
    // slugs sont réservés, jamais un lien personnalisé de fiche (lib/comboLandings.ts)
    const comboTheme = getComboThemeBySlug(chaletSlug, isEn);
    if (comboTheme) {
      const cityName = await resolveCityName(supabase, regionConfig, citySeg);
      return cityName ? buildComboMetadata(comboTheme, regionConfig, cityName, isEn) : {};
    }

    // Fiche publiée, ou fiche de test (non publiée, lisible par lien, noindex).
    // Un brouillon ordinaire garde des métadonnées vides.
    const data = await findListingByChaletSlug(supabase, chaletSlug);

    if (!data || (!data.is_published && data.is_test !== true)) return {};
    const isTestListing = data.is_test === true;

    const rawTitle = (isEn && data.title_en) ? data.title_en : data.title;
    const rawDesc = (isEn && data.description_en) ? data.description_en : data.description;
    // Nom d'affichage de la région (jamais la valeur brute de la base : « Québec (ville et région) »)
    const regionCfg = data.region ? getRegionByDbValue(data.region as string) : undefined;
    const regionLabel = regionCfg ? (isEn ? regionCfg.nameEn : regionCfg.name) : data.region;
    const cleanTitle = metaTitle(rawTitle ?? "");
    // Le gabarit ajoute « | Kabanalouer » (14 caractères) : Google coupe le titre vers 60. On garde le titre complet s'il tient avec la ville ;
    // sinon le nom du chalet (avant « | », « - » ou « – ») coupé au dernier mot, suivi de la ville.
    const city = data.city ?? "";
    const BUDGET = 60 - " | Kabanalouer".length;
    const fullLocation = [data.city, regionLabel].filter(Boolean).join(", ");
    let title: string;
    if (!city) title = cleanTitle;
    else if (`${cleanTitle} | ${fullLocation}`.length <= BUDGET) title = `${cleanTitle} | ${fullLocation}`;
    else if (`${cleanTitle} | ${city}`.length <= BUDGET) title = `${cleanTitle} | ${city}`;
    else {
      const name = metaTitle(splitListingTitle(cleanTitle).name);
      const room = BUDGET - city.length - 3;
      const shortName = name.length <= room ? name : metaTitle(truncateToLastWord(name, Math.max(room, 12)));
      title = `${shortName} | ${city}`;
    }
    const description = metaDescriptionWithCity(rawDesc as string | null, data.city, regionLabel, isEn);
    const photos = normalizePhotos(data.photos);
    const ogImage = photos[0]?.url ?? DEFAULT_PHOTO;

    const pathFr = buildListingPath(data, "fr");
    const pathEn = buildListingPath(data, "en");
    const canonicalPath = isEn ? pathEn : pathFr;

    return {
      title,
      description,
      ...(isTestListing ? { robots: { index: false, follow: false } } : {}),
      alternates: {
        canonical: canonicalPath ?? undefined,
        languages: {
          ...(pathFr ? { fr: pathFr } : {}),
          ...(pathEn ? { en: pathEn } : {}),
          "x-default": pathFr ?? pathEn ?? undefined,
        },
      },
      openGraph: {
        title,
        description,
        url: canonicalPath ?? undefined,
        type: "article",
        images: [{ url: ogImage, width: 1200, height: 630, alt: rawTitle }],
      },
      twitter: { title, description, images: [ogImage] },
    };
  }

  return {};
}

export default async function ChaletPage({ params, searchParams }: Props) {
  const { segments } = await params;
  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const isEn = locale === "en";

  {
    const dealsScope = await resolveDealsTarget(segments, locale);
    if (dealsScope === "not-found") notFound();
    if (dealsScope) return <PasCherLanding scope={dealsScope} filtre={sp.filtre ?? DEALS_TYPE_ALIAS[sp.type ?? ""]} locale={locale} />;
  }

  {
    const themeScope = await resolveThemeTarget(segments, locale);
    if (themeScope === "not-found") notFound();
    if (themeScope) return <ThemeLandingPage scope={themeScope} acces={sp.acces} filtre={sp.filtre} locale={locale} />;
  }

  if (segments.length === 1) {
    return renderSingleSegment(segments[0], locale, isEn, sp);
  }

  if (segments.length === 2) {
    return renderTwoSegments(segments as [string, string], isEn, locale, sp);
  }

  if (segments.length === 3) {
    return renderThreeSegments(segments as [string, string, string], locale, isEn, sp);
  }

  notFound();
}

async function renderSingleSegment(slug: string, locale: string, isEn: boolean, sp: SearchParams) {
  if (slug === (isEn ? DOG_FRIENDLY_SLUG_EN : DOG_FRIENDLY_SLUG_FR)) return <DogFriendlyLanding />;
  if (slug === (isEn ? ACCESSIBLE_SLUG_EN : ACCESSIBLE_SLUG_FR)) return <AccessibleLanding />;
  if (slug === (isEn ? DEALS_SLUG_EN : DEALS_SLUG_FR)) {
    return <DealsLanding filter={sp.type} />;
  }

  const amenityLanding = getAmenityLandingBySlug(slug, isEn);
  if (amenityLanding) return <AmenityLanding config={amenityLanding} />;

  // Region landing page — check before any DB query
  const regionConfig = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
  if (regionConfig) return <RegionLandingPage region={regionConfig} theme={sp.theme} locale={locale} />;

  const supabase = await createClient();

  // Try slug-based lookup first, then fall back to UUID (backward compat).
  // Pas de filtre is_published ici : la RLS sur `listings` s'en charge déjà
  // ("Tout le monde voit les listings publiés" = is_published OR host_id =
  // auth.uid(), + "Les admins gèrent tous les listings") — un visiteur non
  // concerné reçoit simplement zéro ligne pour un brouillon, exactement
  // comme avant.
  const [listingBySlug, { data: { user } }] = await Promise.all([
    findListingByChaletSlug(supabase, slug),
    supabase.auth.getUser(),
  ]);

  let listing = listingBySlug;

  // Repli additionnel : ancien schéma d'URL à 1 segment basé sur slug_fr/
  // slug_en (avant l'introduction du numéro d'annonce/lien personnalisé) —
  // un lien de cette époque déjà partagé/indexé doit continuer à fonctionner.
  // Même garde-fou que findListingByChaletSlug() : un slug_fr/slug_en valide
  // ne contient jamais autre chose que [a-z0-9-] (voir lib/slugify.ts).
  if (!listing && SAFE_SEGMENT_PATTERN.test(slug)) {
    const { data: legacyBySlug } = await supabase
      .from("listings")
      .select(LISTING_PUBLIC_COLUMNS)
      .or(`slug_fr.eq.${slug},slug_en.eq.${slug}`)
      .maybeSingle();
    listing = legacyBySlug as ListingRow | null;
  }

  if (!listing) {
    const { data: byId } = await supabase
      .from("listings")
      .select(LISTING_PUBLIC_COLUMNS)
      .eq("id", slug)
      .maybeSingle();
    listing = byId;
  }

  if (!listing) notFound();

  // URL historique (slug plat ou UUID) pour une annonce PUBLIÉE : toujours
  // rediriger vers le chemin canonique à 3 segments plutôt que de rendre ici.
  // Les brouillons (is_published = false) restent rendus directement sur
  // cette URL — c'est le mécanisme utilisé par "Aperçu de mon annonce"
  // (PreviewModal.tsx), qui pointe toujours vers l'UUID brut.
  if (listing.is_published) {
    const targetPath = buildListingPath(listing, isEn ? "en" : "fr");
    if (targetPath) {
      const qs = new URLSearchParams();
      if (sp.checkin) qs.set("checkin", sp.checkin);
      if (sp.checkout) qs.set("checkout", sp.checkout);
      if (sp.capacity) qs.set("capacity", sp.capacity);
      if (sp.dogs) qs.set("dogs", sp.dogs);
      if (sp.preview) qs.set("preview", sp.preview);
      const query = qs.toString();
      permanentRedirect(query ? `${targetPath}?${query}` : targetPath);
    }
  }

  return (
    <ListingDetail
      listing={listing}
      user={user}
      searchParams={sp}
      locale={locale}
      isPreviewFrame={sp.preview === "1"}
    />
  );
}

async function renderTwoSegments([slug, citySlug]: [string, string], isEn: boolean, locale: string, sp: SearchParams) {
  const supabase = await createClient();

  // Ancien schéma /chalets/ville/[slug] (FR) ou /en/cabins/city/[slug] (EN) —
  // premier segment autrefois un mot-clé littéral plutôt qu'un slug de
  // région. Retrouve la région réelle de la ville (parmi TOUTES les régions,
  // pas seulement celle qu'on croirait deviner) et redirige vers le chemin
  // canonique région-scopé plutôt que de casser un lien déjà partagé/indexé.
  if (slug === (isEn ? "city" : "ville")) {
    const { data: allCityRows } = await supabase
      .from("listings")
      .select("city, region")
      .eq("is_published", true)
      .not("city", "is", null);

    for (const row of allCityRows ?? []) {
      const cityName = row.city as string;
      if (!isKnownMunicipality(cityName) || slugify(cityName) !== citySlug) continue;
      const regionConfig = getRegionByDbValue(row.region as string);
      if (!regionConfig) continue;
      permanentRedirect(
        isEn
          ? `/en/cabins/${regionConfig.slugEn}/${slugify(cityName)}`
          : `/chalets/${regionConfig.slug}/${slugify(cityName)}`
      );
    }
    notFound();
  }

  const regionConfig = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
  if (!regionConfig) notFound();

  // Ancien slug abrégé (st-raymond) : une seule URL par ville, en « saint- »/« sainte- ».
  const expandedCity = expandSaintSlug(citySlug);
  if (expandedCity) permanentRedirect(`${isEn ? "/en/cabins" : "/chalets"}/${slug}/${expandedCity}`);

  const comboTheme = getComboThemeBySlug(citySlug, isEn);
  // Ancienne forme /chalets/{région}/bord-de-l-eau → /chalets/bord-de-l-eau/{région} (301, thème en premier)
  if (comboTheme && isThemeFirstKey(comboTheme.key)) permanentRedirect(isEn ? `/en/cabins/${comboTheme.slugEn}/${regionConfig.slugEn}` : `/chalets/${comboTheme.slugFr}/${regionConfig.slug}`);
  if (comboTheme) return <ComboLanding theme={comboTheme} regionConfig={regionConfig} cityName={null} />;

  const { data: cityRows } = await supabase
    .from("listings")
    .select("city")
    .eq("is_published", true)
    .eq("region", regionConfig.dbValue)
    .not("city", "is", null);
  const cityName = [...new Set((cityRows ?? []).map((r) => r.city as string).filter(Boolean))]
    .filter(isKnownMunicipality)
    .find((c) => slugify(c) === citySlug);
  // Ville sans chalet publié dans cette région : si elle a des chalets publiés dans une AUTRE région
  // (ancienne fiche mal classée, lien obsolète : Causapscal sous « Gaspésie »), 308 vers la bonne
  // page ville (Search Console, 404 du 2026-12-28). Sinon 404 propre.
  if (!cityName) {
    const { data: allCityRows } = await supabase
      .from("listings")
      .select("city, region")
      .eq("is_published", true)
      .not("city", "is", null);
    for (const row of allCityRows ?? []) {
      const otherCity = row.city as string;
      if (!isKnownMunicipality(otherCity) || slugify(otherCity) !== citySlug) continue;
      const otherRegion = getRegionByDbValue(row.region as string);
      if (!otherRegion || otherRegion.dbValue === regionConfig.dbValue) continue;
      permanentRedirect(
        isEn
          ? `/en/cabins/${otherRegion.slugEn}/${slugify(otherCity)}`
          : `/chalets/${otherRegion.slug}/${slugify(otherCity)}`
      );
    }
    notFound();
  }

  return <CityLandingPage region={regionConfig} cityName={cityName} theme={sp.theme} locale={locale} />;
}

async function renderThreeSegments([slug, city, chaletSlug]: [string, string, string], locale: string, isEn: boolean, sp: SearchParams) {
  const regionConfig = isEn ? getRegionByEnSlug(slug) : getRegionBySlug(slug);
  if (!regionConfig) notFound();

  const supabase = await createClient();

  const comboTheme = getComboThemeBySlug(chaletSlug, isEn);
  if (comboTheme) {
    const expandedCity = expandSaintSlug(city);
    if (expandedCity) permanentRedirect(`${isEn ? "/en/cabins" : "/chalets"}/${slug}/${expandedCity}/${chaletSlug}`);
    // Ancienne forme /chalets/{région}/{ville}/bord-de-l-eau → /chalets/bord-de-l-eau/{région}/{ville} (301)
    if (isThemeFirstKey(comboTheme.key)) permanentRedirect(isEn ? `/en/cabins/${comboTheme.slugEn}/${regionConfig.slugEn}/${city}` : `/chalets/${comboTheme.slugFr}/${regionConfig.slug}/${city}`);
    const cityName = await resolveCityName(supabase, regionConfig, city);
    if (!cityName) notFound();
    return <ComboLanding theme={comboTheme} regionConfig={regionConfig} cityName={cityName} />;
  }

  const [listing, { data: { user } }] = await Promise.all([
    findListingByChaletSlug(supabase, chaletSlug),
    supabase.auth.getUser(),
  ]);

  // Fiche supprimée ou dépubliée (404 signalés par Search Console) : on renvoie en 308
  // vers la page ville si elle existe (au moins une annonce publiée), sinon vers la page région.
  if (!listing) {
    const base = isEn ? "/en/cabins" : "/chalets";
    const regionSlug = isEn ? regionConfig.slugEn : regionConfig.slug;
    const cityName = await resolveCityName(supabase, regionConfig, city);
    permanentRedirect(cityName ? `${base}/${regionSlug}/${slugify(cityName)}` : `${base}/${regionSlug}`);
  }

  // Valide que région/ville dans l'URL correspondent bien à l'annonce
  // trouvée — sinon redirige vers son chemin canonique actuel (annonce
  // déplacée, lien obsolète, faute de frappe dans le segment ville…). Le
  // chemin "affiché" reconstruit ici est toujours /chalets/... (ou
  // /en/cabins/...) — jamais /fr/chalets/... — même si cette fonction est
  // exécutée pour le FR via la réécriture interne définie dans
  // next.config.ts (voir commentaire là-bas) : le navigateur ne voit jamais
  // ce préfixe "/fr", seul Next.js l'utilise en interne pour la résolution
  // de route.
  const canonicalPath = buildListingPath(listing, isEn ? "en" : "fr");
  const currentPath = `${isEn ? "/en/cabins" : "/chalets"}/${slug}/${city}/${chaletSlug}`;
  if (!canonicalPath) notFound();
  if (canonicalPath !== currentPath) {
    permanentRedirect(canonicalPath);
  }

  return (
    <ListingDetail
      listing={listing}
      user={user}
      searchParams={sp}
      locale={locale}
      isPreviewFrame={sp.preview === "1"}
    />
  );
}
