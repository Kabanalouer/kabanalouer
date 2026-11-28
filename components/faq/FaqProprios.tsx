"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useLocale } from "next-intl";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import AnchorLink from "@/components/home/AnchorLink";
import { FAQ_PROPRIOS, type FaqProprioCategory } from "@/content/faqProprios";

// FAQ proprios (/faq-hotes) : en-tête + recherche en direct, sommaire des catégories qui suit le défilement (colonne collante dès 1024 px,
// rangée de pastilles collante en dessous), liste de <details> natifs (les réponses restent dans le HTML même fermées),
// liens profonds (#est-ce-vraiment-gratuit ouvre la question) et copie du lien d'une question au survol.
// Mise en page des <details> : mêmes lignes séparatrices et bouton rond + / − que components/FaqDetails.tsx (pages thème).

const WRAP = "mx-auto w-full max-w-[1280px] px-[clamp(20px,4vw,48px)]";
const PAD_X = "clamp(20px,4vw,48px)";
// Hauteur de l'en-tête du site (mesurée au montage) : la rangée de pastilles se colle dessous et les ancres s'arrêtent sous elle
const SCROLL_MT_SMALL = "scroll-mt-[calc(var(--faq-top)+72px)]";
const SCROLL_MT_LARGE = "lg:scroll-mt-[calc(var(--faq-top)+24px)]";

