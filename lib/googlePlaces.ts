// Places API (New) de Google, côté serveur seulement (GOOGLE_PLACES_API_KEY, jamais NEXT_PUBLIC_).
// Sert à relier une fiche à un lieu Google et à lire la note et le nombre d'avis. Aucun texte d'avis n'est demandé ni gardé.
// Les masques de champs (X-Goog-FieldMask) limitent la réponse, et donc le coût, au strict nécessaire.

const BASE = "https://places.googleapis.com/v1";
const TIMEOUT_MS = 8000;

export type GooglePlace = {
  placeId: string;
  name: string;
  address: string | null;
  rating: number | null;
  reviewCount: number | null;
  mapsUrl: string | null;
  types: string[];
  latitude: number | null;
  longitude: number | null;
};

type RawPlace = {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  types?: string[];
  primaryType?: string;
  location?: { latitude?: number; longitude?: number };
};

const SEARCH_FIELDS = "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.googleMapsUri,places.types,places.primaryType,places.location";
const DETAIL_FIELDS = "id,displayName,formattedAddress,rating,userRatingCount,googleMapsUri,types,primaryType,location";

export function googlePlacesConfigured(): boolean {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY);
}

function toPlace(raw: RawPlace): GooglePlace | null {
  if (!raw.id) return null;
  return {
    placeId: raw.id,
    name: raw.displayName?.text ?? "",
    address: raw.formattedAddress ?? null,
    rating: typeof raw.rating === "number" ? raw.rating : null,
    reviewCount: typeof raw.userRatingCount === "number" ? raw.userRatingCount : null,
    mapsUrl: raw.googleMapsUri ?? null,
    types: [...new Set([raw.primaryType, ...(raw.types ?? [])].filter((t): t is string => Boolean(t)))],
    latitude: typeof raw.location?.latitude === "number" ? raw.location.latitude : null,
    longitude: typeof raw.location?.longitude === "number" ? raw.location.longitude : null,
  };
}

async function call(path: string, init: RequestInit & { fieldMask: string }): Promise<unknown | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return null;
  const { fieldMask, ...rest } = init;
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...rest,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": fieldMask,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      console.warn("[googlePlaces] réponse", res.status, path.split("?")[0]);
      return null;
    }
    return await res.json();
  } catch (err) {
    console.warn("[googlePlaces] échec", err instanceof Error ? err.message : err);
    return null;
  }
}

// Recherche par texte (nom + ville), jusqu'à 5 lieux au Canada. Retourne [] si la clé manque ou si Google ne répond pas.
export async function searchGooglePlaces(query: string): Promise<GooglePlace[]> {
  return (await searchGooglePlacesStrict(query)) ?? [];
}

// Comme searchGooglePlaces, mais null quand Google a échoué (panne, clé refusée, quota) : « aucun résultat » (tableau vide)
// et « Google ne répond pas » ne veulent pas dire la même chose pour la liaison automatique.
export async function searchGooglePlacesStrict(query: string): Promise<GooglePlace[] | null> {
  const q = query.trim().slice(0, 200);
  if (q.length < 3) return [];
  const data = (await call("/places:searchText", {
    method: "POST",
    body: JSON.stringify({ textQuery: q, languageCode: "fr", regionCode: "CA", pageSize: 5 }),
    fieldMask: SEARCH_FIELDS,
  })) as { places?: RawPlace[] } | null;
  if (data === null) return null;
  return (data.places ?? []).map(toPlace).filter((p): p is GooglePlace => p !== null);
}

// Note à jour d'un lieu déjà choisi. null si Google ne répond pas ou si le lieu n'existe plus (le plus ancien reste affiché).
export async function getGooglePlace(placeId: string): Promise<GooglePlace | null> {
  if (!/^[A-Za-z0-9_-]{10,200}$/.test(placeId)) return null;
  const data = (await call(`/places/${encodeURIComponent(placeId)}?languageCode=fr`, {
    method: "GET",
    fieldMask: DETAIL_FIELDS,
  })) as RawPlace | null;
  return data ? toPlace(data) : null;
}
