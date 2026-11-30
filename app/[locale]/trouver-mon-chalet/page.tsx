import { getLocale } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FindMyCabin from "@/components/claims/FindMyCabin";
import { createClient } from "@/lib/supabase/server";
import { attachPendingRequests, hydrateUnclaimed } from "@/lib/claims/lookup";
import { FIND_PAGE_SIZE, resolveFind } from "@/lib/claims/findSearch";
import { RECRUTEMENT } from "@/content/recrutement";

// « Trouver mon chalet » : un proprio sans compte cherche son chalet par nom, ville ou lien Airbnb (?q=, partageable dans un courriel),
// voit les fiches non réclamées et lance la réclamation. L'ancien paramètre ?ville=slug (liste officielle des municipalités) fonctionne encore.
// Refonte du 2026-11-29 : la recherche porte sur le titre ET la ville, sans tenir compte des accents ni des majuscules.

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: RECRUTEMENT[locale === "en" ? "en" : "fr"].find.metaTitle, robots: { index: false, follow: true } };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ ville?: string; q?: string }> }) {
  const [{ ville, q: rawQ }, locale] = await Promise.all([searchParams, getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  // Toutes les fiches trouvées sont comptées, mais seules les FIND_PAGE_SIZE premières sont lues : « Voir plus » demande les suivantes.
  const search = await resolveFind(rawQ, ville ?? null, lang);
  const matches = await attachPendingRequests(await hydrateUnclaimed(search.ids.slice(0, FIND_PAGE_SIZE), lang));

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <FindMyCabin
          key={`${search.q}|${ville ?? ""}`}
          q={search.q}
          ville={ville ?? null}
          city={search.city}
          searchType={search.searchType}
          matches={matches}
          total={search.ids.length}
          airbnb={search.airbnb}
          signedIn={!!user}
        />
      </main>
      <Footer />
    </div>
  );
}
