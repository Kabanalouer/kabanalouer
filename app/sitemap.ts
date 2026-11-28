import type { MetadataRoute } from "next";
import { REGIONS, getRegionSlugs, getRegionBySlug, getRegionByDbValue } from "@/lib/regions";
import { isKnownMunicipality } from "@/lib/municipalities";
import { slugify } from "@/lib/slugify";
import { buildListingPath } from "@/lib/listingUrl";
import { SITE_URL } from "@/lib/siteUrl";
import { DOG_FRIENDLY_PATH_EN, DOG_FRIENDLY_PATH_FR } from "@/lib/dogPolicy";
import { ACCESSIBLE_PATH_EN, ACCESSIBLE_PATH_FR } from "@/lib/accessibility";
import { DEALS_PATH_EN, DEALS_PATH_FR } from "@/lib/promoLabel";
import { indexableDealsRegions, dealsPath } from "@/lib/dealsRouting";
import { getDealsData } from "@/lib/dealsData";
import { computeDealsStats } from "@/lib/dealsStats";
import { AMENITY_LANDINGS, countAmenityLandingsWith } from "@/lib/amenityLandings";
import { createClient } from "@supabase/supabase-js";
import { getThemeLinkVisibility } from "@/lib/themeLinks";
import { allActiveCombos, comboPath, getComboIndex, isThemeLandingCityCombo } from "@/lib/comboLandings";
import { indexableThemeCities, indexableThemeRegions, themePath } from "@/lib/themeRouting";

const BASE = SITE_URL;

