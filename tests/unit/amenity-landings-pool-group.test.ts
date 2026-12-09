import test from "node:test";
import assert from "node:assert/strict";
import { AMENITY_LANDINGS, listingMatchesLanding } from "@/lib/amenityLandings";

const pool = AMENITY_LANDINGS.find((l) => l.key === "pool")!;
const group = AMENITY_LANDINGS.find((l) => l.key === "group-20")!;

test("piscine : intérieure ou extérieure", () => {
  assert.equal(listingMatchesLanding([{ id: "piscine-interieure" }], pool), true);
  assert.equal(listingMatchesLanding([{ id: "piscine-exterieure" }], pool), true);
  assert.equal(listingMatchesLanding([{ id: "spa" }], pool), false);
  assert.equal(listingMatchesLanding(null, pool), false);
});

test("groupe 20+ : capacité de 20 ou plus seulement", () => {
  assert.equal(listingMatchesLanding([], group, 20), true);
  assert.equal(listingMatchesLanding([], group, 35), true);
  assert.equal(listingMatchesLanding([], group, 19), false);
  assert.equal(listingMatchesLanding([{ id: "piscine-interieure" }], group, null), false);
});

test("les équipements ne s'appliquent pas sans capacité (autres pages inchangées)", () => {
  const spa = AMENITY_LANDINGS.find((l) => l.key === "spa")!;
  assert.equal(listingMatchesLanding([{ id: "spa" }], spa), true);
});
