"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { trackEvent } from "@/lib/analytics";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { RECRUTEMENT } from "@/content/recrutement";
import { createBlankListing, submitImportRequest, type ImportState } from "@/app/dashboard/listings/new/actions";
import { clearPendingAirbnbImport, normalizeAirbnbInput, readPendingAirbnbImport } from "@/lib/pendingAirbnbImport";

// « Ajouter un chalet » (/dashboard/listings/new), refonte du 2026-11-29 : l'import Airbnb est l'option principale, la création à partir
// de zéro est à côté, puis une bande « Une fois en ligne ». L'import et la création manuelle fonctionnent comme avant (mêmes actions
// serveur). Événements de mesure : listing_new_choice, airbnb_import_start / _success / _error ; listing_create reste envoyé comme avant.

const initialState: ImportState = { status: "idle" };

// Format accepté : airbnb.<domaine>/rooms/… (le serveur lit le numéro d'annonce après /rooms/)
function isAirbnbRoomLink(normalized: string | null): boolean {
  return !!normalized && /airbnb\.[a-z.]+\/rooms\/[^\s/]+/i.test(normalized);
}

const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

function ManualSubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center rounded-[var(--radius-sm)] border-[1.5px] border-[var(--fg-1)] bg-white px-6 py-[14px] text-[15px] font-bold leading-none text-charcoal-800 transition-colors hover:bg-[var(--bg-surface-alt)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? pendingLabel : label}
    </button>
  );
}

