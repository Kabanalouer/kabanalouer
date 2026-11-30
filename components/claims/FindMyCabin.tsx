"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { splitListingTitle } from "@/lib/splitListingTitle";
import { RECRUTEMENT } from "@/content/recrutement";
import type { UnclaimedMatch } from "@/lib/claims/lookup";
import ClaimChoice from "@/components/claims/ClaimChoice";
import { CreateListingLink, NEW_LISTING_PATH, OwnerAccessProvider } from "@/components/devenir-hote/OwnerAccess";

// Page publique « Trouver mon chalet » (sans compte), refonte du 2026-11-29 : une seule recherche (nom du chalet, ville ou lien
// Airbnb), des cartes de résultats « C'est mon chalet », et en colonne latérale les 3 étapes de la réclamation. La logique de
// réclamation (ClaimChoice, routes /api/claims/*) n'a pas changé. Événements de mesure : claim_search, claim_result_click, claim_start
// (claim_complete part de la page d'activation, components/claims/ClaimForms.tsx).

export type SearchType = "nom" | "ville" | "lien";
export type AirbnbState = { link: string; status: "unknown" | "noid" } | null;

export interface FindMyCabinProps {
  q: string;
  // Paramètre ?ville= de l'adresse (ancienne forme), à renvoyer tel quel pour « Voir plus »
  ville: string | null;
  city: string | null;
  searchType: SearchType | null;
  // Les premières fiches (10) ; `total` = nombre de toutes les fiches trouvées
  matches: UnclaimedMatch[];
  total: number;
  airbnb: AirbnbState;
  signedIn: boolean;
}

export default function FindMyCabin(props: FindMyCabinProps) {
  return (
    <OwnerAccessProvider>
      <FindMyCabinInner {...props} />
    </OwnerAccessProvider>
  );
}

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

