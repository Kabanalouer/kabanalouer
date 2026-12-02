import { getTranslations } from "next-intl/server";
import { formatDecimal } from "@/lib/formatNumber";
import { googleRatingToShow, type GoogleRatingFields } from "@/lib/googleRating";

// Pastille « Google ★ 4,7 · 112 avis » sous le titre de la fiche. Note et nombre d'avis seulement (jamais de texte d'avis),
// avec le nom du lieu Google en infobulle et un lien vers la page d'origine. Rien ne s'affiche sans note fiable.
export default async function GoogleRating({ listing, locale }: { listing: GoogleRatingFields; locale: string }) {
  const shown = googleRatingToShow(listing);
  if (!shown) return null;
  const t = await getTranslations("listing");
  const rating = formatDecimal(shown.rating, locale);

  return (
    <a
      href={shown.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      title={shown.name || undefined}
      aria-label={t("googleRatingAria", { rating, count: shown.count })}
      className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#ebebeb] bg-white px-3.5 py-1.5 text-sm text-charcoal-800 transition-colors hover:bg-charcoal-50"
    >
      <span className="font-semibold">Google</span>
      <svg className="h-3.5 w-3.5 text-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
      </svg>
      <span className="font-semibold">{rating}</span>
      <span className="text-charcoal-500">{t("googleReviewsCount", { count: shown.count })}</span>
      <svg className="h-3 w-3 text-charcoal-400" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
        <path d="M7 13L13 7M8 7h5v5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}
