import { MUNICIPALITIES, getMunicipalityBySlug, type Municipality } from "@/lib/municipalities";
import { rankDestinations, resolveDestination, type DestCandidate } from "@/lib/destinationSearch";
import { normalizeAirbnbInput } from "@/lib/pendingAirbnbImport";
import {
  attachPendingRequests,
  findUnclaimedByAirbnb,
  findUnclaimedIdsByCity,
  findUnclaimedIdsByText,
  hydrateUnclaimed,
  type UnclaimedMatch,
} from "@/lib/claims/lookup";

// Recherche de la page « Trouver mon chalet » (nom, ville ou lien Airbnb), partagée entre la page et le bouton « Voir plus » :
// la page affiche FIND_PAGE_SIZE fiches, chaque clic en demande FIND_PAGE_SIZE de plus. Seuls les identifiants de TOUTES les fiches
// trouvées sont calculés ; les photos et détails ne sont lus que pour la tranche affichée.

export const FIND_PAGE_SIZE = 10;

export type FindSearchType = "nom" | "ville" | "lien";
export type FindAirbnb = { link: string; status: "unknown" | "noid" } | null;

export type FindSearch = {
  q: string;
  searchType: FindSearchType | null;
  city: string | null;
  airbnb: FindAirbnb;
  ids: string[];
};

const CITY_CANDIDATES: DestCandidate[] = MUNICIPALITIES.map((m) => ({
  item: { label: m.name, type: "city", value: m.slug },
  names: [m.name],
}));

// Texte libre → municipalité, avec la même règle que les barres de recherche (exacte, seule qui commence par la saisie).
function municipalityFromText(text: string): Municipality | undefined {
  const chosen = resolveDestination(rankDestinations(text, [], CITY_CANDIDATES, { regions: 0, cities: 6 }));
  return chosen ? getMunicipalityBySlug(chosen.value) : undefined;
}

export async function resolveFind(rawQ: string | null | undefined, ville: string | null | undefined, lang: "fr" | "en"): Promise<FindSearch> {
  const q = (rawQ ?? "").trim().slice(0, 300);
  const result: FindSearch = { q, searchType: null, city: null, airbnb: null, ids: [] };

  const airbnbLink = q ? normalizeAirbnbInput(q) : null;
  if (airbnbLink) {
    // Lien Airbnb : fiches dont l'adresse d'origine porte le même numéro d'annonce ; sinon on propose l'import, pré-rempli
    result.searchType = "lien";
    const found = await findUnclaimedByAirbnb(airbnbLink, lang);
    if (found === null) result.airbnb = { link: airbnbLink, status: "noid" };
    else if (found.length === 0) result.airbnb = { link: airbnbLink, status: "unknown" };
    else result.ids = found.map((m) => m.id);
    return result;
  }

  const municipality = ville ? getMunicipalityBySlug(ville) : q ? municipalityFromText(q) : undefined;
  if (municipality) {
    result.city = municipality.name;
    result.searchType = "ville";
    result.ids = await findUnclaimedIdsByCity(municipality.name);
  } else if (q) {
    result.searchType = "nom";
    result.ids = await findUnclaimedIdsByText(q);
  }
  return result;
}

// Une tranche de résultats, avec le nombre de demandes en attente de chaque fiche.
export async function findPage(search: FindSearch, offset: number, lang: "fr" | "en"): Promise<UnclaimedMatch[]> {
  const ids = search.ids.slice(offset, offset + FIND_PAGE_SIZE);
  return attachPendingRequests(await hydrateUnclaimed(ids, lang));
}
