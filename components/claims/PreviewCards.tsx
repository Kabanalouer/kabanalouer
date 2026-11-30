"use client";

import { useState } from "react";
import Image from "next/image";
import type { PreviewCard } from "@/lib/claims/previewCards";

// Cartes de la liste d'aperçu privé : les premières arrivent de la page, « Voir plus » demande les 10 suivantes au serveur
// (action preview-more, vérifie le jeton). Les libellés viennent de la page (next-intl, côté serveur).

export default function PreviewCards({
  initial,
  total,
  jeton,
  labels,
}: {
  initial: PreviewCard[];
  total: number;
  jeton: string;
  labels: { view: string; untitled: string; more: string; moreError: string };
}) {
  const [cards, setCards] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function showMore() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/claims/preview-more", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jeton, offset: cards.length }),
      });
      if (!res.ok) throw new Error("preview-more");
      const data = (await res.json()) as { cards: PreviewCard[] };
      setCards((prev) => {
        const seen = new Set(prev.map((c) => c.id));
        return [...prev, ...data.cards.filter((c) => !seen.has(c.id))];
      });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {cards.map((l) => (
          <li key={l.id} className="overflow-hidden rounded-[16px] border border-[#ebebeb] bg-white">
            <a href={l.href} className="block group">
              <div className="relative aspect-[4/3] bg-charcoal-100">
                {l.photo && <Image src={l.photo} alt="" fill sizes="(min-width: 640px) 380px, 100vw" className="object-cover" />}
              </div>
              <div className="p-4">
                <p className="text-base font-semibold text-charcoal-800 group-hover:underline underline-offset-4">{l.title || labels.untitled}</p>
                {l.place && <p className="mt-0.5 text-sm text-charcoal-500">{l.place}</p>}
                <p className="mt-3 text-sm font-semibold text-primary">{labels.view}</p>
              </div>
            </a>
          </li>
        ))}
      </ul>
      {cards.length < total && (
        <div className="mt-6 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={showMore}
            disabled={loading}
            className="inline-flex items-center justify-center rounded-full border border-[#ebebeb] bg-white px-7 py-3 text-base font-semibold text-charcoal-800 transition-colors hover:bg-charcoal-50 disabled:opacity-60"
          >
            {labels.more}
          </button>
          {error && <p className="text-sm text-error-600" role="alert">{labels.moreError}</p>}
        </div>
      )}
    </>
  );
}
