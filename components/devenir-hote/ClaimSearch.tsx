"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { fr } from "@/lib/frTypography";
import { localePath } from "@/lib/localePath";
import { CreateListingLink } from "./OwnerAccess";

// Recherche « Trouver ma fiche » de la page /devenir-hote (hero et bannière du bas) : même comportement que celle de
// components/OwnersClaimBanner.tsx (envoi vers /trouver-mon-chalet?q=…, même événement `owner_claim_search`), présentée en pastille.
// « light » : champ à bordure sur fond clair (hero) ; « dark » : champ blanc sur fond sombre (bannière). À utiliser sous <OwnerAccessProvider>.

export interface ClaimSearchTexts {
  searchLabel: string;
  placeholder: string;
  button: string;
  notOnline: string;
  create: string;
}

export default function ClaimSearch({ texts, variant, emplacement, inputId }: { texts: ClaimSearchTexts; variant: "light" | "dark"; emplacement: string; inputId: string }) {
  const locale = useLocale();
  const router = useRouter();
  const [q, setQ] = useState("");
  const isEn = locale === "en";
  const tx = (s: string) => (isEn ? s : fr(s));
  const findPath = localePath("/trouver-mon-chalet", locale);
  const dark = variant === "dark";

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = q.trim();
    trackEvent("owner_claim_search", { has_query: value.length > 0, emplacement });
    router.push(value ? `${findPath}?q=${encodeURIComponent(value)}` : findPath);
  };

  return (
    <div className="flex flex-col gap-3">
      <form
        role="search"
        action={findPath}
        method="get"
        onSubmit={onSubmit}
        className={`flex max-w-[560px] flex-col gap-2 rounded-[var(--radius-xl)] p-1.5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:gap-0 min-[480px]:rounded-[var(--radius-pill)] min-[480px]:pl-5 ${
          dark ? "bg-white shadow-[var(--shadow-lg)]" : "border border-[var(--border-2)] bg-white shadow-[var(--shadow-xs)]"
        } focus-within:shadow-[var(--shadow-focus)]`}
      >
        <label htmlFor={inputId} className="sr-only">{tx(texts.searchLabel)}</label>
        <svg className="hidden h-[18px] w-[18px] shrink-0 text-charcoal-400 min-[480px]:block" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
        <input
          id={inputId}
          type="search"
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={texts.placeholder}
          autoComplete="off"
          className="h-12 w-full min-w-0 bg-transparent px-3.5 text-base text-charcoal-800 outline-none placeholder:text-charcoal-400 min-[480px]:h-auto min-[480px]:flex-1 min-[480px]:px-3"
        />
        <button
          type="submit"
          className="h-[52px] rounded-[var(--radius-lg)] bg-action px-6 text-[15px] font-bold text-white transition-[background-color,transform] duration-[140ms] hover:bg-action-hover active:scale-[.97] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] min-[480px]:h-auto min-[480px]:whitespace-nowrap min-[480px]:rounded-[var(--radius-pill)] min-[480px]:py-[14px]"
        >
          {tx(texts.button)}
        </button>
      </form>
      <p className={`text-sm ${dark ? "text-[color:var(--fg-muted-on-inverse)]" : "text-[var(--fg-3)]"}`}>
        {tx(texts.notOnline)}{" "}
        <CreateListingLink
          emplacement={emplacement}
          className={`-my-3 inline-block py-3 font-bold underline underline-offset-[3px] ${dark ? "text-white" : "text-charcoal-800"}`}
        >
          {tx(texts.create)}
        </CreateListingLink>
      </p>
    </div>
  );
}
