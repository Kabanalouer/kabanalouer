import { getTranslations } from "next-intl/server";
import { formatDecimal } from "@/lib/formatNumber";
import { googleRatingToShow, type GoogleRatingFields } from "@/lib/googleRating";

// Note Google dans l'encadré « Avis » de la fiche : note et nombre d'avis seulement (jamais de texte d'avis), avec un lien vers
// la page d'origine et le nom du lieu Google en infobulle. Rien ne s'affiche sans note fiable.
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
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#ebebeb] bg-white px-5 py-4 transition-colors hover:bg-charcoal-50"
    >
      <span className="text-base font-semibold text-charcoal-800">Google</span>
      <span className="flex items-center gap-3">
        <span className="text-3xl font-semibold leading-none tracking-display text-charcoal-800">{rating}</span>
        <span>
          <span className="flex gap-0.5" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <svg key={i} className={`h-4 w-4 fill-current ${i <= Math.round(shown.rating) ? "text-star" : "text-[#ebebeb]"}`} viewBox="0 0 20 20">
                <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
              </svg>
            ))}
          </span>
          <span className="mt-1 block text-sm text-charcoal-500">{t("googleReviewsCount", { count: shown.count })}</span>
        </span>
      </span>
      <span className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-charcoal-700 underline underline-offset-4">
        {t("googleViewOnGoogle")}
        <svg className="h-3 w-3" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
          <path d="M7 13L13 7M8 7h5v5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </a>
  );
}
