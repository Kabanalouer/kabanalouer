// Essais : la liaison automatique à un lieu Google reste prudente. Cas inspirés de l'estimation du 2026-12-02 (station de ski,
// boutique fermée, baie). Valeurs inventées, aucun appel à Google. Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { addressInCity, nameCandidates, nameScore, pickMatch, searchQueries } from "@/lib/googleMatch";
import type { GooglePlace } from "@/lib/googlePlaces";

function place(over: Partial<GooglePlace>): GooglePlace {
  return {
    placeId: "ChIJexemple0000", name: "Chalets Évasion", address: "177 Rue des Cèdres, Entrelacs, QC J0T 2E0",
    rating: 4.9, reviewCount: 380, mapsUrl: "https://maps.google.com/?cid=1", types: ["lodging"], latitude: 46.11, longitude: -74.04,
    ...over,
  };
}

const evasion = { title: "Le Pic bois – Chalets Évasion", city: "Entrelacs", latitude: 46.1103, longitude: -74.039 };

test("liaison : le nom de l'entreprise après le tiret suffit", () => {
  const r = pickMatch(evasion, [place({})]);
  assert.equal(r.status, "linked");
});

test("liaison : nom Google bilingue avec numéro CITQ et ville (Cachette Sérendipité)", () => {
  const cachette = place({
    placeId: "ChIJcachette00", name: "Chalet Cachette Sérendipité/Serendipity Hideaway Citq#317567 Chertsey,QC",
    address: "1755 Chem. du Lac David E, Chertsey, QC J0K 3K0", rating: 5, reviewCount: 35, types: ["lodging", "hotel", "point_of_interest"], latitude: 46.0829, longitude: -73.946,
  });
  const listing = { title: "Cachette Sérendipité | Lac, ski, patin et raquette", city: "Chertsey", site_name: "Chalet Cachette Sérendipité", latitude: 46.082877, longitude: -73.9460269 };
  assert.equal(pickMatch(listing, [cachette]).status, "linked");
  // Le nettoyage ne doit pas faire passer un autre chalet de la même ville.
  const autre = place({ placeId: "ChIJautre00000", name: "Chalet Lac Bleu/Blue Lake Cottage Citq#111111 Chertsey,QC", address: "10 Rue X, Chertsey, QC", reviewCount: 40 });
  assert.equal(pickMatch(listing, [autre]).status, "none");
});

test("liaison : une station de ski n'est jamais acceptée", () => {
  const tremblant = place({ placeId: "ChIJstation000", name: "Tremblant", address: "1000 Chem. des Voyageurs, Mont-Tremblant, QC", types: ["ski_resort", "tourist_attraction"], reviewCount: 9895 });
  assert.equal(pickMatch({ title: "Retraite de luxe à Tremblant | Piscine privée", city: "Mont-Tremblant" }, [tremblant]).status, "none");
});

test("liaison : une boutique ou une entreprise de gestion n'est pas un hébergement", () => {
  const boutique = place({ placeId: "ChIJboutique0", name: "Les Belles du Lac", types: ["gift_shop"], address: "490 Rue Principale, Piopolis, QC" });
  assert.equal(pickMatch({ title: "La Maison du Lac – Les Belles du Lac", city: "Piopolis" }, [boutique]).status, "none");
});

test("liaison : une autre ville est refusée, même avec le même nom", () => {
  const autreVille = place({ address: "325 Rang St Jacques, Sainte-Christine-d'Auvergne, QC", name: "Au Chalet en Bois Rond" });
  assert.equal(pickMatch({ title: "Chalet 059 – Chalets Bois Rond", city: "Lac-Supérieur" }, [autreVille]).status, "none");
});

test("liaison : pas assez d'avis ou pas de note, rien", () => {
  assert.equal(pickMatch(evasion, [place({ reviewCount: 9 })]).status, "none");
  assert.equal(pickMatch(evasion, [place({ rating: null })]).status, "none");
});

test("liaison : un nom plus long qui contient le nôtre n'est pas assez proche", () => {
  const long = place({ name: "Bois Rond, Sauna, Spa Avec Vue Sur Tremblant", address: "82 Chem. Roseaux, Lac-Supérieur, QC" });
  assert.equal(pickMatch({ title: "Chalet 059 – Chalets Bois Rond", city: "Lac-Supérieur" }, [long]).status, "none");
});

test("liaison : deux lieux presque aussi bons = ambigu, aucun lien", () => {
  const a = place({ placeId: "ChIJaaaaaaaaa", name: "Chalets Évasion" });
  const b = place({ placeId: "ChIJbbbbbbbbb", name: "Les Chalets Évasion" });
  assert.equal(pickMatch(evasion, [a, b]).status, "ambiguous");
  // Un nom plus long (score 0,5) est écarté par la règle du nom : le bon lieu reste lié sans ambiguïté.
  const longer = place({ placeId: "ChIJccccccccc", name: "Chalets Évasion Entrelacs" });
  assert.equal(pickMatch(evasion, [a, longer]).status, "linked");
});

test("liaison : trop loin des coordonnées de la fiche, refusé", () => {
  assert.equal(pickMatch({ ...evasion, latitude: 48.7, longitude: -64.2 }, [place({})]).status, "none");
});

