"use client";

import { createContext, useContext, useMemo } from "react";
import type { CardRating } from "@/lib/listingRating";
import type { ListingRatingsMap } from "@/lib/listingRatings";

// Les notes de toutes les fiches, fournies une fois par le serveur (app/layout.tsx) : chaque carte de chalet, quelle que soit la
// liste (recherche, carte, accueil, favoris, régions…), lit la sienne ici sans que chaque page ait à les charger.
const RatingsContext = createContext<ListingRatingsMap>({});

export function ListingRatingsProvider({ ratings, children }: { ratings: ListingRatingsMap; children: React.ReactNode }) {
  const value = useMemo(() => ratings, [ratings]);
  return <RatingsContext.Provider value={value}>{children}</RatingsContext.Provider>;
}

export function useListingRating(listingId: string): CardRating | null {
  const entry = useContext(RatingsContext)[listingId];
  return entry && entry[1] > 0 ? { value: entry[0], count: entry[1] } : null;
}

// « Nouveau » à la place de la note : jamais sur une fiche non revendiquée (marquée [0, 0] par lib/listingRatings.ts).
export function useShowNewLabel(listingId: string): boolean {
  const entry = useContext(RatingsContext)[listingId];
  return !entry;
}
