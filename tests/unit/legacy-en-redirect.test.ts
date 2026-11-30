// Essais de la traduction des anciennes adresses /en/chalets/… (slugs français) vers /en/cabins/… (slugs anglais). Aucune base.
// Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.NEXT_PUBLIC_SITE_URL ??= "https://kabanalouer.ca";

const { legacyEnChaletsTarget } = await import("@/lib/legacyEnRedirect");

const cases: [string[], string][] = [
  [["laurentides"], "/en/cabins/laurentians"],
  [["cantons-de-lest"], "/en/cabins/eastern-townships"],
  [["bord-de-l-eau"], "/en/cabins/waterfront"],
  [["teletravail"], "/en/cabins/remote-work"],
  [["table-de-billard"], "/en/cabins/pool-table"],
  // En anglais, le thème vient avant la région
  [["laurentides", "bord-de-l-eau"], "/en/cabins/waterfront/laurentians"],
  [["bord-de-l-eau", "laurentides"], "/en/cabins/waterfront/laurentians"],
  [["laurentides", "mille-isles", "chalet-authentik-50"], "/en/cabins/laurentians/mille-isles/chalet-authentik-50"],
  [["cantons-de-lest", "saint-hermenegilde", "10393"], "/en/cabins/eastern-townships/saint-hermenegilde/10393"],
  // st- / ste- → saint- / sainte-
  [["cantons-de-lest", "st-denis-de-brompton", "56832"], "/en/cabins/eastern-townships/saint-denis-de-brompton/56832"],
  [["cantons-de-lest", "val-des-sources"], "/en/cabins/eastern-townships/val-des-sources"],
  // ville × thème (ancien ordre région / ville / thème)
  [["laurentides", "mille-isles", "avec-spa"], "/en/cabins/hot-tub/laurentians/mille-isles"],
  // ancien nom de la région Québec
  [["capitale-nationale"], "/en/cabins/quebec-city-region"],
  // annonce à lien plat : segments gardés
  [["chalet-authentik-50"], "/en/cabins/chalet-authentik-50"],
];

for (const [segments, expected] of cases) {
  test(`/en/chalets/${segments.join("/")} → ${expected}`, () => {
    assert.equal(legacyEnChaletsTarget(segments), expected);
  });
}