function FindMyCabinInner({ q, ville, city, searchType, matches: firstMatches, total, airbnb, signedIn }: FindMyCabinProps) {
  const locale = useLocale();
  const isEn = locale === "en";
  const c = RECRUTEMENT[isEn ? "en" : "fr"].find;
  const tx = (s: string) => (isEn ? s : fr(s));
  const [claiming, setClaiming] = useState<UnclaimedMatch | null>(null);
  const [extra, setExtra] = useState<UnclaimedMatch[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const searched = q.length > 0 || !!city;
  // La page porte une clé par recherche : une nouvelle recherche repart de zéro
  const matches = [...firstMatches, ...extra];

  // « Voir plus » : les 10 fiches suivantes de la même recherche (action find-more, mêmes résultats que la page)
  async function showMore() {
    setLoadingMore(true);
    setMoreError(false);
    try {
      const res = await fetch("/api/claims/find-more", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q, ville, offset: matches.length }),
      });
      if (!res.ok) throw new Error("find-more");
      const data = (await res.json()) as { matches: UnclaimedMatch[] };
      setExtra((prev) => {
        const seen = new Set([...firstMatches, ...prev].map((m) => m.id));
        return [...prev, ...data.matches.filter((m) => !seen.has(m.id))];
      });
    } catch {
      setMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  // Une recherche affichée = un événement (type de recherche et nombre de résultats, jamais le texte saisi)
  useEffect(() => {
    if (searched && searchType) trackEvent("claim_search", { type: searchType, results: total });
  }, [searched, searchType, q, city, total]);

  const heading =
    total === 0
      ? null
      : city
        ? fill(total === 1 ? c.resultsCity.one : c.resultsCity.many, { n: total, city })
        : fill(total === 1 ? c.resultsQuery.one : c.resultsQuery.many, { n: total, q });

  return (
    <div className="mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1fr)] gap-[clamp(40px,5vw,56px)] px-[clamp(20px,4vw,64px)] py-[clamp(40px,6vw,56px)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-14">
      {/* ── Colonne principale ── */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">{tx(c.eyebrow)}</p>
        <h1 className="mt-4 text-balance text-[length:clamp(36px,4.6vw,52px)] font-extrabold leading-[1.02] tracking-[var(--tracking-display)] text-charcoal-800">{tx(c.h1)}</h1>
        <p className="mt-5 max-w-[56ch] text-pretty text-[length:clamp(17px,1.6vw,19px)] leading-[1.55] text-[var(--fg-2)]">{tx(c.sub)}</p>

        <form role="search" action={localePath("/trouver-mon-chalet", locale)} method="get" className="mt-8 max-w-[640px]">
          <label htmlFor="find-q" className="sr-only">{tx(c.searchLabel)}</label>
          <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] border border-[var(--border-2)] bg-white p-1.5 shadow-[var(--shadow-xs)] focus-within:shadow-[var(--shadow-focus)] min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-0 min-[480px]:rounded-[var(--radius-pill)] min-[480px]:pl-5">
            <svg className="hidden h-[18px] w-[18px] shrink-0 text-charcoal-400 min-[480px]:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              id="find-q"
              type="search"
              name="q"
              defaultValue={q || city || ""}
              placeholder={c.placeholder}
              autoComplete="off"
              className="h-12 w-full min-w-0 bg-transparent px-3.5 text-base text-charcoal-800 outline-none placeholder:text-charcoal-400 min-[480px]:h-auto min-[480px]:flex-1 min-[480px]:px-3"
            />
            <button
              type="submit"
              className="h-[52px] rounded-[var(--radius-lg)] bg-action px-7 text-[15px] font-bold text-white transition-[background-color,transform] duration-[140ms] hover:bg-action-hover active:scale-[.97] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] min-[480px]:h-auto min-[480px]:whitespace-nowrap min-[480px]:rounded-[var(--radius-pill)] min-[480px]:py-[14px]"
            >
              {tx(c.button)}
            </button>
          </div>
          <p className="mt-3 text-sm text-[var(--fg-3)]">{tx(c.helper)}</p>
        </form>

        {searched && (
          <section className="mt-12" aria-live="polite">
            {/* Lien Airbnb sans fiche : proposer l'import, pré-rempli */}
            {airbnb && (
              <div className="rounded-[var(--radius-xl)] border border-[var(--border-2)] p-6">
                {airbnb.status === "noid" ? (
                  <p className="text-base text-[var(--fg-2)]">{tx(c.airbnbNoId)}</p>
                ) : (
                  <>
                    <p className="text-lg font-bold text-charcoal-800">{tx(c.airbnbUnknown.text)}</p>
                    <CreateListingLink
                      emplacement="trouver_airbnb"
                      target={`${NEW_LISTING_PATH}?airbnb=${encodeURIComponent(airbnb.link)}`}
                      className="mt-4 inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-action px-6 py-[15px] text-[15px] font-bold leading-none text-white transition-colors hover:bg-action-hover focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[480px]:w-full"
                    >
                      {tx(c.airbnbUnknown.button)}
                    </CreateListingLink>
                  </>
                )}
              </div>
            )}

            {matches.length > 0 && (
              <>
                <h2 className="text-[length:clamp(22px,2.6vw,28px)] font-extrabold leading-tight tracking-h2 text-charcoal-800">{tx(heading ?? "")}</h2>
                <ul className="mt-6 flex flex-col gap-4">
                  {matches.map((m) => {
                    const requests = m.pendingRequests ?? 0;
                    return (
                      <li key={m.id} className="flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-2)] bg-white sm:flex-row">
                        <div className="relative aspect-[4/3] w-full shrink-0 bg-[var(--bg-surface-alt)] sm:w-[200px]">
                          {m.photo && <Image src={m.photo} alt="" fill sizes="(min-width: 640px) 200px, 100vw" loading="lazy" className="object-cover" />}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 p-5">
                          <div>
                            <p className="line-clamp-2 text-lg font-bold leading-snug text-charcoal-800">{splitListingTitle(m.title).name}</p>
                            <p className="mt-1 text-sm text-[var(--fg-3)]">{[m.city, tx(c.notClaimed)].filter(Boolean).join(" · ")}</p>
                          </div>
                          {requests >= 1 && (
                            <p className="flex flex-wrap gap-2">
                              <span className="rounded-[var(--radius-pill)] bg-action/10 px-2.5 py-1 text-xs font-bold text-action-press">
                                {fill(requests === 1 ? c.requestsOne : c.requestsMany, { n: requests })}
                              </span>
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                            <button
                              type="button"
                              onClick={() => {
                                trackEvent("claim_start", { type: searchType ?? "nom" });
                                setClaiming(m);
                              }}
                              className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-action px-5 py-3 text-[15px] font-bold leading-none text-white transition-colors hover:bg-action-hover focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[480px]:w-full"
                            >
                              {tx(c.claim)}
                            </button>
                            {m.path && (
                              <a
                                href={m.path}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackEvent("claim_result_click", { type: searchType ?? "nom" })}
                                className="text-sm font-semibold text-link underline-offset-4 hover:underline"
                              >
                                {tx(c.view)}
                              </a>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {matches.length < total && (
                  <div className="mt-6 flex flex-col items-center gap-3">
                    <button
                      type="button"
                      onClick={showMore}
                      disabled={loadingMore}
                      className="inline-flex items-center justify-center rounded-[var(--radius-sm)] border border-[var(--border-2)] bg-white px-7 py-3.5 text-[15px] font-bold leading-none text-charcoal-800 transition-colors hover:bg-[var(--bg-surface-alt)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] disabled:opacity-60 max-[480px]:w-full"
                    >
                      {tx(c.more)}
                    </button>
                    {moreError && <p className="text-sm text-error-600" role="alert">{tx(c.moreError)}</p>}
                  </div>
                )}
              </>
            )}

            {matches.length === 0 && !airbnb && <p className="text-lg text-[var(--fg-2)]">{tx(fill(c.none, { q: q || city || "" }))}</p>}

            <div className="mt-10 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-6 sm:p-8">
              <h2 className="text-xl font-extrabold tracking-h3 text-charcoal-800">{tx(c.missing.title)}</h2>
              <p className="mt-2 max-w-[52ch] text-base leading-[1.6] text-[var(--fg-2)]">{tx(c.missing.body)}</p>
              <CreateListingLink
                emplacement="trouver_resultats"
                target={`${NEW_LISTING_PATH}?verifie=1`}
                className="mt-5 inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-[var(--fg-1)] px-6 py-[15px] text-[15px] font-bold leading-none text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[480px]:w-full"
              >
                {tx(c.missing.button)}
              </CreateListingLink>
            </div>
          </section>
        )}
      </div>

      {/* ── Colonne latérale ── */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
        <div className="section-dark rounded-[var(--radius-xl)] bg-[var(--bg-inverse)] p-[clamp(24px,3vw,32px)]">
          <h2 className="text-[length:clamp(22px,2.4vw,26px)] font-extrabold leading-tight tracking-h3 text-white">{tx(c.steps.title)}</h2>
          <ol className="mt-6 flex flex-col gap-5">
            {c.steps.items.map((s, i) => (
              <li key={s.title} className="flex items-start gap-4">
                <span className="w-6 shrink-0 text-[28px] font-extrabold leading-none tracking-[var(--tracking-display)] text-action-on-dark" aria-hidden="true">{i + 1}</span>
                <div>
                  <h3 className="text-base font-bold text-white">{tx(s.title)}</h3>
                  <p className="mt-1 text-sm leading-[1.55] text-[color:var(--fg-muted-on-inverse)]">{tx(s.text)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <ul className="grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-xl)] bg-[var(--border-2)]">
          {c.tiles.map((t) => (
            <li key={t.label} className="bg-[var(--bg-surface-alt)] p-3 text-center sm:p-4">
              <span className="block whitespace-nowrap text-[length:clamp(20px,2.2vw,26px)] font-extrabold leading-none tracking-h2 text-charcoal-800">{tx(t.value)}</span>
              <span className="mt-1.5 block text-xs leading-snug text-[var(--fg-2)]">{tx(t.label)}</span>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3 rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-4">
          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
            <Image src="/images/a-propos/simon-lemay-portrait.webp" alt={c.help.photoAlt} fill sizes="48px" className="object-cover object-[50%_20%]" />
          </span>
          <p className="text-sm leading-[1.5] text-[var(--fg-2)]">
            {tx(c.help.before)}{" "}
            <Link href={localePath("/contact?sujet=proprio", locale)} className="font-semibold text-link underline-offset-4 hover:underline">
              {tx(c.help.link)}
            </Link>
            {tx(c.help.after)}
          </p>
        </div>
      </aside>

      {claiming && <ClaimDialog match={claiming} signedIn={signedIn} locale={locale} onClose={() => setClaiming(null)} />}
    </div>
  );
}

function ClaimDialog({ match, signedIn, locale, onClose }: { match: UnclaimedMatch; signedIn: boolean; locale: string; onClose: () => void }) {
  const isEn = locale === "en";
  const d = RECRUTEMENT[isEn ? "en" : "fr"].find.dialog;
  const tx = (s: string) => (isEn ? s : fr(s));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="find-claim-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full overflow-y-auto rounded-t-[var(--radius-xl)] bg-white p-6 sm:max-w-lg sm:rounded-[var(--radius-xl)] sm:p-8">
        <h3 id="find-claim-title" className="text-xl font-extrabold tracking-h3 text-charcoal-800">{tx(d.title)}</h3>
        <p className="mt-1 text-sm text-[var(--fg-3)]">{match.title}</p>
        <p className="mt-3 text-base text-[var(--fg-2)]">{tx(d.intro)}</p>
        <div className="mt-6">
          <ClaimChoice listingId={match.id} maskedEmail={match.maskedEmail} locale={locale} signedIn={signedIn} />
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[var(--radius-sm)] border border-[var(--border-2)] bg-white px-5 py-2.5 text-sm font-semibold text-charcoal-800 transition-colors hover:bg-[var(--bg-surface-alt)]"
          >
            {tx(d.close)}
          </button>
        </div>
      </div>
    </div>
  );
}