test("liaison : un lieu aux types seulement génériques est accepté, pas une localité ni une station", () => {
  assert.equal(pickMatch(evasion, [place({ types: ["service", "point_of_interest", "establishment"] })]).status, "linked");
  assert.equal(pickMatch(evasion, [place({ types: ["locality", "political"] })]).status, "none");
  assert.equal(pickMatch(evasion, [place({ types: ["service", "ski_resort"] })]).status, "none");
});

test("liaison : un parc ou un manoir voisin n'est pas notre établissement", () => {
  const parc = place({ placeId: "ChIJparc00000", name: "Parc national du Mont-Orford", address: "3321 Chem. du Parc, Orford, QC", types: ["campground", "lodging"], reviewCount: 4847 });
  assert.equal(pickMatch({ title: "Le 144 - Chalets Chéribourg - SPA - Parc du Mont Orford", city: "Orford" }, [parc]).status, "none");
  const manoir = place({ placeId: "ChIJmanoir000", name: "Manoir du Lac Sept-Îles", address: "3679 Chem. du Lac-Sept-Îles, Saint-Raymond, QC" });
  assert.equal(pickMatch({ title: "Chalet Tanguay - 20 personnes | Lac Sept-Îles", city: "Saint-Raymond" }, [manoir]).status, "none");
  // Mais si la fiche porte elle-même ce mot, c'est bien le même établissement.
  const lacSimon = place({ placeId: "ChIJmanoir111", name: "Le manoir du Lac-Simon", address: "938 Chem. du Tour-du-Lac, Chénéville, QC" });
  assert.equal(pickMatch({ title: "Manoir du Lac Simon – Chalets Galaxia", city: "Chénéville" }, [lacSimon]).status, "linked");
});

test("liaison : « Inc » dans le nom Google ne compte pas", () => {
  const arseneault = place({ name: "Chalets Arseneault Inc", address: "2208-G QC-125, Notre-Dame-de-la-Merci, QC" });
  assert.equal(pickMatch({ title: "Chalet Spa Le Héron – Chalets Arseneault", city: "Notre-Dame-de-la-Merci" }, [arseneault]).status, "linked");
});

test("liaison : le nom Google qui réunit l'entreprise et le chalet est reconnu", () => {
  const avantage = place({ name: "Les Chalets Avantage Le Jardin, chalet locatif", address: "6013 Chem. du Lac-Sept-Îles, Saint-Raymond, QC" });
  assert.equal(pickMatch({ title: "Le Jardin – Chalets Avantage", city: "Saint-Raymond" }, [avantage]).status, "linked");
});

test("liaison : ville renommée par une fusion, acceptée si le lieu est tout près des coordonnées", () => {
  const lacDesIles = place({ name: "Ô Lac des îles - Chalet - Cottage", address: "1139 QC-309, Lac-des-Îles, QC J0W 1J0", latitude: 46.4317, longitude: -75.5107 });
  const fiche = { title: "Le Signal – Ô Lac des Îles", city: "Saint-Aimé-du-Lac-des-Îles", latitude: 46.433, longitude: -75.51 };
  assert.equal(pickMatch(fiche, [lacDesIles]).status, "linked");
  assert.equal(pickMatch({ ...fiche, latitude: 46.6, longitude: -75.3 }, [lacDesIles]).status, "none");
});

test("liaison : Saint / St et accents dans la ville", () => {
  assert.equal(addressInCity("1 Rue X, St-Côme, QC J0K", "Saint-Côme"), true);
  assert.equal(addressInCity("1 Rue X, Sainte-Agathe-des-Monts, QC", "Ste-Agathe-des-Monts"), true);
  assert.equal(addressInCity("1 Rue X, Mont-Tremblant, QC", "Tremblant"), true);
  assert.equal(addressInCity("1 Rue X, Mont-Tremblant, QC", "Trembl"), false);
});

test("liaison : une panne de Google n'est jamais prise pour « aucune correspondance »", async () => {
  const { findGoogleMatch } = await import("@/lib/googleMatch");
  const down = await findGoogleMatch(evasion, async () => null);
  assert.equal(down.status, "error");
  const empty = await findGoogleMatch(evasion, async () => []);
  assert.equal(empty.status, "none");
  // Une recherche en panne puis une qui aboutit : le lien sûr l'emporte.
  let call = 0;
  const flaky = await findGoogleMatch({ ...evasion, title: "Le Pic bois – Chalets Évasion" }, async () => (call++ === 0 ? null : [place({})]));
  assert.equal(flaky.status, "linked");
});

test("noms candidats et recherches : l'entreprise d'abord, 2 recherches au plus, rien sans ville", () => {
  assert.deepEqual(nameCandidates({ title: "Le Piccolo – Les Chalets du Lac Grenier", city: "Chertsey" }), ["Le Piccolo", "Les Chalets du Lac Grenier"]);
  assert.deepEqual(searchQueries({ title: "Le Piccolo – Les Chalets du Lac Grenier", city: "Chertsey" }), ["Les Chalets du Lac Grenier Chertsey", "Le Piccolo Chertsey"]);
  assert.deepEqual(searchQueries({ title: "Chalet Lunaris", city: null }), []);
  assert.ok(nameScore({ title: "Chalet Lunaris", city: "Mandeville" }, "Chalet Lunaris") >= 0.99);
});
