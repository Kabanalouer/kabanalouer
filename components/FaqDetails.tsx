import type { ReactNode } from "react";

// Liste de questions en <details> natifs (les réponses restent dans le HTML, donc lisibles par Google même fermées),
// la 1re ouverte. Partagée par la FAQ de l'accueil (components/home/HomeFaq.tsx) et celle de À propos (app/a-propos/page.tsx).
export interface FaqDetailsItem {
  id: string;
  question: string;
  answer: ReactNode;
}

export default function FaqDetails({ items }: { items: FaqDetailsItem[] }) {
  return (
    <div>
      {items.map((f, i) => (
        <details key={f.id} open={i === 0} className="group border-t border-[var(--border-2)] last:border-b">
          <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-5 py-[22px] [&::-webkit-details-marker]:hidden focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus)] hover:[&_h3]:text-action">
            <h3 className="text-[length:clamp(17px,1.6vw,19px)] font-bold leading-[1.35] tracking-[-0.015em] text-charcoal-800 transition-colors">
              {f.question}
            </h3>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-2)] text-lg leading-none text-charcoal-800" aria-hidden="true">
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">−</span>
            </span>
          </summary>
          <p className="max-w-[68ch] text-pretty pb-5 pr-0 text-base leading-[1.65] text-charcoal-600 sm:pb-6 sm:pr-[52px]">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
