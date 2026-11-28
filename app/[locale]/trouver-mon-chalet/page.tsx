import { getLocale } from "next-intl/server";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import FindMyCabin, { type AirbnbState, type SearchType } from "@/components/claims/FindMyCabin";
import { createClient } from "@/lib/supabase/server";
import { attachPendingRequests, findUnclaimedByAirbnb, findUnclaimedByCity, findUnclaimedByText, type UnclaimedMatch } from "@/lib/claims/lookup";
import { MUNICIPALITIES, getMunicipalityBySlug, type Municipality } from "@/lib/municipalities";
import { rankDestinations, resolveDestination, type DestCandidate } from "@/lib/destinationSearch";
import { normalizeAirbnbInput } from "@/lib/pendingAirbnbImport";
import { RECRUTEMENT } from "@/content/recrutement";

// « Trouver mon chalet » : un proprio sans compte cherche son chalet par nom, ville ou lien Airbnb (?q=, partageable dans un courriel),
// voit les fiches non réclamées et lance la réclamation. L'ancien paramètre ?ville=slug (liste officielle des municipalités) fonctionne encore.
// Refonte du 2026-11-29 : la recherche porte sur le titre ET la ville, sans tenir compte des accents ni des majuscules.

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: RECRUTEMENT[locale === "en" ? "en" : "fr"].find.metaTitle, robots: { index: false, follow: true } };
}

const CITY_CANDIDATES: DestCandidate[] = MUNICIPALITIES.map((m) => ({
  item: { label: m.name, type: "city", value: m.slug },
  names: [m.name],
}));

// Texte libre → municipalité, avec la même règle que les barres de recherche (exacte, seule qui commence par la saisie).
function municipalityFromText(text: string): Municipality | undefined {
  const chosen = resolveDestination(rankDestinations(text, [], CITY_CANDIDATES, { regions: 0, cities: 6 }));
  return chosen ? getMunicipalityBySlug(chosen.value) : undefined;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ ville?: string; q?: string }> }) {
  const [{ ville, q: rawQ }, locale] = await Promise.all([searchParams, getLocale()]);
  const lang = locale === "en" ? "en" : "fr";
  const q = (rawQ ?? "").trim().slice(0, 300);

  let matches: UnclaimedMatch[] = [];
  let city: string | null = null;
  let searchType: SearchType | null = null;
  let airbnb: AirbnbState = null;

  const airbnbLink = q ? normalizeAirbnbInput(q) : null;
  if (airbnbLink) {
    // Lien Airbnb : fiches dont l'adresse d'origine porte le même numéro d'annonce ; sinon on propose l'import, pré-rempli
    searchType = "lien";
    const found = await findUnclaimedByAirbnb(airbnbLink, lang);
    if (found === null) airbnb = { link: airbnbLink, status: "noid" };
    else if (found.length === 0) airbnb = { link: airbnbLink, status: "unknown" };
    else matches = found;
  } else {
    const municipality = ville ? getMunicipalityBySlug(ville) : q ? municipalityFromText(q) : undefined;
    if (municipality) {
      city = municipality.name;
      searchType = "ville";
      matches = await findUnclaimedByCity(municipality.name, lang);
    } else if (q) {
      searchType = "nom";
      matches = await findUnclaimedByText(q, lang);
    }
  }
  matches = await attachPendingRequests(matches);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">
        <FindMyCabin q={q} city={city} searchType={searchType} matches={matches} airbnb={airbnb} signedIn={!!user} />
      </main>
      <Footer />
    </div>
  );
}
