import Image from "next/image";
import ContactButton from "./ContactButton";
import { localizedBio, type BioFields } from "@/lib/bio";
import { getTranslations, getLocale } from "next-intl/server";
import { formatDecimal } from "@/lib/formatNumber";
import Link from "next/link";
import { localePath } from "@/lib/localePath";
import { websiteDisplayHost } from "@/lib/url";

interface Props {
  host: { id: string; name: string; avatar_url: string; created_at: string; website_url?: string | null } & BioFields;
  reviewCount: number;
  avgRating: number;
  responseRate: number | null;
  avgResponseMs: number | null;
  listingId: string;
  listingTitle: string;
  currentUserId: string | null;
  currentUserHasAvatar?: boolean;
  isOwner?: boolean;
}

// Lien secondaire vers le site du proprio : rel « ugc nofollow » pour ne rien
// transmettre au SEO de kabanalouer.ca (contenu écrit par un utilisateur).
function HostWebsiteLink({ url, label, newTab }: { url: string; label: string; newTab: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="ugc nofollow noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-base font-medium text-primary underline underline-offset-4 decoration-primary/40 hover:decoration-primary break-all"
    >
      {label}
      <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
      </svg>
      <span className="sr-only">{newTab}</span>
    </a>
  );
}

export default async function HostCard({
  host, reviewCount, avgRating, responseRate, avgResponseMs,
  listingId, listingTitle, currentUserId, currentUserHasAvatar, isOwner,
}: Props) {
  const [t, tListing, locale] = await Promise.all([
    getTranslations("hostCard"),
    getTranslations("listing"),
    getLocale(),
  ]);

  function responseSpeedLabel(avgMs: number): string {
    if (avgMs < 3_600_000) return t("responseSpeedHour");
    if (avgMs < 14_400_000) return t("responseSpeedHours");
    return t("responseSpeedDay");
  }

  function seniority(): string {
    const months =
      (new Date().getFullYear() - new Date(host.created_at).getFullYear()) * 12 +
      (new Date().getMonth() - new Date(host.created_at).getMonth());
    if (months < 1) return t("seniorityNew");
    if (months < 12) return t("seniorityMonths", { months });
    const y = Math.floor(months / 12);
    return y === 1 ? t("seniorityYear") : t("seniorityYears", { y });
  }

  const displayBio = localizedBio(host, locale);
  const websiteHost = websiteDisplayHost(host.website_url);

  return (
    // Zone proprio mise en valeur sur fond gris pâle (2026-10-07) ; la carte
    // profil à gauche passe en blanc pour ressortir sur ce fond.
    <div className="bg-charcoal-50 rounded-2xl p-5 sm:p-8">
      <h2 className="text-heading-2 font-semibold text-charcoal-800 mb-5">{t("heading")}</h2>

      <div className="flex flex-col sm:flex-row gap-5">
        {/* ── Left: host card ── */}
        <div className="bg-white rounded-2xl p-6 flex flex-col items-center text-center sm:w-56 shrink-0 shadow-[0_1px_4px_rgba(35,30,22,0.08)]">
          <div className="w-24 h-24 rounded-full bg-charcoal-100 overflow-hidden flex items-center justify-center mb-3">
            {host.avatar_url ? (
              <Image
                src={host.avatar_url}
                alt={host.name}
                width={96}
                height={96}
                className="object-cover w-full h-full"
              />
            ) : (
              <span className="text-charcoal-600 font-bold text-3xl">
                {(host.name?.[0] ?? "?").toUpperCase()}
              </span>
            )}
          </div>

          <p className="font-bold text-xl text-charcoal-800 leading-tight">
            {host.name?.split(" ")[0] ?? t("ownerLabel")}
          </p>
          <p className="text-sm text-charcoal-400 mb-5">{t("ownerLabel")}</p>

          {/* Stats */}
          <div className="w-full border-t border-[#ebebeb] pt-4 space-y-2.5">
            {reviewCount > 0 ? (
              <div className="text-sm text-charcoal-500">{t("reviewsCount", { count: reviewCount })}</div>
            ) : (
              <div className="text-sm text-charcoal-400">{t("noReviews")}</div>
            )}
            {avgRating > 0 && (
              <div className="flex items-center justify-center gap-1 text-sm text-charcoal-700">
                <svg className="w-4 h-4 text-star fill-current shrink-0" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-bold text-charcoal-800 text-base">{formatDecimal(avgRating, locale)}</span>
              </div>
            )}
            <div className="text-sm text-charcoal-500">{seniority()}</div>
          </div>
        </div>

        {/* ── Right: info + contact ── */}
        <div className="flex-1 min-w-0">
          <h3 className="text-heading-3 font-semibold text-charcoal-800 mb-4">{t("presentation")}</h3>
          {displayBio && (
            <p className="text-base text-charcoal-600 leading-relaxed whitespace-pre-line mb-4">{displayBio}</p>
          )}
          <div className="space-y-3 mb-6 text-base text-charcoal-700">
            {responseRate !== null && (
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-charcoal-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <span>
                  {t("responseRateLabel")} :{" "}
                  <span className="font-semibold">{responseRate}&nbsp;%</span>
                </span>
              </div>
            )}
            {avgResponseMs !== null && (
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-charcoal-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
                </svg>
                <span>{responseSpeedLabel(avgResponseMs)}</span>
              </div>
            )}
          </div>
          {isOwner ? (
            <div className="rounded-xl bg-white border border-[#ebebeb] p-4 text-center">
              <p className="text-base font-semibold text-charcoal-800">{tListing("isYourCabin")}</p>
              <p className="text-sm text-charcoal-500 mt-1">{tListing("ownListingNote")}</p>
              <Link
                href={localePath(`/dashboard/listings/${listingId}/edit`, locale)}
                className="mt-4 inline-flex items-center justify-center bg-action text-white px-5 py-2.5 rounded-full text-sm font-semibold hover:bg-action-hover transition-colors"
              >
                {tListing("editListingCta")}
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
              <div className="w-full sm:w-auto sm:min-w-[240px]">
                <ContactButton
                  listingId={listingId}
                  hostId={host.id}
                  hostName={host.name ?? tListing("fallbackOwnerName")}
                  listingTitle={listingTitle}
                  currentUserId={currentUserId}
                  currentUserHasAvatar={currentUserHasAvatar}
                />
              </div>
              {websiteHost && host.website_url && <HostWebsiteLink url={host.website_url} label={websiteHost} newTab={t("websiteNewTab")} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
