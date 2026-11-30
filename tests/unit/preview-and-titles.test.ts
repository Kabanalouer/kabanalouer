// Essais : (1) les cartes de l'aperçu privé arrivent par tranches de 10, (2) le courriel « C'est mon chalet » ne liste que 10 titres.
// Faux client en mémoire, courriel capturé (rien n'est envoyé, aucune base). Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";

process.env.NEXT_PUBLIC_SITE_URL ??= "https://kabanalouer.ca";
process.env.RESEND_API_KEY ??= "re_test";
process.env.SUPABASE_SERVICE_ROLE_KEY ??= "test";
// Pas d'adresse Supabase : la lecture des textes enregistrés échoue tout de suite et le courriel retombe sur le texte du code
delete process.env.NEXT_PUBLIC_SUPABASE_URL;

type Row = Record<string, unknown>;

function fakeAdmin(rows: Row[]) {
  const calls: { from: number; to: number }[] = [];
  const admin = {
    from() {
      let out = [...rows];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q: any = {
        select: () => q,
        eq: (col: string, val: unknown) => ((out = out.filter((r) => r[col] === val)), q),
        order: () => q,
        range: (from: number, to: number) => {
          calls.push({ from, to });
          const total = out.length;
          out = out.slice(from, to + 1);
          return Promise.resolve({ data: out, count: total, error: null });
        },
      };
      return q;
    },
  };
  return { admin, calls };
}

const drafts: Row[] = Array.from({ length: 25 }, (_, i) => ({
  id: `id-${String(i).padStart(2, "0")}`,
  title: i === 3 ? null : `Chalet ${String(i).padStart(2, "0")}`,
  title_en: `Cabin ${String(i).padStart(2, "0")}`,
  city: "Mont-Tremblant",
  region: i % 2 ? "Laurentides" : null,
  photos: [],
  claim_email: "proprio@exemple.test",
  claim_status: "unclaimed",
  mode_publication: "brouillon",
  is_test: false,
}));

test("aperçu : la 1re tranche a 10 cartes et le total de toutes les fiches", async () => {
  const { loadPreviewCards, PREVIEW_PAGE_SIZE } = await import("@/lib/claims/previewCards");
  const { admin, calls } = fakeAdmin(drafts);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await loadPreviewCards(admin as any, "proprio@exemple.test", "jeton123", 0, false);
  assert.equal(PREVIEW_PAGE_SIZE, 10);
  assert.equal(res.cards.length, 10);
  assert.equal(res.total, 25);
  assert.deepEqual(calls[0], { from: 0, to: 9 });
  assert.equal(res.cards[0].href, "/apercu/jeton123/id-00");
});

test("aperçu : « Voir plus » demande la tranche suivante, la dernière est partielle", async () => {
  const { loadPreviewCards } = await import("@/lib/claims/previewCards");
  const { admin, calls } = fakeAdmin(drafts);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await loadPreviewCards(admin as any, "proprio@exemple.test", "jeton123", 20, false);
  assert.equal(res.cards.length, 5);
  assert.equal(res.total, 25);
  assert.deepEqual(calls[0], { from: 20, to: 29 });
});

test("aperçu : titre anglais, adresse en /en/preview/ et lieu sans région vide", async () => {
  const { loadPreviewCards } = await import("@/lib/claims/previewCards");
  const { admin } = fakeAdmin(drafts);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await loadPreviewCards(admin as any, "proprio@exemple.test", "jeton123", 0, true);
  assert.equal(res.cards[0].title, "Cabin 00");
  assert.equal(res.cards[0].href, "/en/preview/jeton123/id-00");
  assert.equal(res.cards[0].place, "Mont-Tremblant");
  assert.equal(res.cards[1].place, "Mont-Tremblant, Laurentides");
});

test("aperçu : une fiche sans titre français retombe sur le titre vide (la page met « Fiche sans titre »)", async () => {
  const { loadPreviewCards } = await import("@/lib/claims/previewCards");
  const { admin } = fakeAdmin(drafts.map((r) => ({ ...r, title_en: null })));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const res = await loadPreviewCards(admin as any, "proprio@exemple.test", "jeton123", 0, false);
  assert.equal(res.cards[3].title, "");
});

async function captured(titles: string[], lang: "fr" | "en") {
  const { emailContext } = await import("@/lib/emails/emailContext");
  const { sendClaimLinkEmail } = await import("@/lib/emails/unclaimedOwner");
  let html = "";
  await emailContext.run({ capture: (e) => { html = e.html; } }, () =>
    sendClaimLinkEmail({ to: "x@exemple.test", lang, listingTitles: titles, claimUrl: "https://k/c", removeUrl: "https://k/r", previewUrl: "https://k/p", previewMultiple: titles.length > 1 })
  );
  return html;
}

test("courriel : 155 titres → les 10 premiers puis « et 145 autres fiches »", async () => {
  const titles = Array.from({ length: 155 }, (_, i) => `Chalet numero${i + 1}x`);
  const html = await captured(titles, "fr");
  assert.ok(html.includes("Chalet numero10x"));
  assert.ok(!html.includes("Chalet numero11x"));
  assert.ok(html.includes("et 145 autres fiches"));
  assert.ok(html.includes("Voir l’aperçu de mes fiches"));
});

test("courriel : 11 titres → « et 1 autre fiche » (singulier)", async () => {
  const titles = Array.from({ length: 11 }, (_, i) => `Chalet numero${i + 1}x`);
  const html = await captured(titles, "fr");
  assert.ok(html.includes("et 1 autre fiche"));
  assert.ok(!html.includes("autres fiches"));
});

test("courriel : 10 titres ou moins → tout est listé, sans « autres »", async () => {
  const titles = Array.from({ length: 10 }, (_, i) => `Chalet numero${i + 1}x`);
  const html = await captured(titles, "fr");
  assert.ok(html.includes("Chalet numero10x"));
  assert.ok(!html.includes("autre"));
});

test("courriel : version anglaise « and 145 more listings »", async () => {
  const titles = Array.from({ length: 155 }, (_, i) => `Cabin numero${i + 1}x`);
  const html = await captured(titles, "en");
  assert.ok(html.includes("and 145 more listings"));
  assert.ok(!html.includes("Cabin numero11x"));
});
