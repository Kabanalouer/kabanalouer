"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { useLocale } from "next-intl";
import { fr } from "@/lib/frTypography";
import type { DevenirHoteContent, Profile } from "@/lib/devenirHoteContent";
import AnchorLink from "@/components/home/AnchorLink";
import ClaimSearch from "./ClaimSearch";

// Colonne de gauche du hero de /devenir-hote : bascule « Je loue mon chalet / Je gère plusieurs chalets » qui change le titre
// et le sous-titre (fondu de 150 ms, aucun si le visiteur réduit les animations), puis la recherche « Trouver ma fiche ».
// `initial` vient de l'adresse (?profil=gestionnaire). Seul le profil choisi est dans le HTML d'origine : un seul <h1>.

const PROFILES: Profile[] = ["proprio", "gestionnaire"];

export default function HeroPanel({ c, initial }: { c: DevenirHoteContent["hero"]; initial: Profile }) {
  const locale = useLocale();
  const isEn = locale === "en";
  const tx = (s: string) => (isEn ? s : fr(s));
  const [profile, setProfile] = useState<Profile>(initial);
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const text = profile === "gestionnaire" ? c.manager : c.owner;
  const labels: Record<Profile, string> = { proprio: c.optOwner, gestionnaire: c.optManager };

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + PROFILES.length) % PROFILES.length;
    setProfile(PROFILES[next]);
    radios.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-[clamp(18px,2vw,26px)]">
      <div role="radiogroup" aria-label={tx(c.switchLabel)} className="inline-flex max-w-full self-start rounded-[var(--radius-pill)] bg-[var(--bg-surface-alt)] p-1">
        {PROFILES.map((p, i) => {
          const active = p === profile;
          return (
            <button
              key={p}
              ref={(el) => { radios.current[i] = el; }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              onClick={() => setProfile(p)}
              onKeyDown={(e) => onKey(e, i)}
              className={`min-h-[44px] whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-[9px] text-[14px] font-bold transition-colors focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] max-[420px]:px-3 max-[420px]:text-[13px] max-[360px]:whitespace-normal max-[360px]:px-2 max-[360px]:leading-tight md:min-h-0 ${
                active ? "bg-[var(--fg-1)] text-white" : "text-charcoal-800 hover:bg-[var(--border-1)]"
              }`}
            >
              {tx(labels[p])}
            </button>
          );
        })}
      </div>

      {/* key : le texte réapparaît en fondu à chaque changement de profil */}
      <div key={profile} className="contact-fade flex flex-col gap-[clamp(18px,2vw,26px)]">
        <h1 className="min-h-[3.92em] text-balance text-[length:clamp(40px,5.6vw,72px)] font-extrabold leading-[.98] tracking-[var(--tracking-display)] text-charcoal-800 min-[600px]:min-h-[2.94em]">
          {tx(text.h1)}
        </h1>
        <p className="min-h-[4.65em] max-w-[50ch] text-pretty text-[length:clamp(17px,1.6vw,19px)] leading-[1.55] text-[var(--fg-2)] min-[600px]:min-h-[3.1em]">{tx(text.sub)}</p>
      </div>

      <ClaimSearch texts={c} variant="light" emplacement="hero" inputId="devenir-hote-search" />

      {profile === "gestionnaire" && (
        <AnchorLink href="#gestionnaires" className="self-start text-sm font-semibold text-link underline-offset-4 hover:underline focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)]">
          {tx(c.managerLink)}
        </AnchorLink>
      )}
    </div>
  );
}
