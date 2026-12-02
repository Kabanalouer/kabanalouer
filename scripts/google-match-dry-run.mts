// Passage d'essai de la liaison automatique aux lieux Google : LECTURE SEULE, aucune écriture en base.
// Lancer : node --import ./tests/unit/register.mjs --env-file=.env.local scripts/google-match-dry-run.mts <fichier-de-sortie.json> [limite]
// Les recherches identiques (plusieurs chalets d'une même entreprise) ne sont faites qu'une fois.
import { writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { pickMatch, searchQueries, type MatchListing, type MatchResult } from "@/lib/googleMatch";
import { searchGooglePlaces, type GooglePlace } from "@/lib/googlePlaces";

const out = process.argv[2];
const limit = Number(process.argv[3] ?? 100000);
if (!out) throw new Error("Fichier de sortie manquant");

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

type Row = MatchListing & { id: string };
const rows: Row[] = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await admin
    .from("listings")
    .select("id, title, city, site_name, latitude, longitude")
    .eq("is_published", true)
    .eq("is_test", false)
    .order("id")
    .range(from, from + 999);
  if (error) throw error;
  rows.push(...(data as Row[]));
  if (!data || data.length < 1000) break;
}
const listings = rows.slice(0, limit);

const cache = new Map<string, Promise<GooglePlace[]>>();
let searches = 0;
function cachedSearch(q: string) {
  let p = cache.get(q);
  if (!p) {
    searches += 1;
    p = searchGooglePlaces(q);
    cache.set(q, p);
  }
  return p;
}

async function match(l: Row): Promise<MatchResult> {
  let ambiguous: MatchResult | null = null;
  for (const q of searchQueries(l)) {
    const r = pickMatch(l, await cachedSearch(q));
    if (r.status === "linked") return r;
    if (r.status === "ambiguous") ambiguous = r;
  }
  return ambiguous ?? { status: "none" };
}

const results: Array<{ id: string; title: string | null; city: string | null; status: string; google?: { name: string; address: string | null; rating: number | null; reviews: number | null; score?: number; url: string | null }; ambiguous?: string[] }> = [];
const queue = [...listings];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const l = queue.shift()!;
      const r = await match(l);
      results.push({
        id: l.id, title: l.title, city: l.city, status: r.status,
        google: r.status === "linked" ? { name: r.place.name, address: r.place.address, rating: r.place.rating, reviews: r.place.reviewCount, score: Number(r.score.toFixed(2)), url: r.place.mapsUrl } : undefined,
        ambiguous: r.status === "ambiguous" ? r.places.map((p) => `${p.name} (${p.address})`) : undefined,
      });
    }
  })
);

writeFileSync(out, JSON.stringify(results, null, 1));
const count = (s: string) => results.filter((r) => r.status === s).length;
console.log(JSON.stringify({ fiches: results.length, liees: count("linked"), ambigues: count("ambiguous"), aucune: count("none"), recherchesGoogle: searches }));
