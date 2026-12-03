import { MIN_GOOGLE_REVIEWS } from "@/lib/googleRating";
import { searchGooglePlacesStrict, type GooglePlace } from "@/lib/googlePlaces";

// Liaison automatique d'une fiche à son lieu Google. Prudente : au moindre doute, aucun lien (mieux vaut pas de note qu'une
// note qui n'est pas la bonne). Un lieu n'est accepté que s'il remplit TOUTES ces conditions :
//   1. c'est un lieu d'hébergement (pas une boutique, une station de ski, une baie…) ;
//   2. il a une note et au moins MIN_GOOGLE_REVIEWS avis ;
//   3. son adresse est dans la ville de la fiche (et près de ses coordonnées si on les a) ;
//   4. son nom ressemble clairement au nom de la fiche ou de l'entreprise (Jaccard des mots significatifs ≥ 0,6).
// Si deux lieux différents sont presque aussi bons, c'est ambigu : aucun lien.

export const NAME_THRESHOLD = 0.6;
export const AMBIGUITY_MARGIN = 0.1;
export const MAX_DISTANCE_KM = 30;

const LODGING_TYPES = new Set([
  "lodging", "cottage", "hotel", "resort_hotel", "guest_house", "bed_and_breakfast", "inn", "camping_cabin",
  "campground", "farmstay", "motel", "hostel", "extended_stay_hotel", "private_guest_room",
]);

// Google ne classe pas toujours un chalet locatif comme « hébergement » : certains n'ont que ces types génériques.
// Un lieu aux types seulement génériques est accepté ; une boutique, une station de ski ou une localité ne l'est jamais.
const GENERIC_TYPES = new Set(["service", "point_of_interest", "establishment"]);

const STOPWORDS = new Set([
  "chalet", "chalets", "cabin", "cabins", "le", "la", "les", "l", "du", "de", "des", "d", "au", "aux", "a", "en", "et",
  "un", "une", "sur", "avec", "the", "and", "of", "spa", "gestion", "inc", "enr", "ltee", "cie", "senc", "corp",
]);

// Mots qui désignent un autre type d'établissement. Si le nom Google en contient un que la fiche n'a pas (« Manoir du Lac
// Sept-Îles » pour « Chalet Tanguay | Lac Sept-Îles », « Parc national du Mont-Orford » pour un chalet près du parc), c'est
// une autre entreprise : aucun lien.
const ENTITY_WORDS = new Set([
  "manoir", "parc", "national", "hotel", "auberge", "camping", "village", "station", "centre", "pourvoirie", "domaine",
  "resort", "ranch",
]);

// Une ville qui a changé de nom (fusion) peut ne pas apparaître dans l'adresse Google : on accepte alors un lieu qui est
// tout près des coordonnées de la fiche.
export const NEAR_KM = 5;

export type MatchListing = {
  title: string | null;
  city: string | null;
  site_name?: string | null;
  latitude?: number | null;
  longitude?: number | null;
};

export type MatchResult =
  | { status: "linked"; place: GooglePlace; score: number }
  | { status: "none" }
  | { status: "ambiguous"; places: GooglePlace[] }
  // Google n'a pas répondu : à réessayer plus tard, jamais à noter comme « aucune correspondance ».
  | { status: "error" };

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(input: string): Set<string> {
  return new Set(normalizeText(input).split(" ").filter((w) => w && !STOPWORDS.has(w)));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let common = 0;
  for (const w of a) if (b.has(w)) common += 1;
  return common / (a.size + b.size - common);
}

// « Le Pic bois – Chalets Évasion » : on essaie chaque morceau (nom du chalet, nom de l'entreprise), plus le nom du site.
export function nameCandidates(listing: MatchListing): string[] {
  const parts = (listing.title ?? "").split(/\s+[|–—-]\s+/).map((p) => p.trim()).filter(Boolean);
  if (listing.site_name) parts.push(listing.site_name.trim());
  return [...new Set(parts)].filter((p) => tokens(p).size > 0);
}

