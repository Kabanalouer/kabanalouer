// Essais de rendu : lien « site web » dans la section « Votre proprio » (HostCard), description en texte brut
// et JSON-LD. Données factices, aucune base. Lancer : npm run test:unit
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = path.resolve(import.meta.dirname, "../..");
const fileUrl = (rel: string) => pathToFileURL(path.join(root, rel)).href;
const h = React.createElement;

// Hors contexte Next : textes = clés, langue = fr, composants Next remplacés par de simples balises.
const keys = (k: string) => k;
mock.module("next-intl/server", { namedExports: { getTranslations: async () => keys, getLocale: async () => "fr" } });
mock.module("next-intl", { namedExports: { useTranslations: () => keys, useLocale: () => "fr" } });
mock.module("next/image", { defaultExport: (p: { alt: string; src: string }) => h("img", { alt: p.alt, src: p.src }) });
mock.module("next/link", { defaultExport: (p: { href: string; children: React.ReactNode }) => h("a", { href: p.href }, p.children) });
mock.module(fileUrl("components/chalets/ContactButton.tsx"), { defaultExport: () => h("button", { type: "button" }, "Contacter le proprio") });

const { default: HostCard } = await import("@/components/chalets/HostCard");
const { default: ExpandableText } = await import("@/components/chalets/ExpandableText");
const { buildListingJsonLd, buildListingFaqJsonLd } = await import("@/lib/listing-schema");

const DESCRIPTION = 'Visitez www.monchalet.ca ou <a href="https://spam.com">clic</a> pour plus de détails.';

async function renderHost(websiteUrl: string | null) {
  const element = await HostCard({
    host: { id: "h1", name: "Simon Lemay", avatar_url: "", created_at: "2025-01-01T00:00:00Z", website_url: websiteUrl, bio: "Bienvenue chez nous." },
    reviewCount: 0, avgRating: 0, responseRate: null, avgResponseMs: null,
    listingId: "l1", listingTitle: "Chalet test", currentUserId: null,
  });
  return renderToStaticMarkup(element);
}

const jsonLdInput = {
  id: "l1", title: "Chalet test", description: DESCRIPTION, photoUrls: [], url: "https://kabanalouer.ca/chalets/1",
  city: "Saint-Donat", region: "Lanaudière", latitude: 46.3, longitude: -74.2, checkinTime: "16:00", checkoutTime: "11:00",
  priceOnRequest: false, priceLow: 150, priceHigh: 250, amenities: [], locale: "fr",
  bedroomCount: 2, bedCount: 3, bathrooms: 1, capacity: 6, dogPolicy: { allowed: false }, dogsKnown: true,
  accessibility: { reducedMobility: false, features: [] }, smokingAllowed: false, citqNumber: null, reviewCount: 0, avgRating: 0,
} as unknown as Parameters<typeof buildListingJsonLd>[0];

test("a) le lien affiche le domaine propre dans la section proprio", async () => {
  const html = await renderHost("https://www.chaletdulac.ca");
  assert.match(html, /<a [^>]*href="https:\/\/www\.chaletdulac\.ca"[^>]*>\s*chaletdulac\.ca\s*</);
  assert.ok(!/>\s*https?:\/\//.test(html), "ni https:// ni www. dans le texte affiché");
});

test("b) target=_blank et rel=ugc nofollow noopener noreferrer", async () => {
  const html = await renderHost("https://www.chaletdulac.ca");
  const tag = /<a [^>]*href="https:\/\/www\.chaletdulac\.ca"[^>]*>/.exec(html)?.[0] ?? "";
  assert.match(tag, /target="_blank"/);
  assert.match(tag, /rel="ugc nofollow noopener noreferrer"/);
});

test("c) la description est rendue en texte brut, sans balise <a>", () => {
  const html = renderToStaticMarkup(h(ExpandableText, { text: DESCRIPTION }));
  assert.ok(!/<a[\s>]/i.test(html), "aucune balise <a>");
  assert.ok(html.includes("www.monchalet.ca"), "l'adresse reste du texte");
  assert.ok(html.includes("&lt;a href=&quot;https://spam.com&quot;&gt;clic&lt;/a&gt;"), "la balise est échappée, donc visible comme texte");
  assert.match(html, /whitespace-pre-line/);
});

test("d) le JSON-LD ne contient pas le site web du proprio", () => {
  const all = JSON.stringify([buildListingJsonLd(jsonLdInput), buildListingFaqJsonLd(jsonLdInput)]);
  assert.ok(!all.includes("chaletdulac.ca"));
});

test("e) sans site web, aucun lien externe n'est affiché", async () => {
  for (const empty of [null, ""]) {
    const html = await renderHost(empty);
    assert.ok(!html.includes("target=\"_blank\""));
    assert.ok(!html.includes("ugc nofollow"));
    assert.ok(!html.includes("chaletdulac"));
  }
});
