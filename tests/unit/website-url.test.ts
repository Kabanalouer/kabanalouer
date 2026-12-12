// Essais unitaires : site web du proprio et liens dans les textes libres. Aucune base.
// Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";

const { normalizeWebsiteUrl, websiteDisplayHost, containsUrlLike } = await import("@/lib/url");
const { stripHtmlTags } = await import("@/lib/sanitizeText");

test("ajoute https:// quand il manque", () => {
  assert.deepEqual(normalizeWebsiteUrl("chaletdulac.ca"), { ok: true, value: "https://chaletdulac.ca" });
  assert.deepEqual(normalizeWebsiteUrl("  www.chaletdulac.ca/  "), { ok: true, value: "https://www.chaletdulac.ca" });
  assert.deepEqual(normalizeWebsiteUrl("http://chaletdulac.ca/spa"), { ok: true, value: "http://chaletdulac.ca/spa" });
});

test("champ vide = null", () => {
  assert.deepEqual(normalizeWebsiteUrl(""), { ok: true, value: null });
  assert.deepEqual(normalizeWebsiteUrl("   "), { ok: true, value: null });
});

test("refuse les schémas dangereux et les valeurs invalides", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,x", "mailto:a@b.ca", "ftp://chalet.ca", "test", "localhost", "https://localhost", "http://192.168.0.1", "https://user@evil.ca", "chalet du lac.ca"]) {
    assert.equal(normalizeWebsiteUrl(bad).ok, false, bad);
  }
});

test("refuse les raccourcisseurs et kabanalouer.ca", () => {
  for (const bad of ["bit.ly/abc", "https://tinyurl.com/x", "t.co/x", "goo.gl/x", "ow.ly/x", "is.gd/x", "buff.ly/x", "cutt.ly/x", "https://kabanalouer.ca/chalets", "www.kabanalouer.ca"]) {
    assert.equal(normalizeWebsiteUrl(bad).ok, false, bad);
  }
});

test("refuse plus de 200 caractères", () => {
  assert.equal(normalizeWebsiteUrl(`chalet.ca/${"a".repeat(200)}`).ok, false);
});

test("nom de domaine propre pour l'affichage", () => {
  assert.equal(websiteDisplayHost("https://www.chaletdulac.ca/"), "chaletdulac.ca");
  assert.equal(websiteDisplayHost("http://chaletdulac.ca"), "chaletdulac.ca");
  assert.equal(websiteDisplayHost(null), null);
});

test("détecte une adresse dans un texte libre", () => {
  assert.equal(containsUrlLike("Visitez www.monchalet.ca"), true);
  assert.equal(containsUrlLike("voir https://exemple.com/x"), true);
  assert.equal(containsUrlLike("écrivez à monchalet.ca pour réserver"), true);
  assert.equal(containsUrlLike("Un chalet de 3.5 chambres. Très calme."), false);
  assert.equal(containsUrlLike(""), false);
});

test("retire les balises HTML et garde le texte", () => {
  assert.equal(stripHtmlTags('Voir <a href="https://x.ca">clic</a> <script>x</script>ici'), "Voir clic xici");
  assert.equal(stripHtmlTags("2 < 3 et 5 > 4"), "2 < 3 et 5 > 4");
  assert.equal(stripHtmlTags(null), null);
});
