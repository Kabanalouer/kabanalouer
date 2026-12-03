import { test } from "node:test";
import assert from "node:assert/strict";
import { REGIONS } from "@/lib/regions";
import { sectorOfCity } from "@/content/geo/sectors";
import { formatDrive, isCityIndexed, isRegionIndexed, nearbyRows, pickGrid, computePlaceStats } from "@/lib/placeStats";
import type { DealRow } from "@/lib/dealsStats";

// Tests des règles des pages région et ville : indexation (région 5 fiches et 2 exploitants ; ville 5 fiches et 2 exploitants,
// ou ville destination avec ses environs), villes voisines à 20 km, secteurs par MRC, 2 fiches par exploitant. Fichier lu : lib/placeStats.ts.
const laurentides = REGIONS.find((r) => r.slug === "laurentides")!;
const row = (id: string, o: Partial<DealRow> = {}): DealRow =>
  ({ id, title: id, titleEn: null, region: "Laurentides", city: "Mont-Tremblant", price: 200, priceOnRequest: false, capacity: 4, bedrooms: 2, photos: [], listingNumber: 1, customSlug: null, lat: 46.1159, lng: -74.5891, rank: 0, score: 0, createdAt: "2026-01-01", ownerKey: id, spa: false, dogs: false, ownerLabel: null, promo: null, ...o }) as unknown as DealRow;

test("région : indexée à 5 fiches et 2 exploitants", () => {
  const five = ["a", "b", "c", "d", "e"].map((i) => row(i));
  assert.equal(isRegionIndexed(five, laurentides), true);
  assert.equal(isRegionIndexed(five.slice(0, 4), laurentides), false);
  assert.equal(isRegionIndexed(five.map((r) => ({ ...r, ownerKey: "x" })), laurentides), false);
});

test("ville : 5 fiches et 2 exploitants, sinon non indexée (ville ordinaire)", () => {
  const rows = ["a", "b", "c", "d", "e"].map((i) => row(i, { city: "Prévost" }));
  assert.equal(isCityIndexed(rows, laurentides, "Prévost"), true);
  assert.equal(isCityIndexed(rows.slice(0, 4), laurentides, "Prévost"), false);
  assert.equal(isCityIndexed(rows.map((r) => ({ ...r, ownerKey: "x" })), laurentides, "Prévost"), false);
});

test("ville destination : indexée avec 8 fiches et 3 exploitants dans la ville et à moins de 20 km", () => {
  const inCity = [row("a"), row("b")];
  const near = ["c", "d", "e", "f", "g", "h"].map((i) => row(i, { city: "Lac-Supérieur", lat: 46.2, lng: -74.45 }));
  assert.equal(isCityIndexed([...inCity, ...near], laurentides, "Mont-Tremblant"), true);
  assert.equal(isCityIndexed([...inCity, ...near.slice(0, 3)], laurentides, "Mont-Tremblant"), false); // 5 fiches seulement
  // une fiche à plus de 20 km n'est pas « autour »
  const far = row("z", { city: "Labelle", lat: 46.5, lng: -75.2 });
  assert.equal(nearbyRows([...inCity, far], laurentides, "Mont-Tremblant").length, 0);
});

test("secteurs par MRC et formats", () => {
  assert.equal(sectorOfCity("laurentides", "Mont-Tremblant")?.slug, "secteur-tremblant");
  assert.equal(sectorOfCity("laurentides", "Wentworth-Nord")?.slug, "pays-d-en-haut");
  assert.equal(sectorOfCity("capitale-nationale", "Québec")?.slug, "capitale-nationale");
  assert.equal(sectorOfCity("charlevoix", "Baie-Saint-Paul"), undefined);
  assert.equal(formatDrive(105), "1 h 45");
  assert.equal(formatDrive(120), "2 h");
  assert.equal(formatDrive(45), "45 min");
});

test("grille : 2 fiches par exploitant au plus, statistiques réelles", () => {
  const rows = [1, 2, 3, 4].map((i) => row(`g${i}`, { ownerKey: "gros", price: 100 + i })).concat([row("p", { ownerKey: "petit", price: 300 })]);
  assert.equal(pickGrid(rows).filter((r) => r.ownerKey === "gros").length, 2);
  assert.equal(pickGrid(rows).length, 3);
  const s = computePlaceStats(rows, laurentides, "2026-11-29");
  assert.equal(s.count, 5);
  assert.equal(s.prixMin, 101);
  assert.equal(s.nExploitants, 2);
});
