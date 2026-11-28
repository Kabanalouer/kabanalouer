import { test } from "node:test";
import assert from "node:assert/strict";
import { seoDescription, seoTitle } from "@/lib/seoText";

// Tests de lib/seoText.ts : longueur des titres (60 caractères avec « | Kabanalouer ») et des descriptions (160 caractères).
test("titre court : le gabarit ajoute la marque", () => {
  assert.equal(seoTitle("Location de chalet à Magog · 12 chalets").meta, "Location de chalet à Magog · 12 chalets");
});

test("titre trop long avec la marque : publié sans la marque s'il tient en 60 caractères", () => {
  const title = "Chalet à louer au bord de l’eau dans le Bas-Saint-Laurent · 6 chalets";
  const t = seoTitle(title);
  assert.ok(title.length > 60);
  assert.deepEqual(t.meta, { absolute: "Chalet à louer au bord de l’eau dans le Bas-Saint-Laurent" });
  assert.equal(t.og, `${title} | Kabanalouer`);
});

test("titre ville trop long : « + N autour » est retiré en premier", () => {
  const t = seoTitle("Location de chalet à Sainte-Agathe-des-Monts · 5 chalets + 21 autour");
  assert.deepEqual(t.meta, { absolute: "Location de chalet à Sainte-Agathe-des-Monts · 5 chalets" });
});

test("description : coupée à la dernière phrase complète sous 160 caractères", () => {
  const long = "Première phrase assez longue pour dépasser largement le minimum de quatre-vingt-dix caractères voulu ici. Deuxième phrase qui fait déborder la description totale au-delà de la limite fixée.";
  const d = seoDescription(long);
  assert.ok(d.length <= 160);
  assert.ok(d.endsWith("ici."));
  assert.equal(seoDescription("Courte."), "Courte.");
});
