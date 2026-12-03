// Essais : la note Google d'une fiche ne s'affiche que si elle est fiable (assez d'avis, lien Google Maps).
// Valeurs inventées, aucune base ni appel à Google. Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { googleRatingToShow, MIN_GOOGLE_REVIEWS } from "@/lib/googleRating";

const MAPS = "https://www.google.com/maps/place/?q=place_id:ChIJexemple1234567890";

test("note Google : affichée avec assez d'avis et un lien Google Maps", () => {
  const shown = googleRatingToShow({ google_rating: "4.7", google_review_count: 112, google_maps_url: MAPS, google_name: "Chalets Exemple" });
  assert.deepEqual(shown, { rating: 4.7, count: 112, url: MAPS, name: "Chalets Exemple" });
});

test("note Google : avec l'identifiant du lieu, le lien ouvre les avis", () => {
  const shown = googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: MAPS, google_place_id: "ChIJabcdefghij123_-" });
  assert.equal(shown?.url, "https://search.google.com/local/reviews?placeid=ChIJabcdefghij123_-");
  const bad = googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: MAPS, google_place_id: "x&evil=1" });
  assert.equal(bad?.url, MAPS);
});

test("note Google : rien sous le seuil d'avis", () => {
  assert.equal(googleRatingToShow({ google_rating: 5, google_review_count: MIN_GOOGLE_REVIEWS - 1, google_maps_url: MAPS }), null);
  assert.notEqual(googleRatingToShow({ google_rating: 5, google_review_count: MIN_GOOGLE_REVIEWS, google_maps_url: MAPS }), null);
});

test("note Google : rien sans note, sans nombre d'avis ou sans lien", () => {
  assert.equal(googleRatingToShow({ google_rating: null, google_review_count: 50, google_maps_url: MAPS }), null);
  assert.equal(googleRatingToShow({ google_rating: 4.5, google_review_count: null, google_maps_url: MAPS }), null);
  assert.equal(googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: null }), null);
});

test("note Google : un lien qui n'est pas Google Maps est refusé", () => {
  assert.equal(googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: "https://exemple.test/maps" }), null);
  assert.equal(googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: "http://www.google.com/maps/place/x" }), null);
  assert.equal(googleRatingToShow({ google_rating: 4.5, google_review_count: 50, google_maps_url: "javascript:alert(1)" }), null);
});
