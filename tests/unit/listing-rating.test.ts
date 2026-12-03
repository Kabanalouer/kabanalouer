// Essais : note affichée sur les cartes de chalet. Valeurs inventées, aucune base. Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { isTopRated, pickCardRating } from "@/lib/listingRating";

const MAPS = "https://www.google.com/maps/place/?q=place_id:ChIJexemple1234567890";
const google = { google_rating: 4.7, google_review_count: 34, google_maps_url: MAPS };

test("carte : la note Kabanalouer passe avant Google, à partir de 3 avis", () => {
  assert.deepEqual(pickCardRating({ avg: 4.333, count: 3 }, google), { value: 4.3, count: 3 });
});

test("carte : moins de 3 avis Kabanalouer, on retombe sur Google", () => {
  assert.deepEqual(pickCardRating({ avg: 5, count: 2 }, google), { value: 4.7, count: 34 });
});

test("carte : ni avis Kabanalouer ni note Google fiable, aucune note (« Nouveau »)", () => {
  assert.equal(pickCardRating(null, {}), null);
  assert.equal(pickCardRating(null, { ...google, google_review_count: 2 }), null);
});

test("carte : insigne « Très bien noté » à 4,8 et plus avec au moins 10 avis", () => {
  assert.equal(isTopRated({ value: 4.8, count: 10 }), true);
  assert.equal(isTopRated({ value: 4.7, count: 500 }), false);
  assert.equal(isTopRated({ value: 5, count: 9 }), false);
  assert.equal(isTopRated(null), false);
});
