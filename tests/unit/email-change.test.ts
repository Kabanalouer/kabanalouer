import { test } from "node:test";
import assert from "node:assert/strict";
import { createEmailChangeToken, readEmailChangeToken, normalizeEmail, maskEmail, EMAIL_CHANGE_TTL_MS } from "@/lib/emailChange";

// Changement d'adresse courriel : jeton signé (signature, expiration, falsification), validation et masquage. Fichier lu : lib/emailChange.ts.
process.env.SUPABASE_SERVICE_ROLE_KEY = "cle-de-test";

const claims = { userId: "u1", from: "ancienne@exemple.ca", to: "nouvelle@exemple.ca" };

test("un jeton valide se relit tel quel", () => {
  assert.deepEqual(readEmailChangeToken(createEmailChangeToken(claims)), claims);
});

test("un jeton expiré est refusé", () => {
  const token = createEmailChangeToken(claims, 1_000);
  assert.equal(readEmailChangeToken(token, 1_000 + EMAIL_CHANGE_TTL_MS + 1), null);
});

test("un jeton modifié est refusé", () => {
  const [payload, signature] = createEmailChangeToken(claims).split(".");
  const forged = Buffer.from(JSON.stringify({ u: "u1", f: claims.from, t: "pirate@exemple.ca", x: Date.now() + 1e6 })).toString("base64url");
  assert.equal(readEmailChangeToken(`${forged}.${signature}`), null);
  assert.equal(readEmailChangeToken(`${payload}.x${signature}`), null);
  assert.equal(readEmailChangeToken("n'importe quoi"), null);
  assert.equal(readEmailChangeToken(undefined), null);
});

test("adresses : normalisation et refus", () => {
  assert.equal(normalizeEmail("  Josee@Exemple.CA "), "josee@exemple.ca");
  assert.equal(normalizeEmail("pas une adresse"), null);
  assert.equal(normalizeEmail("a@b"), null);
  assert.equal(normalizeEmail(42), null);
});

test("l'ancienne adresse ne voit que le début de la nouvelle", () => {
  assert.equal(maskEmail("jean.tremblay@gmail.com"), "j…@gmail.com");
});

test("les jokers de ilike sont échappés", async () => {
  const { escapeLike } = await import("@/lib/emailChange");
  assert.equal(escapeLike("jean_tremblay@x.ca"), "jean\\_tremblay@x.ca");
  assert.equal(escapeLike("a%b@x.ca"), "a\\%b@x.ca");
});