// SEO : même seuil que MIN_CHALETS_FOR_INDEX dans app/chalets/[slug]/page.tsx —
// une région sous ce nombre de chalets actifs est en noindex, donc exclue du
// sitemap aussi (pas de sens à soumettre à Google une page qu'on lui dit de ne
// pas indexer).
const MIN_CHALETS_FOR_INDEX = 1;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Pas de lastmod sur les pages au texte fixe (une date toujours égale à
  // « maintenant » est ignorée par Google) ; les pages qui listent des chalets
  // prennent la date de la fiche modifiée le plus récemment.
  let latestListingChange: Date | undefined;

  // ── Static pages FR + EN ─────────────────────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${BASE}/`,                  changeFrequency: "daily",   priority: 1.0 },
    { url: `${BASE}/en`,                changeFrequency: "daily",   priority: 1.0 },
    { url: `${BASE}/chalets`,           changeFrequency: "hourly",  priority: 0.9 },
    { url: `${BASE}/en/cabins`,         changeFrequency: "hourly",  priority: 0.9 },
    { url: `${BASE}/devenir-hote`,      changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/en/become-a-host`,  changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/comment-ca-marche`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/en/how-it-works`,   changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/faq-hotes`,         changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/en/owner-faq`,      changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/a-propos`,          changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/en/about`,          changeFrequency: "monthly", priority: 0.6 },
    { url: `${BASE}/contact`,           changeFrequency: "yearly",  priority: 0.5 },
    { url: `${BASE}/en/contact`,        changeFrequency: "yearly",  priority: 0.5 },
    { url: `${BASE}/conditions`,        changeFrequency: "yearly",  priority: 0.3 },
    { url: `${BASE}/en/terms`,          changeFrequency: "yearly",  priority: 0.3 },
    { url: `${BASE}/confidentialite`,   changeFrequency: "yearly",  priority: 0.3 },
    { url: `${BASE}/en/privacy`,        changeFrequency: "yearly",  priority: 0.3 },
  ];

  // ── Region pages FR + EN ─────────────────────────────────────────────────────
  // Défaut optimiste (toutes les régions) — écrasé ci-dessous une fois les
  // comptes actifs connus. Reste tel quel si Supabase est injoignable (ne pas
  // faire échouer le build, voir catch plus bas).
  let regionPages: MetadataRoute.Sitemap = REGIONS.flatMap((region) => [
    { url: `${BASE}/chalets/${region.slug}`,        lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
    { url: `${BASE}/en/cabins/${region.slugEn}`,    lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
  ]);

  let listingPages: MetadataRoute.Sitemap = [];
  let themePages: MetadataRoute.Sitemap = [];
  let cityPages: MetadataRoute.Sitemap = [];
  let comboPages: MetadataRoute.Sitemap = [];

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // content_updated_at (supabase/add-listings-content-updated-at.sql) =
    // dernière modification réelle du contenu. Repli sur created_at si la
    // migration n'est pas encore exécutée — jamais un sitemap vide.
    const baseColumns = "id, region, city, listing_number, custom_slug, created_at";
    type SitemapListingRow = {
      id: string; region: string | null; city: string | null; listing_number: number | null;
      custom_slug: string | null; created_at: string; content_updated_at?: string;
    };
    const fetchListings = (columns: string) =>
      supabase.from("listings").select(columns).eq("is_published", true).order("created_at", { ascending: false })
        .returns<SitemapListingRow[]>();
    let { data: listings, error: listingsError } = await fetchListings(`${baseColumns}, content_updated_at`);
    if (listingsError) ({ data: listings, error: listingsError } = await fetchListings(baseColumns));

    // Supabase ne lève jamais d'exception pour une erreur de requête (colonne
    // inconnue, etc.) — elle retourne { data: null, error } silencieusement,
    // ce que le try/catch autour de ce bloc ne peut pas intercepter. Logué
    // explicitement ici, sinon un futur bug de ce type redevient invisible
    // (voir le bug updated_at/created_at corrigé le 2026-09-18, qui avait
    // vidé tout le sitemap dynamique sans aucune trace nulle part).
    if (listingsError) console.error("sitemap: erreur Supabase sur la requête listings", listingsError);

    // Pages qui listent des chalets (régions, villes, types, combinaisons) :
    // elles changent quand une fiche change — date de la fiche la plus récente.
    for (const l of listings ?? []) {
      const d = new Date(l.content_updated_at ?? l.created_at);
      if (!latestListingChange || d > latestListingChange) latestListingChange = d;
    }

    listingPages = (listings ?? []).flatMap((l) => {
      const lastMod = new Date(l.content_updated_at ?? l.created_at);
      const listingRow = {
        region: l.region as string | null,
        city: l.city as string | null,
        listing_number: l.listing_number as number | null,
        custom_slug: l.custom_slug as string | null,
      };
      const pathFr = buildListingPath(listingRow, "fr");
      const pathEn = buildListingPath(listingRow, "en");
      // Une annonce sans région connue ou sans listing_number (ne devrait
      // arriver que pour une fiche créée avant cette colonne, jamais backfillée)
      // n'a pas de chemin canonique fiable — jamais soumise à Google sous son UUID brut.
      const entries: MetadataRoute.Sitemap = [];
      if (pathFr) entries.push({ url: `${BASE}${pathFr}`, lastModified: lastMod, changeFrequency: "weekly" as const, priority: 0.8 });
      if (pathEn) entries.push({ url: `${BASE}${pathEn}`, lastModified: lastMod, changeFrequency: "weekly" as const, priority: 0.8 });
      return entries;
    });

    // Ville → région (premier match retenu) : la page ville est maintenant
    // rattachée à sa région dans l'URL (/chalets/[région]/[ville]), voir
    // app/chalets/[...segments]/page.tsx.
    const cityToRegionDbValue = new Map<string, string>();
    for (const l of listings ?? []) {
      const city = l.city as string | null;
      const region = l.region as string | null;
      if (!city || !region || !isKnownMunicipality(city)) continue;
      if (!cityToRegionDbValue.has(city)) cityToRegionDbValue.set(city, region);
    }
    cityPages = [...cityToRegionDbValue.entries()].flatMap(([city, regionDbValue]) => {
      const regionConfig = getRegionByDbValue(regionDbValue);
      if (!regionConfig) return [];
      return [
        {
          url: `${BASE}/chalets/${regionConfig.slug}/${slugify(city)}`,
          lastModified: latestListingChange,
          changeFrequency: "weekly" as const,
          priority: 0.75,
        },
        {
          url: `${BASE}/en/cabins/${regionConfig.slugEn}/${slugify(city)}`,
          lastModified: latestListingChange,
          changeFrequency: "weekly" as const,
          priority: 0.75,
        },
      ];
    });

    // Pages thématiques (chiens acceptés, mobilité réduite) : même seuil que
    // les régions (noindex sinon,
    // voir generateMetadata dans app/chalets/[...segments]/page.tsx).
    const { count: dogListingCount } = await supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true)
      .eq("dogs_allowed", true);
    if ((dogListingCount ?? 0) >= MIN_CHALETS_FOR_INDEX) {
      themePages = [
        { url: `${BASE}${DOG_FRIENDLY_PATH_FR}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
        { url: `${BASE}${DOG_FRIENDLY_PATH_EN}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
      ];
    }

    const { count: accessibleCount } = await supabase
      .from("listings")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true)
      .eq("reduced_mobility", true);
    if ((accessibleCount ?? 0) >= MIN_CHALETS_FOR_INDEX) {
      themePages.push(
        { url: `${BASE}${ACCESSIBLE_PATH_FR}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
        { url: `${BASE}${ACCESSIBLE_PATH_EN}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
      );
    }

    // Pages thématiques par équipement (spa, bord de l'eau, billard, borne de
    // recharge, télétravail — lib/amenityLandings.ts) : même seuil.
    const amenityCounts = await countAmenityLandingsWith(supabase);
    for (const landing of AMENITY_LANDINGS) {
      if (amenityCounts[landing.key] < MIN_CHALETS_FOR_INDEX) continue;
      themePages.push(
        { url: `${BASE}${landing.pathFr}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
        { url: `${BASE}${landing.pathEn}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
      );
    }

    // Page « chalets pas chers » : dans le sitemap seulement s'il y a au moins 3 chalets à petit prix ; pages région : 3 chalets et 2 exploitants
    const dealsData = await getDealsData();
    if (computeDealsStats(dealsData.rows, dealsData.updatedAt).nAbordables >= 3) {
      themePages.push(
        { url: `${BASE}${DEALS_PATH_FR}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
        { url: `${BASE}${DEALS_PATH_EN}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.8 },
      );
      for (const d of await indexableDealsRegions()) {
        themePages.push(
          { url: `${BASE}${dealsPath(d.region, "fr")}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
          { url: `${BASE}${dealsPath(d.region, "en")}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
        );
      }
    }

    // Pages région × type et ville × type (lib/comboLandings.ts) : seulement
    // celles qui existent (3 chalets et plus, sinon 404).
    comboPages = allActiveCombos(await getComboIndex()).flatMap((l) => {
      const priority = l.city ? 0.7 : 0.75;
      return [
        ...(!isThemeLandingCityCombo(l) ? [{ url: `${BASE}${comboPath(l.theme, l.region, l.city, false)}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority }] : []),
        ...(!isThemeLandingCityCombo(l) ? [{ url: `${BASE}${comboPath(l.theme, l.region, l.city, true)}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority }] : []),
      ];
    });

    // Pages région et ville du gabarit thème (français et anglais) : mêmes règles d'indexation
    for (const c of [...(await indexableThemeRegions()), ...(await indexableThemeCities())]) {
      comboPages.push(
        { url: `${BASE}${themePath(c.target)}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
        { url: `${BASE}${themePath(c.target, "en")}`, lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
      );
    }

    // Régions sous le seuil : mêmes pages exclues du sitemap qu'en noindex
    // (voir MIN_CHALETS_FOR_INDEX ci-dessus et dans app/chalets/[slug]/page.tsx).
    const activeCountByRegion = new Map<string, number>();
    for (const l of listings ?? []) {
      const region = l.region as string | null;
      if (!region) continue;
      activeCountByRegion.set(region, (activeCountByRegion.get(region) ?? 0) + 1);
    }
    regionPages = getRegionSlugs().flatMap((slug) => {
      const regionConfig = getRegionBySlug(slug);
      const activeCount = regionConfig ? (activeCountByRegion.get(regionConfig.dbValue) ?? 0) : 0;
      if (activeCount < MIN_CHALETS_FOR_INDEX || !regionConfig) return [];
      return [
        { url: `${BASE}/chalets/${regionConfig.slug}`,      lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
        { url: `${BASE}/en/cabins/${regionConfig.slugEn}`,  lastModified: latestListingChange, changeFrequency: "daily" as const, priority: 0.7 },
      ];
    });
  } catch (err) {
    // Don't fail the build if Supabase est injoignable (exception réelle,
    // réseau/auth) — regionPages garde son défaut optimiste (toutes les
    // régions) défini plus haut.
    console.error("sitemap: exception Supabase, repli sur les valeurs par défaut", err);
  }

  // /regions : seulement quand la page est liée et indexable (lib/themeLinks.ts)
  try {
    if ((await getThemeLinkVisibility()).regions) {
      staticPages.push(
        { url: `${BASE}/regions`,    lastModified: latestListingChange, changeFrequency: "weekly", priority: 0.8 },
        { url: `${BASE}/en/regions`, lastModified: latestListingChange, changeFrequency: "weekly", priority: 0.8 },
      );
    }
  } catch (e) {
    console.error("sitemap: visibilité de /regions indisponible", e);
  }

  for (const page of staticPages) {
    if (/\/(en)?$|\/(chalets|en\/cabins)$/.test(page.url)) page.lastModified = latestListingChange;
  }

  return [...staticPages, ...themePages, ...regionPages, ...comboPages, ...cityPages, ...listingPages];
}
