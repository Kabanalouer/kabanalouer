"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatDecimal } from "@/lib/formatNumber";
import { isTopRated } from "@/lib/listingRating";
import { useListingRating, useShowNewLabel } from "@/components/ListingRatings";

// Note et insigne des cartes de l'accueil. Mêmes règles que la carte classique (components/ListingCard.tsx) : note Kabanalouer
// dès 3 avis, sinon Google ; « Nouveau » sans note, sauf sur une fiche non revendiquée (rien).

// « ★ 4,7 (34) » ou « ★ Nouveau ». `separator` ajoute un point médian après, seulement quand quelque chose est affiché.
export function RatingInline({ listingId, onDark = false, separator = false, className = "" }: { listingId: string; onDark?: boolean; separator?: boolean; className?: string }) {
  const t = useTranslations("listingCard");
  const locale = useLocale();
  const rating = useListingRating(listingId);
  const showNew = useShowNewLabel(listingId);
  if (!rating && !showNew) return null;
  const muted = onDark ? "text-white/80" : "text-charcoal-400";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap text-sm ${onDark ? "text-white" : "text-charcoal-800"} ${className}`}>
      <svg className="h-3.5 w-3.5 text-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
      </svg>
      {rating ? (
        <>
          <span className="font-semibold">{formatDecimal(rating.value, locale)}</span>
          <span className={muted}>({rating.count})</span>
        </>
      ) : (
        <span className="font-semibold">{t("isNew")}</span>
      )}
      {separator && <span className={`${muted} ml-0.5`} aria-hidden="true">·</span>}
    </span>
  );
}

// Pastille « Très bien noté » en haut à gauche de la photo ; sous la pastille promo quand il y en a une (belowPromo).
export function TopRatedPill({ listingId, belowPromo = false }: { listingId: string; belowPromo?: boolean }) {
  const t = useTranslations("listingCard");
  const rating = useListingRating(listingId);
  if (!isTopRated(rating)) return null;
  return (
    <span className={`absolute left-3 z-10 rounded-[var(--radius-pill)] bg-white/[.94] px-3 py-1 text-xs font-semibold text-charcoal-800 ${belowPromo ? "top-11" : "top-3"}`}>
      {t("topRated")}
    </span>
  );
}
