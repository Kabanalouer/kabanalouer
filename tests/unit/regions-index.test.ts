import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRegionsIndex, driveLabel, shareWords } from "@/lib/regionsIndex";
import type { DealRow } from "@/lib/dealsStats";

// Tests de lib/regionsIndex.ts : régions à 0 fiche absentes, seuil de 8 fiches pour les grandes cartes, groupes par distance,
// part des 3 premières régions en mots. Fichier lu : lib/regionsIndex.ts.
const row = (id: string, region: string, city: string, price = 200): DealRow =>
  ({ id, title: id, titleEn: null, region, city, price, priceOnRequest: false, capacity: 4, bedrooms: 2, photos: [], listingNumber: 1, customSlug: null, lat: null, lng: null, rank: 0, score: 0, createdAt: "2026-01-01", ownerKey: id, spa: false, dogs: false, ownerLabel: null, promo: null }) as unknown as DealRow;
const many = (n: number, region: string, city: string, price = 200) => Array.from({ length: n }, (_, i) => row(`${region}-${city}-${i}`, region, city, price + i));

test("une région sans fiche n'apparaît pas ; 8 fiches = grande carte, moins = petite carte", () => {
  const rows = [...many(10, "Laurentides", "Mont-Tremblant", 150), ...many(8, "Mauricie", "Shawinigan"), ...many(7, "Charlevoix", "La Malbaie"), ...many(1, "Côte-Nord", "Baie-Comeau")];
  const idx = buildRegionsIndex(rows, "2026-11-29");
  assert.equal(idx.total, 26);
  assert.equal(idx.nbRegions, 4);
  assert.equal(idx.prixMin, 150);
  const big = idx.groups.flatMap((g) => g.entries.map((e) => e.region.slug));
  assert.deepEqual([...big].sort(), ["laurentides", "mauricie"]);
  assert.deepEqual(idx.others.map((e) => e.region.slug), ["charlevoix", "cote-nord"]);
  assert.ok(!big.includes("montreal") && !idx.others.some((e) => e.region.slug === "montreal"));
});

test("groupes : Laurentides près de Montréal, Mauricie près de Québec ; un groupe sans grande carte est masqué", () => {
  const idx = buildRegionsIndex([...many(10, "Laurentides", "Mont-Tremblant"), ...many(9, "Mauricie", "Shawinigan")], "2026-11-29");
  assert.deepEqual(idx.groups.map((g) => g.key), ["montreal", "quebec"]);
  assert.equal(idx.groups[0].entries[0].region.slug, "laurentides");
  assert.equal(idx.groups[1].entries[0].region.slug, "mauricie");
});

test("les 3 villes qui ont le plus de fiches", () => {
  const rows = [...many(5, "Laurentides", "Mont-Tremblant"), ...many(4, "Laurentides", "Labelle"), ...many(3, "Laurentides", "Amherst"), ...many(1, "Laurentides", "Val-David")];
  const e = buildRegionsIndex(rows, "2026-11-29").groups[0].entries[0];
  assert.deepEqual(e.topCities, ["Mont-Tremblant", "Labelle", "Amherst"]);
});

test("part des 3 premières régions en mots", () => {
  assert.equal(shareWords(0.5, "fr"), "la moitié");
  assert.equal(shareWords(0.704, "fr"), "plus des deux tiers");
  assert.equal(shareWords(0.62, "fr"), "près des deux tiers");
  assert.equal(shareWords(0.75, "fr"), "les trois quarts");
  assert.equal(shareWords(0.704, "en"), "more than two thirds");
});

test("sous-titre de route du groupe", () => {
  assert.equal(driveLabel(105, 135, "fr"), "À environ 1 h 45 à 2 h 15 de route");
  assert.equal(driveLabel(90, 90, "fr"), "À environ 1 h 30 de route");
  assert.equal(driveLabel(null, null, "fr"), null);
});
