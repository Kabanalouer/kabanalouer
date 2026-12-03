"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { MIN_GOOGLE_REVIEWS } from "@/lib/googleRating";
import { formatDecimal } from "@/lib/formatNumber";

// Bloc « Note Google » du formulaire de fiche : le proprio cherche son établissement sur Google, choisit le bon lieu et
// confirme. La note s'affiche ensuite sous le titre de la fiche (à partir de MIN_GOOGLE_REVIEWS avis) et se met à jour
// chaque mois toute seule. L'enregistrement est immédiat (route google-place), indépendant du bouton « Enregistrer ».

type Place = { placeId: string; name: string; address: string | null; rating: number | null; reviewCount: number | null; mapsUrl: string | null };
type Linked = { placeId: string; name: string; rating: number | null; reviewCount: number | null; source?: string | null } | null;

const TEXT = {
  fr: {
    intro: (min: number) => `Si votre chalet ou votre entreprise a une fiche Google, sa note s'affichera dans la section Avis de votre annonce, avec un lien vers Google (à partir de ${min} avis). Elle se met à jour automatiquement.`,
    linked: "Lié à",
    auto: "Lien trouvé automatiquement. Si ce n'est pas votre établissement, cliquez sur Changer ou Retirer.",
    reviews: (n: number) => `${n} avis`,
    tooFew: (min: number) => `Cette note ne s'affichera pas sur votre annonce tant qu'il y a moins de ${min} avis.`,
    change: "Changer",
    remove: "Retirer",
    searchLabel: "Chercher sur Google",
    searchPlaceholder: "Nom de l'établissement et ville",
    search: "Chercher",
    searching: "Recherche…",
    choose: "C'est celui-là",
    noResults: "Aucun lieu trouvé. Essayez avec le nom de votre entreprise et la ville.",
    notConfigured: "La recherche Google n'est pas encore disponible. Revenez bientôt.",
    noRating: "Pas de note",
    saved: "Lieu Google enregistré.",
    removed: "Lien avec Google retiré.",
    error: "Une erreur est survenue. Réessayez.",
    verify: "Vérifiez que c'est bien votre établissement : la note affichée sera la sienne.",
  },
  en: {
    intro: (min: number) => `If your cabin or business has a Google listing, its rating will appear in the Reviews section of your listing, with a link to Google (from ${min} reviews). It updates automatically.`,
    linked: "Linked to",
    auto: "Link found automatically. If this isn't your business, click Change or Remove.",
    reviews: (n: number) => `${n} reviews`,
    tooFew: (min: number) => `This rating won't show on your listing while it has fewer than ${min} reviews.`,
    change: "Change",
    remove: "Remove",
    searchLabel: "Search on Google",
    searchPlaceholder: "Business name and city",
    search: "Search",
    searching: "Searching…",
    choose: "This is the one",
    noResults: "No place found. Try your business name and the city.",
    notConfigured: "Google search isn't available yet. Check back soon.",
    noRating: "No rating",
    saved: "Google place saved.",
    removed: "Google link removed.",
    error: "Something went wrong. Please try again.",
    verify: "Make sure it's really your business: the rating shown will be theirs.",
  },
} as const;

function Star() {
  return (
    <svg className="h-3.5 w-3.5 text-star" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.8 4.8 17.6l1-5.8L1.5 7.7l5.9-.9L10 1.5z" />
    </svg>
  );
}