export function nameScore(listing: MatchListing, placeName: string): number {
  const placeTokens = tokens(placeName);
  const candidates = nameCandidates(listing);
  // Chaque morceau seul (nom du chalet, nom de l'entreprise), puis tous les morceaux ensemble (Google nomme parfois le lieu
  // « Chalets Avantage Le Jardin » : l'entreprise et le chalet dans un même nom).
  const together = tokens(candidates.join(" "));
  const direct = candidates.reduce((best, c) => Math.max(best, jaccard(tokens(c), placeTokens)), jaccard(together, placeTokens));

  // Google ajoute parfois la traduction, le numéro CITQ et la ville au nom (« Chalet Cachette Sérendipité/Serendipity Hideaway
  // Citq#317567 Chertsey,QC ») : on compare aussi chaque partie du nom, sans ce bruit. Le meilleur score gagne, donc un nom
  // qui passait déjà ne peut pas être refusé par ce calcul.
  if (!/[/|–—]| - |citq/i.test(placeName)) return direct;
  const cityTokens = tokens(listing.city ?? "");
  const clean = (words: Set<string>) => new Set([...words].filter((w) => !/^\d+$/.test(w) && w !== "citq" && w !== "qc" && !cityTokens.has(w)));
  const placeParts = placeName.split(/[/|–—]| - /).map((p) => clean(tokens(p)));
  const cleanedCandidates = [...candidates.map((c) => clean(tokens(c))), clean(together)];
  let best = direct;
  for (const part of placeParts) for (const c of cleanedCandidates) best = Math.max(best, jaccard(c, part));
  return best;
}

function cityKey(input: string): string {
  return normalizeText(input).replace(/\bsainte\b/g, "ste").replace(/\bsaint\b/g, "st");
}

export function addressInCity(address: string | null, city: string | null): boolean {
  if (!address || !city) return false;
  const c = cityKey(city);
  if (!c) return false;
  return ` ${cityKey(address)} `.includes(` ${c} `);
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function evaluatePlace(listing: MatchListing, place: GooglePlace): { ok: boolean; score: number; reason: string } {
  const score = nameScore(listing, place.name);
  if (place.rating == null || (place.reviewCount ?? 0) < MIN_GOOGLE_REVIEWS) return { ok: false, score, reason: "pas assez d'avis" };
  const lodging = place.types.some((t) => LODGING_TYPES.has(t));
  const onlyGeneric = place.types.length > 0 && place.types.every((t) => GENERIC_TYPES.has(t));
  if (!lodging && !onlyGeneric) return { ok: false, score, reason: "pas un lieu d'hébergement" };
  const km =
    listing.latitude != null && listing.longitude != null && place.latitude != null && place.longitude != null
      ? distanceKm(listing.latitude, listing.longitude, place.latitude, place.longitude)
      : null;
  if (!addressInCity(place.address, listing.city) && !(km != null && km <= NEAR_KM)) return { ok: false, score, reason: "autre ville" };
  if (km != null && km > MAX_DISTANCE_KM) return { ok: false, score, reason: "trop loin" };
  if (score < NAME_THRESHOLD) return { ok: false, score, reason: "nom trop différent" };
  const listingWords = new Set(normalizeText(`${listing.title ?? ""} ${listing.site_name ?? ""}`).split(" "));
  const otherKind = normalizeText(place.name).split(" ").some((w) => ENTITY_WORDS.has(w) && !listingWords.has(w));
  if (otherKind) return { ok: false, score, reason: "autre type d'établissement" };
  return { ok: true, score, reason: "ok" };
}

export function pickMatch(listing: MatchListing, places: GooglePlace[]): MatchResult {
  const accepted = places
    .map((place) => ({ place, ...evaluatePlace(listing, place) }))
    .filter((e) => e.ok)
    .sort((a, b) => b.score - a.score || (b.place.reviewCount ?? 0) - (a.place.reviewCount ?? 0));
  if (accepted.length === 0) return { status: "none" };
  const [best, second] = accepted;
  if (second && second.place.placeId !== best.place.placeId && best.score - second.score < AMBIGUITY_MARGIN) {
    return { status: "ambiguous", places: accepted.map((e) => e.place) };
  }
  return { status: "linked", place: best.place, score: best.score };
}

// Recherches faites chez Google : jusqu'à 2 (une par nom candidat, l'entreprise d'abord), arrêt dès qu'un lien sûr est trouvé.
export function searchQueries(listing: MatchListing): string[] {
  if (!listing.city) return [];
  const candidates = nameCandidates(listing);
  const ordered = [...candidates.slice(1), candidates[0]].filter(Boolean);
  return [...new Set(ordered)].slice(0, 2).map((name) => `${name} ${listing.city}`);
}

// `search` permet de réutiliser les résultats d'une même recherche (plusieurs chalets d'une même entreprise).
export async function findGoogleMatch(
  listing: MatchListing,
  search: (query: string) => Promise<GooglePlace[] | null> = searchGooglePlacesStrict
): Promise<MatchResult> {
  let lastAmbiguous: MatchResult | null = null;
  let failed = false;
  for (const query of searchQueries(listing)) {
    const places = await search(query);
    if (places === null) {
      failed = true;
      continue;
    }
    const result = pickMatch(listing, places);
    if (result.status === "linked") return result;
    if (result.status === "ambiguous") lastAmbiguous = result;
  }
  if (lastAmbiguous) return lastAmbiguous;
  return failed ? { status: "error" } : { status: "none" };
}
