import { googleRatingToShow, type GoogleRatingFields } from "@/lib/googleRating";

// Note affichée sur les cartes de chalet (règles de Simon, 2026-12-03) : la note des avis Kabanalouer d'abord, à partir de
// 3 avis ; sinon la note Google (3 avis ou plus, règle de lib/googleRating.ts). Jamais une moyenne des deux : ce ne sont pas
// les mêmes voyageurs. Sans note : « Nouveau ».
export const MIN_KABANALOUER_REVIEWS = 3;
// Insigne « Très bien noté » : note de 4,8 et plus. Le minimum de 10 avis évite un insigne sur 3 notes de 5,0.
export const TOP_RATED_MIN_RATING = 4.8;
export const TOP_RATED_MIN_REVIEWS = 10;

export type CardRating = { value: number; count: number };

export function pickCardRating(kabanalouer: { avg: number; count: number } | null, google: GoogleRatingFields): CardRating | null {
  if (kabanalouer && kabanalouer.count >= MIN_KABANALOUER_REVIEWS) {
    return { value: Math.round(kabanalouer.avg * 10) / 10, count: kabanalouer.count };
  }
  const g = googleRatingToShow(google);
  return g ? { value: Math.round(g.rating * 10) / 10, count: g.count } : null;
}

export function isTopRated(rating: CardRating | null | undefined): boolean {
  return !!rating && rating.value >= TOP_RATED_MIN_RATING && rating.count >= TOP_RATED_MIN_REVIEWS;
}
