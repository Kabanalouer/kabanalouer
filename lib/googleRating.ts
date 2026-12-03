// Règle d'affichage de la note Google d'une fiche (partagée entre la fiche publique et le formulaire du proprio).
// Sous ce nombre d'avis, une note n'est pas représentative : on ne l'affiche pas (décision de Simon à confirmer).
export const MIN_GOOGLE_REVIEWS = 10;

export type GoogleRatingFields = {
  google_rating?: number | string | null;
  google_review_count?: number | null;
  google_maps_url?: string | null;
  google_name?: string | null;
  google_place_id?: string | null;
};

export function googleRatingToShow(listing: GoogleRatingFields): { rating: number; count: number; url: string; name: string } | null {
  const rating = listing.google_rating == null ? null : Number(listing.google_rating);
  const count = listing.google_review_count ?? null;
  if (rating == null || Number.isNaN(rating) || count == null || count < MIN_GOOGLE_REVIEWS) return null;
  // Seul un lien Google Maps est suivi : jamais une adresse venue d'ailleurs.
  const url = listing.google_maps_url ?? "";
  if (!/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(url)) return null;
  // Avec l'identifiant du lieu, le lien ouvre directement les avis ; sinon la fiche Google générale.
  const placeId = listing.google_place_id ?? "";
  const reviewsUrl = /^[A-Za-z0-9_-]{10,}$/.test(placeId)
    ? `https://search.google.com/local/reviews?placeid=${encodeURIComponent(placeId)}`
    : url;
  return { rating, count, url: reviewsUrl, name: listing.google_name ?? "" };
}
