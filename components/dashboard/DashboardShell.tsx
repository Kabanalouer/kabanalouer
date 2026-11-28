"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Enveloppe du tableau de bord (app/dashboard/layout.tsx). Sur « Ajouter un chalet » (/dashboard/listings/new), refonte du 2026-11-29 :
// fond blanc au lieu du gris des autres pages, et pas de carte « Une idée ou un problème ? » (elle reste dans le pied de page et
// sur la page Contact). Les autres pages du tableau de bord ne changent pas.
export default function DashboardShell({
  navbar,
  banner,
  feedback,
  bottomNav,
  children,
}: {
  navbar: ReactNode;
  banner: ReactNode;
  feedback: ReactNode;
  bottomNav: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "";
  const isNewListing = /^(\/en)?\/dashboard\/listings\/new\/?$/.test(pathname);
  return (
    <div className={`min-h-screen ${isNewListing ? "bg-white" : "bg-charcoal-50"}`}>
      {navbar}
      <main className="mx-auto max-w-7xl px-4 py-8 pb-24 sm:px-6 md:pb-8 lg:px-8">
        {banner}
        {children}
        {!isNewListing && feedback}
      </main>
      {bottomNav}
    </div>
  );
}
