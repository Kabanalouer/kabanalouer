"use client";

import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { fr } from "@/lib/frTypography";
import type { DevenirHoteContent } from "@/lib/devenirHoteContent";
import { CreateListingLink } from "./OwnerAccess";

// Parties interactives de /devenir-hote : calculateur d'économies et barre fixe mobile. (La FAQ est maintenant la liste
// de <details> partagée components/FaqDetails.tsx ; le formulaire d'import Airbnb de la page a été retiré le 2026-10-26.)

function money(value: number, locale: string): string {
  const n = Math.round(value);
  return locale === "en"
    ? `$${n.toLocaleString("en-CA")}`
    : `${n.toLocaleString("fr-CA").replace(/[\s ]/g, " ")} $`;
}

export function SavingsCalculator({ c, locale }: { c: DevenirHoteContent["calculator"]; locale: string }) {
  const isEn = locale === "en";
  const tx = (s: string) => (isEn ? s : fr(s));
  const [price, setPrice] = useState(250);
  const [nights, setNights] = useState(90);
  const trackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fees = price * nights * 0.15;
  // Économie nette : frais évités moins le coût Kabanalouer (0 pendant l'offre).
  const saved = Math.max(0, fees - c.kabanalouerCost);

  // Un seul événement par réglage (après 1 s sans mouvement), pas un par cran du curseur.
  const scheduleTrack = (p: number, n: number) => {
    if (trackTimer.current) clearTimeout(trackTimer.current);
    trackTimer.current = setTimeout(() => {
      trackEvent("lp_hote_calculatrice", { prix_nuit: p, nuits: n, frais_evites: Math.round(p * n * 0.15) });
    }, 1000);
  };
  useEffect(() => () => { if (trackTimer.current) clearTimeout(trackTimer.current); }, []);

  const priceLabel = money(price, locale);
  const nightsLabel = `${nights.toLocaleString(isEn ? "en-CA" : "fr-CA")} ${c.nightsUnit}`;
  const feesLabel = money(fees, locale);
  const savedLabel = money(saved, locale);
  const slider = "h-6 w-full cursor-pointer accent-action focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] [touch-action:pan-y]";

  return (
    <div className="flex flex-col gap-[26px] rounded-[var(--radius-xl)] border border-[var(--border-1)] bg-white p-[clamp(24px,3vw,36px)] shadow-[var(--shadow-sm)]">
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between gap-3 text-[15px]">
          <label htmlFor="calc-price" className="font-semibold text-[var(--fg-2)]">{tx(c.priceLabel)}</label>
          <span className="font-extrabold text-charcoal-800" aria-hidden="true">{priceLabel}</span>
        </div>
        <input
          id="calc-price"
          type="range"
          min={100}
          max={800}
          step={10}
          value={price}
          aria-valuetext={priceLabel}
          onChange={(e) => { const v = +e.target.value; setPrice(v); scheduleTrack(v, nights); }}
          className={slider}
        />
      </div>
      <div className="flex flex-col gap-2.5">
        <div className="flex justify-between gap-3 text-[15px]">
          <label htmlFor="calc-nights" className="font-semibold text-[var(--fg-2)]">{tx(c.nightsLabel)}</label>
          <span className="font-extrabold text-charcoal-800" aria-hidden="true">{nightsLabel}</span>
        </div>
        <input
          id="calc-nights"
          type="range"
          min={10}
          max={2000}
          step={10}
          value={nights}
          aria-valuetext={nightsLabel}
          onChange={(e) => { const v = +e.target.value; setNights(v); scheduleTrack(price, v); }}
          className={slider}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2" aria-live="polite">
        <div className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--bg-surface-alt)] p-[18px]">
          <span className="text-[13px] font-semibold text-[var(--fg-3)]">{tx(c.commissionLabel)}</span>
          <span className="text-[clamp(24px,2.6vw,32px)] font-extrabold leading-none tracking-h2 text-charcoal-800">{feesLabel}</span>
          <span className="text-xs text-[var(--fg-3)]">{tx(c.commissionNote)}</span>
        </div>
        <div className="section-dark flex flex-col gap-1.5 rounded-[var(--radius-lg)] bg-[var(--bg-inverse)] p-[18px]">
          <span className="text-[13px] font-semibold text-[color:var(--fg-eyebrow-on-inverse)]">{tx(c.kabanalouerLabel)}</span>
          <span className="text-[clamp(24px,2.6vw,32px)] font-extrabold leading-none tracking-h2 text-white">{money(c.kabanalouerCost, locale)}</span>
          <span className="text-xs text-[color:var(--fg-muted-on-inverse)]">{tx(c.kabanalouerNote)}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-1)] pt-5">
        <p className="m-0 text-[15px] text-[var(--fg-2)]">
          {tx(c.pocketPre)}
          <strong className="text-lg text-charcoal-800">{savedLabel}{tx(c.pocketPost)}</strong>
        </p>
        <CreateListingLink
          emplacement="calculatrice"
          className="inline-flex items-center justify-center rounded-[var(--radius-sm)] bg-action px-5 py-3.5 text-[15px] font-bold text-white transition-[background-color,transform] duration-[140ms] hover:bg-action-hover active:scale-[0.97] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[480px]:w-full"
        >
          {tx(c.cta)}
        </CreateListingLink>
      </div>
      <p className="m-0 text-xs leading-normal text-[var(--fg-3)]">{tx(c.note)}</p>
    </div>
  );
}

export function StickyCta({ c }: { c: DevenirHoteContent["sticky"] }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden={!visible}
      inert={!visible}
      className={`min-[760px]:hidden fixed inset-x-0 bottom-0 z-[60] flex items-center gap-3 border-t border-[var(--border-1)] bg-white px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] shadow-[var(--shadow-lg)] transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? "translate-y-0 opacity-100" : "translate-y-full opacity-0"
      }`}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-extrabold text-charcoal-800">{c.title}</span>
        <span className="text-xs text-[var(--fg-3)]">{c.subtitle}</span>
      </div>
      <CreateListingLink
        emplacement="barre_mobile"
        className="inline-flex h-12 items-center rounded-[var(--radius-sm)] bg-action px-[18px] text-[15px] font-bold text-white transition-transform active:scale-[0.97]"
      >
        {c.cta}
      </CreateListingLink>
    </div>
  );
}