export default function NewListingStepZero({ initialImportUrl = null }: { initialImportUrl?: string | null }) {
  const locale = useLocale();
  const isEn = locale === "en";
  const c = RECRUTEMENT[isEn ? "en" : "fr"].create;
  const tx = (s: string) => (isEn ? s : fr(s));
  const router = useRouter();
  const [state, importAction, isPending] = useActionState(submitImportRequest, initialState);
  const [link, setLink] = useState("");
  const [touched, setTouched] = useState(false);
  const [rights, setRights] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Lien venu de la page « Trouver mon chalet » (?airbnb=), de /devenir-hote (?import=) ou du relais localStorage : prérempli.
  // Pas de défilement ni de focus : la page s'ouvre toujours en haut (le focus ouvrait le clavier sur mobile).
  useEffect(() => {
    const url = initialImportUrl ?? readPendingAirbnbImport();
    if (url) setLink((cur) => cur || url);
  }, [initialImportUrl]);

  const normalized = normalizeAirbnbInput(link);
  const valid = isAirbnbRoomLink(normalized);
  const showInvalid = touched && link.trim().length > 0 && !valid;

  // Import terminé : le proprio arrive directement sur son brouillon pour le compléter et le publier lui-même.
  useEffect(() => {
    if (state.status !== "success" && state.status !== "duplicate") return;
    if (state.status === "success") {
      trackEvent("airbnb_import_success");
      trackEvent("listing_create", { method: "import_airbnb" });
    }
    clearPendingAirbnbImport();
    const flag = state.status === "duplicate" ? "duplicate" : "1";
    router.push(localePath(`/dashboard/listings/${state.listingId}/edit?imported=${flag}`, locale));
  }, [state, router, locale]);

  useEffect(() => {
    if (state.status === "error") trackEvent("airbnb_import_error", { error_type: state.code ?? "unknown" });
  }, [state]);

  if (state.status === "success" || state.status === "duplicate") {
    const dup = state.status === "duplicate";
    return (
      <div className="mx-auto max-w-lg py-16 text-center">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-success-100">
          <svg className="h-7 w-7 text-success-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="mb-3 text-2xl font-extrabold tracking-h2 text-charcoal-800">{tx(dup ? c.success.duplicateTitle : c.success.title)}</h2>
        <p className="leading-relaxed text-[var(--fg-2)]">{tx(dup ? c.success.duplicateText : c.success.text)}</p>
      </div>
    );
  }

  const total = c.steps.length;

  return (
    <div className="flex flex-col gap-[clamp(40px,5vw,56px)] pb-8">
      {/* ── En-tête : titre + indicateur d'étapes ── */}
      <header className="grid items-end gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:gap-10">
        <div>
          <h1 className="text-balance text-[length:clamp(34px,4.4vw,48px)] font-extrabold leading-[1.02] tracking-[var(--tracking-display)] text-charcoal-800">{tx(c.h1)}</h1>
          <p className="mt-4 max-w-[48ch] text-pretty text-[length:clamp(16px,1.5vw,18px)] leading-[1.55] text-[var(--fg-2)]">{tx(c.sub)}</p>
        </div>
        <div>
          <ol className="hidden flex-wrap items-center gap-1.5 min-[640px]:flex" aria-label={tx(fill(c.stepOf, { n: 1, total }))}>
            {c.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-1.5" aria-current={i === 0 ? "step" : undefined}>
                {i > 0 && <span className="text-charcoal-300" aria-hidden="true">›</span>}
                <span className={`rounded-[var(--radius-pill)] px-3 py-1.5 text-[13px] font-semibold ${i === 0 ? "bg-[var(--fg-1)] text-white" : "text-[var(--fg-3)]"}`}>{tx(s)}</span>
              </li>
            ))}
          </ol>
          <div className="min-[640px]:hidden">
            <p className="text-sm font-semibold text-charcoal-800">{tx(fill(c.stepOf, { n: 1, total }))}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border-1)]" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={1}>
              <div className="h-full rounded-full bg-[var(--fg-1)]" style={{ width: `${(1 / total) * 100}%` }} />
            </div>
          </div>
        </div>
      </header>

      {/* ── Deux options : l'import d'abord ── */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="rounded-[var(--radius-xl)] border-2 border-[var(--fg-1)] bg-white p-[clamp(24px,3vw,32px)]" aria-labelledby="import-title">
          <span className="inline-flex rounded-[var(--radius-pill)] bg-action px-3 py-1 text-xs font-bold text-white">{tx(c.import.badge)}</span>
          <h2 id="import-title" className="mt-4 text-[length:clamp(24px,2.6vw,30px)] font-extrabold leading-tight tracking-h2 text-charcoal-800">{tx(c.import.title)}</h2>
          <p className="mt-3 max-w-[52ch] text-pretty text-base leading-[1.6] text-[var(--fg-2)]">{tx(c.import.text)}</p>

          <form
            action={importAction}
            onSubmit={() => {
              trackEvent("listing_new_choice", { choice: "import" });
              trackEvent("airbnb_import_start");
            }}
            className="mt-6 flex flex-col gap-4"
            noValidate
          >
            <input type="hidden" name="listing_url" value={normalized ?? ""} />
            <div>
              <label htmlFor="listing-url" className="mb-1.5 block text-sm font-semibold text-charcoal-800">{tx(c.import.label)}</label>
              <input
                ref={inputRef}
                id="listing-url"
                type="text"
                inputMode="url"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={link}
                onChange={(e) => setLink(e.target.value)}
                onBlur={() => setTouched(true)}
                placeholder={c.import.placeholder}
                aria-invalid={showInvalid}
                aria-describedby={showInvalid ? "listing-url-error" : undefined}
                disabled={isPending}
                className="w-full rounded-[var(--radius-sm)] border border-[var(--border-2)] bg-white px-[14px] py-[13px] text-base text-charcoal-800 placeholder:text-charcoal-400 transition-colors focus:border-[var(--fg-1)] focus:outline-none focus:shadow-[var(--shadow-focus)] disabled:opacity-60"
              />
              {showInvalid && <p id="listing-url-error" className="mt-1.5 text-sm text-error-600">{tx(c.import.invalid)}</p>}
            </div>

            <label className="group flex cursor-pointer items-start gap-3 text-sm leading-[1.5] text-[var(--fg-2)]">
              <input type="checkbox" name="photos_rights_confirmed" checked={rights} onChange={(e) => setRights(e.target.checked)} disabled={isPending} className="peer sr-only" />
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 transition-colors peer-focus-visible:shadow-[var(--shadow-focus)] ${rights ? "border-[var(--fg-1)] bg-[var(--fg-1)]" : "border-charcoal-300 bg-white"}`} aria-hidden="true">
                {rights && (
                  <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6l3 3 5-5" />
                  </svg>
                )}
              </span>
              <span>{tx(c.import.rights)}</span>
            </label>

            {state.status === "error" && (
              <p role="alert" className="rounded-[var(--radius-lg)] border border-error-100 bg-error-50 px-4 py-3 text-sm text-error-600">
                {state.message}
              </p>
            )}

            <div>
              <button
                type="submit"
                disabled={!valid || !rights || isPending}
                className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-sm)] bg-action px-7 py-[15px] text-[15px] font-bold leading-none text-white transition-colors hover:bg-action-hover active:bg-action-press focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] disabled:cursor-not-allowed disabled:opacity-50 max-[480px]:w-full"
              >
                {isPending && (
                  <svg className="h-4 w-4 shrink-0 animate-spin" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {tx(isPending ? c.import.pending : c.import.button)}
              </button>
              {isPending && (
                <div role="status" className="mt-3">
                  <p className="text-sm font-semibold text-charcoal-800">{tx(c.import.pendingSub)}</p>
                  <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--border-1)]">
                    <div className="h-full w-1/2 animate-[progressSlide_1.2s_ease-in-out_infinite] rounded-full bg-[var(--fg-1)]" />
                  </div>
                </div>
              )}
            </div>
          </form>
        </section>

        <div className="flex flex-col gap-5">
          <section className="flex flex-1 flex-col rounded-[var(--radius-xl)] border border-[var(--border-2)] bg-white p-[clamp(24px,3vw,32px)]" aria-labelledby="manual-title">
            <h2 id="manual-title" className="text-[length:clamp(22px,2.4vw,26px)] font-extrabold leading-tight tracking-h2 text-charcoal-800">{tx(c.manual.title)}</h2>
            <p className="mt-3 flex-1 text-pretty text-base leading-[1.6] text-[var(--fg-2)]">{tx(c.manual.text)}</p>
            <form action={createBlankListing} onSubmit={() => { trackEvent("listing_new_choice", { choice: "manuel" }); trackEvent("listing_create", { method: "manuel" }); }} className="mt-6">
              <ManualSubmitButton label={tx(c.manual.button)} pendingLabel={tx(c.manual.pending)} />
            </form>
          </section>

          <section className="rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-[clamp(24px,3vw,32px)]">
            <h2 className="text-lg font-extrabold tracking-h3 text-charcoal-800">{tx(c.multi.title)}</h2>
            <p className="mt-2 text-pretty text-[15px] leading-[1.6] text-[var(--fg-2)]">{tx(c.multi.text)}</p>
            <Link href={localePath("/contact?sujet=proprio", locale)} className="mt-4 inline-block text-[15px] font-bold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
              {tx(c.multi.link)}
            </Link>
          </section>
        </div>
      </div>

      {/* ── Une fois en ligne ── */}
      <ul className="section-dark grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-xl)] bg-white/10 min-[480px]:grid-cols-2 min-[768px]:grid-cols-4">
        {c.band.map((b) => (
          <li key={b.title} className="bg-[var(--bg-inverse)] p-[clamp(20px,2.4vw,28px)]">
            <h3 className="text-base font-bold text-white">{tx(b.title)}</h3>
            <p className="mt-1.5 text-sm leading-[1.5] text-[color:var(--fg-muted-on-inverse)]">{tx(b.text)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