export default function GooglePlacePicker({ listingId, initial, defaultQuery }: { listingId: string; initial: Linked; defaultQuery: string }) {
  const locale = useLocale();
  const L = locale === "en" ? "en" : "fr";
  const tx = TEXT[L];

  const [linked, setLinked] = useState<Linked>(initial);
  const [searching, setSearching] = useState(false);
  const [open, setOpen] = useState(!initial);
  const [query, setQuery] = useState(defaultQuery);
  const [results, setResults] = useState<Place[] | null>(null);
  const [configured, setConfigured] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  async function search() {
    setSearching(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/google-place?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error("search");
      const data = (await res.json()) as { places: Place[]; configured: boolean };
      setConfigured(data.configured);
      setResults(data.places);
    } catch {
      setMessage({ kind: "error", text: tx.error });
    } finally {
      setSearching(false);
    }
  }

  async function choose(place: Place) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/google-place`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placeId: place.placeId }),
      });
      if (!res.ok) throw new Error("save");
      setLinked({ placeId: place.placeId, name: place.name, rating: place.rating, reviewCount: place.reviewCount, source: "owner" });
      setOpen(false);
      setResults(null);
      setMessage({ kind: "ok", text: tx.saved });
    } catch {
      setMessage({ kind: "error", text: tx.error });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/google-place`, { method: "DELETE" });
      if (!res.ok) throw new Error("remove");
      setLinked(null);
      setOpen(true);
      setMessage({ kind: "ok", text: tx.removed });
    } catch {
      setMessage({ kind: "error", text: tx.error });
    } finally {
      setBusy(false);
    }
  }

  const tooFew = linked && (linked.reviewCount ?? 0) < MIN_GOOGLE_REVIEWS;
  const inputCls = "w-full rounded-[10px] border border-[#ebebeb] bg-white px-3.5 py-2.5 text-base text-charcoal-800 focus:outline-none focus:ring-2 focus:ring-primary/30";
  const actionBtn = "inline-flex items-center justify-center rounded-full bg-action px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-action-hover active:bg-action-press disabled:opacity-60";
  const quietBtn = "inline-flex items-center justify-center rounded-full border border-[#ebebeb] bg-white px-4 py-2 text-sm font-semibold text-charcoal-800 transition-colors hover:bg-charcoal-50 disabled:opacity-60";

  return (
    <div className="space-y-3">
      <p className="text-sm text-charcoal-500">{tx.intro(MIN_GOOGLE_REVIEWS)}</p>

      {linked && (
        <div className="rounded-[12px] border border-[#ebebeb] p-4">
          <p className="text-sm text-charcoal-500">{tx.linked}</p>
          <p className="mt-0.5 text-base font-semibold text-charcoal-800">{linked.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-charcoal-700">
            {linked.rating != null ? (
              <>
                <Star />
                <span className="font-semibold">{formatDecimal(linked.rating, locale)}</span>
                <span className="text-charcoal-500">· {tx.reviews(linked.reviewCount ?? 0)}</span>
              </>
            ) : (
              <span className="text-charcoal-500">{tx.noRating}</span>
            )}
          </p>
          {linked.source === "auto" && <p className="mt-2 text-sm text-charcoal-500">{tx.auto}</p>}
          {tooFew && <p className="mt-2 text-sm text-warning-600">{tx.tooFew(MIN_GOOGLE_REVIEWS)}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={quietBtn} disabled={busy} onClick={() => setOpen((v) => !v)}>{tx.change}</button>
            <button type="button" className={quietBtn} disabled={busy} onClick={remove}>{tx.remove}</button>
          </div>
        </div>
      )}

      {open && (
        <div className="space-y-3">
          <div>
            <label htmlFor="google-place-query" className="mb-1.5 block text-sm font-medium text-charcoal-700">{tx.searchLabel}</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="google-place-query"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(); } }}
                placeholder={tx.searchPlaceholder}
                className={inputCls}
              />
              <button type="button" className={actionBtn} disabled={searching || query.trim().length < 3} onClick={() => void search()}>
                {searching ? tx.searching : tx.search}
              </button>
            </div>
          </div>

          {!configured && <p className="text-sm text-charcoal-500">{tx.notConfigured}</p>}
          {configured && results && results.length === 0 && <p className="text-sm text-charcoal-500">{tx.noResults}</p>}
          {results && results.length > 0 && (
            <>
              <p className="text-sm text-charcoal-500">{tx.verify}</p>
              <ul className="space-y-2">
                {results.map((p) => (
                  <li key={p.placeId} className="flex flex-col gap-2 rounded-[12px] border border-[#ebebeb] p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-charcoal-800">{p.name}</p>
                      {p.address && <p className="truncate text-sm text-charcoal-500">{p.address}</p>}
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm text-charcoal-700">
                        {p.rating != null ? (
                          <>
                            <Star />
                            <span className="font-semibold">{formatDecimal(p.rating, locale)}</span>
                            <span className="text-charcoal-500">· {tx.reviews(p.reviewCount ?? 0)}</span>
                          </>
                        ) : (
                          <span className="text-charcoal-500">{tx.noRating}</span>
                        )}
                      </p>
                    </div>
                    <button type="button" className={`${actionBtn} shrink-0`} disabled={busy} onClick={() => void choose(p)}>{tx.choose}</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {message && (
        <p className={`text-sm ${message.kind === "ok" ? "text-success-600" : "text-error-600"}`} role="status">{message.text}</p>
      )}
    </div>
  );
}
