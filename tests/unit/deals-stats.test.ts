import { test } from "node:test";
import assert from "node:assert/strict";
import { isAffordable, groupOffers, pickCheapest, computeDealsStats, isDealsRegionIndexed, dealsRowMatches, type DealRow } from "@/lib/dealsStats";

// Tests de la page /chalets/pas-cher : seuils (150 $/nuit ou 35 $/personne), « Demander un prix » exclu, promos groupées par
// exploitant, au plus 2 fiches par exploitant dans la grille. Fichier lu : lib/dealsStats.ts.
const row = (o: Partial<DealRow> & { id: string }): DealRow =>
  ({ title: o.id, titleEn: null, region: "Lanaudière", city: "X", price: 200, priceOnRequest: false, capacity: 4, bedrooms: 2, photos: [], listingNumber: 1, customSlug: null, lat: null, lng: null, rank: 0, score: 0, createdAt: "2026-01-01", ownerKey: o.id, spa: false, dogs: false, ownerLabel: null, promo: null, ...o }) as unknown as DealRow;

test("seuils : 150 $/nuit ou 35 $/personne, jamais « Demander un prix »", () => {
  assert.equal(isAffordable(row({ id: "a", price: 150 })), true);
  assert.equal(isAffordable(row({ id: "b", price: 151, capacity: 4 })), false);
  assert.equal(isAffordable(row({ id: "c", price: 400, capacity: 12 })), true); // 33,3 $/personne
  assert.equal(isAffordable(row({ id: "d", price: 400, capacity: 10 })), false); // 40 $/personne
  assert.equal(isAffordable(row({ id: "e", price: 0, priceOnRequest: true, capacity: 10 })), false);
  assert.equal(isAffordable(row({ id: "f", price: 100, priceOnRequest: true })), false);
});

test("grille : prix croissant, 2 fiches par exploitant au plus", () => {
  const rows = [1, 2, 3, 4].map((i) => row({ id: `g${i}`, price: 100 + i, ownerKey: "gros" })).concat([row({ id: "p", price: 140, ownerKey: "petit" })]);
  const out = pickCheapest(rows, 3).map((r) => r.id);
  assert.deepEqual(out, ["g1", "g2", "p"]);
});

test("promos : un exploitant et une même offre = une carte, même si le début varie", () => {
  const p = (start: string) => ({ type: "duration" as const, value: 0, min_nights: 2, days_before: null, start_date: start, end_date: "2026-12-17", date_basis: "stay" as const });
  const rows = [row({ id: "1", ownerKey: "bois", promo: p("2026-11-20") }), row({ id: "2", ownerKey: "bois", promo: p("2026-11-17") }), row({ id: "3", ownerKey: "autre", promo: { ...p("2026-11-20"), end_date: "2026-12-13" } })];
  const offers = groupOffers(rows);
  assert.equal(offers.length, 2);
  assert.equal(offers[0].end, "2026-12-13"); // la fin la plus proche d'abord
  assert.equal(offers[1].rows.length, 2);
  assert.equal(offers[1].start, "2026-11-17");
});

test("statistiques et indexation d'une région", () => {
  const rows = [row({ id: "a", price: 100, ownerKey: "x" }), row({ id: "b", price: 120, ownerKey: "y" }), row({ id: "c", price: 140, ownerKey: "x" }), row({ id: "d", price: 500, capacity: 2 }), row({ id: "e", priceOnRequest: true, price: 0 })];
  const s = computeDealsStats(rows, "2026-11-29");
  assert.equal(s.nAbordables, 3);
  assert.equal(s.prixMin, 100);
  assert.equal(s.prixMedianAbordables, 120);
  assert.equal(isDealsRegionIndexed(rows, "Lanaudière"), true);
  assert.equal(isDealsRegionIndexed(rows.filter((r) => r.ownerKey === "x"), "Lanaudière"), false); // un seul exploitant
});

test("recherche : même règle que la page", () => {
  assert.equal(dealsRowMatches({ price_low: 120, price_on_request: false, capacity: 4 }, "moins125"), true);
  assert.equal(dealsRowMatches({ price_low: 140, price_on_request: false, capacity: 4 }, "moins125"), false);
  assert.equal(dealsRowMatches({ price_low: 300, price_on_request: false, capacity: 10 }, "groupe"), true);
  assert.equal(dealsRowMatches({ price_low: 120, price_on_request: true, capacity: 4 }, undefined), false);
});
