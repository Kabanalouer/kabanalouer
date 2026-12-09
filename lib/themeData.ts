import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { normalizePhotos } from "@/lib/photo";
import { kerouLevelOf } from "@/lib/accessibility";
import { GROUP_THEME_MIN_CAPACITY, THEME_AMENITY_IDS, sortRows, teleMatches, type ThemeRow } from "@/lib/themeStats";

// Lecture des fiches d'un thème pour les pages thème (cache 24 h, comme demandé). Client service, côté serveur
// seulement : le courriel au dossier (privé) sert uniquement à repérer un même exploitant, il n'est jamais renvoyé.

type Raw = Record<string, unknown>;

type AmenityEntry = { id?: unknown; details?: Record<string, unknown> };

function amenityEntries(amenities: unknown): AmenityEntry[] {
  return Array.isArray(amenities) ? (amenities.filter((a) => a && typeof a === "object") as AmenityEntry[]) : [];
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

export function rowFromDb(raw: Raw): ThemeRow {
  const entries = amenityEntries(raw.amenities);
  const lakeEntry = entries.find((a) => a.id === "acces-lac");
  const boatsEntry = entries.find((a) => a.id === "embarcations");
  const acces = str(lakeEntry?.details?.acces);
  const lakeBoatsFree = lakeEntry?.details?.locationEmbarcations === true && lakeEntry?.details?.gratuitPayant === "Gratuit";
  const boatsFree = boatsEntry?.details?.gratuitPayant === "Gratuit";
  const spaEntry = entries.find((a) => a.id === "spa");
  const spaAcces = str(spaEntry?.details?.acces);
  const spaCap = Number(spaEntry?.details?.capacite);
  const spaYear = spaEntry?.details?.disponibleAnnee;
  const saunaEntry = entries.find((a) => a.id === "sauna");
  const saunaAcces = str(saunaEntry?.details?.acces);
  const wifiDetails = entries.find((a) => a.id === "wifi")?.details;
  const wsEntry = entries.find((a) => a.id === "espace-travail");
  const netRaw = str(wifiDetails?.connexion);
  const cellRaw = str(wifiDetails?.cellulaire);
  const wsRaw = str(wsEntry?.details?.espace);
  const evEntry = entries.find((a) => a.id === "borne-recharge-vr");
  const evNiveau = str(evEntry?.details?.niveau);
  const evConn = str(evEntry?.details?.connecteur);
  const evRecharge = str(evEntry?.details?.recharge);
  const billiardEntry = entries.find((a) => a.id === "table-billard");
  const billiardAcces = str(billiardEntry?.details?.acces);
  const site = str(raw.site_name);
  const email = str(raw.claim_email);
  return {
    id: String(raw.id),
    title: String(raw.title ?? ""),
    titleEn: str(raw.title_en),
    region: String(raw.region ?? ""),
    city: str(raw.city),
    price: Number(raw.price_low),
    priceOnRequest: !!raw.price_on_request,
    capacity: Number(raw.capacity),
    bedrooms: Number(raw.bedrooms),
    // 5 premières photos : la carte n'en montre pas plus et le cache reste léger
    photos: normalizePhotos(raw.photos).slice(0, 5).map((p) => p.url),
    listingNumber: typeof raw.listing_number === "number" ? raw.listing_number : null,
    customSlug: str(raw.custom_slug),
    lat: typeof raw.latitude === "number" ? raw.latitude : null,
    lng: typeof raw.longitude === "number" ? raw.longitude : null,
    rank: Number(raw.unclaimed_rank ?? 0),
    score: Number(raw.score ?? 0),
    createdAt: String(raw.created_at ?? ""),
    ownerKey: (site ?? email ?? String(raw.host_id ?? raw.id)).toLowerCase(),
    direct: entries.some((a) => a.id === "bord-eau"),
    lake: !!lakeEntry,
    lakeAccess: acces === "Privé" ? "prive" : acces === "Public" ? "public" : null,
    beach: lakeEntry?.details?.plage === true,
    boats: lakeBoatsFree || boatsFree,
    dogs: raw.dogs_allowed === true,
    spa: !!spaEntry,
    spaAccess: spaAcces === "Privé" ? "prive" : spaAcces === "Partagé" ? "partage" : null,
    spaPlaces: Number.isFinite(spaCap) && spaCap > 0 ? spaCap : null,
    spaYear: typeof spaYear === "boolean" ? spaYear : null,
    sauna: !!saunaEntry,
    saunaAccess: saunaAcces === "Privé" ? "prive" : saunaAcces === "Partagé" ? "partage" : null,
    acc: raw.reduced_mobility === true,
    accFeatures: Array.isArray(raw.accessibility_features) ? (raw.accessibility_features as unknown[]).filter((x): x is string => typeof x === "string") : [],
    kerouel: kerouLevelOf(raw.amenities),
    ws: !!wsEntry,
    wsKind: wsRaw === "Pièce fermée" ? "piece" : wsRaw === "Coin bureau" ? "coin" : wsRaw === "Table de travail" ? "table" : null,
    weekly: wsEntry?.details?.semaine === true,
    monthly: wsEntry?.details?.mois === true,
    net: netRaw === "Fibre optique" ? "fibre" : netRaw === "Câble" ? "cable" : netRaw?.startsWith("Satellite") ? "satellite" : netRaw === "Cellulaire" ? "cellulaire" : netRaw === "DSL" ? "dsl" : netRaw === "Aucune" ? "aucun" : null,
    down: typeof wifiDetails?.descente === "number" && wifiDetails.descente > 0 ? wifiDetails.descente : null,
    up: typeof wifiDetails?.televersement === "number" && wifiDetails.televersement > 0 ? wifiDetails.televersement : null,
    cell: cellRaw === "Bonne" ? "bonne" : cellRaw === "Faible" ? "faible" : cellRaw === "Aucune" ? "aucune" : null,
    ev: !!evEntry,
    evLevel: evNiveau?.startsWith("Niveau 1") ? 1 : evNiveau?.startsWith("Niveau 2") ? 2 : evNiveau?.startsWith("Niveau 3") ? 3 : null,
    evConnector: evConn === "J1772" ? "j1772" : evConn === "Tesla" ? "tesla" : evConn === "Les deux" ? "both" : null,
    evFee: evRecharge === "Incluse" ? "included" : evRecharge === "Frais en plus" ? "paid" : null,
    evExclusive: typeof evEntry?.details?.exclusive === "boolean" ? (evEntry.details.exclusive as boolean) : null,
    billiard: !!billiardEntry,
    billiardAccess: billiardAcces === "Privé" ? "prive" : billiardAcces === "Partagé" ? "partage" : null,
    games: entries.some((a) => a.id === "babyfoot" || a.id === "table-ping-pong" || a.id === "arcades"),
    pool: entries.some((a) => a.id === "piscine-interieure" || a.id === "piscine-exterieure"),
    poolIndoor: entries.some((a) => a.id === "piscine-interieure"),
    poolOutdoor: entries.some((a) => a.id === "piscine-exterieure"),
    poolPrivate: entries.some((a) => (a.id === "piscine-interieure" || a.id === "piscine-exterieure") && a.details?.acces === "Privé"),
    dogMax: typeof raw.dogs_max === "number" ? raw.dogs_max : null,
    dogSize: raw.dogs_size_limit === "small" || raw.dogs_size_limit === "medium" || raw.dogs_size_limit === "all" ? raw.dogs_size_limit : null,
    dogFee: raw.dogs_fee_type === "free" || raw.dogs_fee_type === "per_night" || raw.dogs_fee_type === "per_stay" ? raw.dogs_fee_type : null,
    dogFeeAmount: typeof raw.dogs_fee_amount === "number" ? raw.dogs_fee_amount : null,
  };
}

export function rowMatchesTheme(r: ThemeRow, slug: string): boolean {
  if (slug === "chiens-acceptes") return r.dogs;
  if (slug === "teletravail") return teleMatches(r);
  if (slug === "accessible-mobilite-reduite") return r.acc;
  if (slug === "avec-piscine") return r.pool;
  if (slug === "groupe-20-personnes") return r.capacity >= GROUP_THEME_MIN_CAPACITY;
  const ids = THEME_AMENITY_IDS[slug] ?? [];
  return (ids.includes("bord-eau") && r.direct) || (ids.includes("acces-lac") && r.lake) || (ids.includes("spa") && r.spa) || (ids.includes("sauna") && r.sauna) || (ids.includes("table-billard") && r.billiard) || (ids.includes("borne-recharge-vr") && r.ev);
}

const COLUMNS =
  "id, title, title_en, region, city, price_low, price_on_request, capacity, bedrooms, photos, amenities, listing_number, custom_slug, unclaimed_rank, score, created_at, site_name, claim_email, host_id, reduced_mobility, accessibility_features, dogs_allowed, dogs_max, dogs_size_limit, dogs_fee_type, dogs_fee_amount, latitude, longitude";

async function fetchThemeRows(slug: string): Promise<{ rows: ThemeRow[]; updatedAt: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
  // Quelques centaines de fiches publiées : une page de résultats suffit (limite PostgREST : 1000).
  const { data, error } = await supabase
    .from("listings")
    .select(COLUMNS)
    .eq("is_published", true)
    .eq("is_test", false)
    .limit(1000);
  if (error) console.error("themeData: erreur Supabase", error);
  const rows = ((data ?? []) as unknown as Raw[]).map(rowFromDb).filter((r) => rowMatchesTheme(r, slug));
  return { rows: sortRows(rows), updatedAt: new Date().toISOString() };
}

// Même données pour tous les visiteurs : mises en cache 24 h (l'argument `slug` fait partie de la clé).
export const getThemeData = unstable_cache(fetchThemeRows, ["theme-data-v9"], { revalidate: 86400 });