function normalize(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export default function FaqProprios() {
  const locale = useLocale();
  const isEn = locale === "en";
  const c = FAQ_PROPRIOS[isEn ? "en" : "fr"];
  const tx = (s: string) => (isEn ? s : fr(s));
  const [q, setQ] = useState("");
  const [active, setActive] = useState(c.categories[0].id);
  const [toast, setToast] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);

  const query = normalize(q.trim());
  const categories: FaqProprioCategory[] = useMemo(() => {
    if (!query) return c.categories;
    return c.categories
      .map((cat) => ({ ...cat, items: cat.items.filter((it) => normalize(`${it.q} ${it.a}`).includes(query)) }))
      .filter((cat) => cat.items.length > 0);
  }, [c.categories, query]);
  const total = categories.reduce((n, cat) => n + cat.items.length, 0);

  // Hauteur de l'en-tête collant du site
  useEffect(() => {
    const set = () => {
      const h = document.querySelector("nav")?.getBoundingClientRect().height ?? 64;
      rootRef.current?.style.setProperty("--faq-top", `${Math.round(h)}px`);
    };
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);

  // Catégorie visible : la dernière dont le haut a dépassé la ligne de lecture
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const top = (document.querySelector("nav")?.getBoundingClientRect().height ?? 64) + 140;
        let current = categories[0]?.id;
        for (const cat of categories) {
          const el = document.getElementById(cat.id);
          if (el && el.getBoundingClientRect().top <= top) current = cat.id;
        }
        if (current) setActive(current);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [categories]);

  // Pastille active visible dans la rangée qui défile
  useEffect(() => {
    const el = pillsRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [active]);

  // Lien profond : ouvre la question visée et défile jusqu'à elle (à l'arrivée et quand l'ancre change)
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      if (el instanceof HTMLDetailsElement) el.open = true;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    };
    const t = setTimeout(go, 50);
    window.addEventListener("hashchange", go);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", go);
    };
  }, []);

  function copyLink(id: string) {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setToast(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(false), 1800);
  }

  const helpCard = (
    <div className="rounded-[var(--radius-xl)] bg-[var(--bg-surface-alt)] p-5">
      <div className="flex items-center gap-3">
        <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
          <Image src="/images/a-propos/simon-lemay-portrait.webp" alt={c.help.photoAlt} fill sizes="48px" className="object-cover object-[50%_20%]" />
        </span>
        <p className="text-base font-bold leading-snug text-charcoal-800">{tx(c.help.title)}</p>
      </div>
      <p className="mt-3 text-sm leading-[1.55] text-[var(--fg-2)]">{tx(c.help.text)}</p>
      <Link
        href={localePath("/contact?sujet=proprio", locale)}
        className="mt-4 inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-action px-5 py-3 text-sm font-bold leading-none text-white transition-colors hover:bg-action-hover active:bg-action-press focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[480px]:w-full"
      >
        {tx(c.help.button)}
      </Link>
    </div>
  );

  return (
    <div ref={rootRef} style={{ ["--faq-top" as string]: "64px" }}>
      {/* ── 1.1 En-tête + recherche ── */}
      <header className={`${WRAP} pb-[clamp(28px,4vw,48px)] pt-[clamp(40px,6vw,80px)]`}>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary">{tx(c.header.eyebrow)}</p>
        <h1 className="mt-4 max-w-[18ch] text-balance text-[length:clamp(36px,5vw,64px)] font-extrabold leading-none tracking-[-0.045em] text-charcoal-800">{tx(c.header.h1)}</h1>
        <p className="mt-5 max-w-[56ch] text-pretty text-lg leading-[1.55] text-[var(--fg-2)]">{tx(c.header.sub)}</p>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-8 flex max-w-[600px] items-center gap-3 rounded-[var(--radius-pill)] border border-[var(--border-2)] bg-white px-5 shadow-[var(--shadow-xs)] focus-within:border-[var(--fg-1)] focus-within:shadow-[var(--shadow-focus)]">
          <svg className="h-[18px] w-[18px] shrink-0 text-charcoal-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <label htmlFor="faq-search" className="sr-only">{tx(c.search.label)}</label>
          <input
            id="faq-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tx(c.search.placeholder)}
            autoComplete="off"
            className="h-[54px] w-full min-w-0 bg-transparent text-base text-charcoal-800 outline-none placeholder:text-charcoal-400"
          />
        </form>
        <p className="sr-only" role="status" aria-live="polite">{query ? (isEn ? `${total} answers` : `${total} réponses`) : ""}</p>
      </header>

      {/* Pastilles des catégories : sous 1024 px, collées sous l'en-tête du site */}
      {total > 0 && (
        <div
          ref={pillsRef}
          className="sticky top-[var(--faq-top)] z-30 flex gap-2 overflow-x-auto border-b border-[var(--border-1)] bg-white/95 py-3 backdrop-blur [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
          style={{ paddingInline: PAD_X }}
          role="navigation"
          aria-label={tx(c.toc.label)}
        >
          {categories.map((cat) => (
            <AnchorLink
              key={cat.id}
              href={`#${cat.id}`}
              className={`shrink-0 whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] ${
                cat.id === active ? "bg-[var(--fg-1)] text-white" : "bg-[var(--bg-surface-alt)] text-charcoal-800"
              }`}
            >
              <span data-cat={cat.id}>{tx(cat.title)}</span>
            </AnchorLink>
          ))}
        </div>
      )}

      {/* ── 1.2 Corps ── */}
      <div className={`${WRAP} pb-[clamp(48px,6vw,80px)] pt-8 lg:pt-4`}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-[clamp(40px,6vw,96px)]">
          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--faq-top)+24px)] flex flex-col gap-8">
              <nav aria-label={tx(c.toc.label)}>
                <ul className="flex flex-col">
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <AnchorLink
                        href={`#${cat.id}`}
                        className={`block border-l-2 py-2 pl-4 text-[15px] font-semibold transition-colors hover:text-[var(--fg-1)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] ${
                          cat.id === active ? "border-[var(--fg-1)] text-[var(--fg-1)]" : "border-transparent text-[var(--fg-3)]"
                        }`}
                      >
                        {tx(cat.title)}
                      </AnchorLink>
                    </li>
                  ))}
                </ul>
              </nav>
              {helpCard}
            </div>
          </aside>

          <div className="flex flex-col gap-14">
            {total === 0 && (
              <p className="text-lg text-[var(--fg-2)]">
                {tx(c.search.none)}{" "}
                <Link href={localePath("/contact?sujet=proprio", locale)} className="font-semibold text-link underline-offset-4 hover:underline">
                  {tx(c.search.noneLink)}
                </Link>
                .
              </p>
            )}
            {categories.map((cat, ci) => (
              <section key={cat.id} id={cat.id} className={`${SCROLL_MT_SMALL} ${SCROLL_MT_LARGE}`}>
                <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.03em] text-charcoal-800">{tx(cat.title)}</h2>
                <div className="mt-5">
                  {cat.items.map((it, ii) => (
                    <details
                      key={it.id}
                      id={it.id}
                      open={query ? true : ci === 0 && ii === 0}
                      className={`group border-t border-[var(--border-2)] last:border-b ${SCROLL_MT_SMALL} ${SCROLL_MT_LARGE}`}
                    >
                      <summary className="group/sum flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
                        <span className="flex min-w-0 items-center gap-2">
                          <h3 className="text-[18px] font-bold leading-[1.35] tracking-[-0.01em] text-charcoal-800 transition-colors group-hover/sum:text-action">{tx(it.q)}</h3>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              copyLink(it.id);
                            }}
                            aria-label={tx(c.linkLabels.copy)}
                            title={tx(c.linkLabels.copy)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-charcoal-400 opacity-0 transition-opacity hover:text-charcoal-800 focus-visible:opacity-100 focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] group-hover/sum:opacity-100 max-md:hidden"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                            </svg>
                          </button>
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-2)] text-lg leading-none text-charcoal-800" aria-hidden="true">
                          <span className="group-open:hidden">+</span>
                          <span className="hidden group-open:inline">−</span>
                        </span>
                      </summary>
                      <div className="pb-6 sm:pr-[52px]">
                        <p className="max-w-[66ch] text-pretty text-base leading-[1.65] text-[var(--fg-2)]">{tx(it.a)}</p>
                        {it.band && (
                          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-base font-bold text-charcoal-800">
                            {it.band.map((b, i) => (
                              <li key={b} className="flex items-center gap-5">
                                {i > 0 && <span className="text-charcoal-300" aria-hidden="true">·</span>}
                                {tx(b)}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        {/* Carte d'aide : en bas de la page sous 1024 px */}
        <div className="mt-14 lg:hidden">{helpCard}</div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-[var(--radius-pill)] bg-[var(--bg-inverse)] px-4 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-lg)] transition-opacity duration-150 ${toast ? "opacity-100" : "opacity-0"}`}
      >
        {toast ? tx(c.linkLabels.copied) : ""}
      </div>
    </div>
  );
}
