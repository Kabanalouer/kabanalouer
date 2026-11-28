import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
const { createClient } = createRequire("/Users/simonlemay/kabanalouer/package.json")("@supabase/supabase-js");
import { getMunicipalityByName } from "@/lib/municipalities";
import { getRegionByDbValue } from "@/lib/regions";
import { slugify } from "@/lib/slugify";

// Génère content/geo/cities.ts : une ligne par ville qui a au moins une fiche publiée (lecture seule de la base).
//   node --env-file=.env.local --import ./tests/unit/register.mjs scripts/generate-cities.mts
// Centre de la municipalité : géocodage OpenStreetMap (Nominatim, adresse = « ville, Québec » seulement, aucune donnée privée),
// remplacé par le centre des fiches si le résultat est à plus de 40 km (mauvaise correspondance).
// Temps de route : OSRM (serveur public de démonstration), arrondi à 15 min, depuis le centre de Montréal et de Québec.
// Indicatif seulement : il ne tient compte ni de la circulation ni de la météo.

const MONTREAL = { lat: 45.5017, lng: -73.5673 };
const QUEBEC = { lat: 46.8139, lng: -71.208 };
const DESTINATIONS = [
  "Mont-Tremblant", "Saint-Sauveur", "Sainte-Adèle", "Val-David", "Sainte-Agathe-des-Monts", "Morin-Heights", "Saint-Donat", "Saint-Côme",
  "Saint-Michel-des-Saints", "Magog", "Orford", "Sutton", "Bromont", "North Hatley", "Lac-Mégantic", "Baie-Saint-Paul", "La Malbaie",
  "Petite-Rivière-Saint-François", "Les Éboulements", "Tadoussac", "Stoneham-et-Tewkesbury", "Lac-Beauport", "Saint-Raymond", "Beaupré",
  "Saint-Alexis-des-Monts", "Saint-Mathieu-du-Parc", "Shawinigan", "Gaspé", "Percé", "Les Îles-de-la-Madeleine", "Chelsea", "Val-des-Monts",
  "Blue Sea", "Rivière-du-Loup", "Kamouraska",
];

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
const { data } = await supabase.from("listings").select("region, city, latitude, longitude").eq("is_published", true).eq("is_test", false).limit(1000);
const groups = new Map<string, { region: string; city: string; lats: number[]; lngs: number[] }>();
for (const r of (data ?? []) as { region: string; city: string | null; latitude: number | null; longitude: number | null }[]) {
  if (!r.city || !r.region) continue;
  const g = groups.get(`${r.region}|${r.city}`) ?? { region: r.region, city: r.city, lats: [], lngs: [] };
  if (typeof r.latitude === "number" && typeof r.longitude === "number") { g.lats.push(r.latitude); g.lngs.push(r.longitude); }
  groups.set(`${r.region}|${r.city}`, g);
}
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const rad = Math.PI / 180;
  const x = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(x));
};
const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Row = { slug: string; name: string; regionSlug: string; mrc: string | null; lat: number; lng: number; centre: "osm" | "fiches"; driveFromMontreal: number | null; driveFromQuebec: number | null; isDestination: boolean };
const out: Row[] = [];
for (const g of groups.values()) {
  const region = getRegionByDbValue(g.region);
  if (!region) continue;
  const centroid = g.lats.length ? { lat: avg(g.lats), lng: avg(g.lngs) } : null;
  let pos: { lat: number; lng: number } | null = null;
  let src: "osm" | "fiches" = "osm";
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ q: `${g.city}, Québec, Canada`, format: "json", limit: "1", countrycodes: "ca" })}`, { headers: { "User-Agent": "kabanalouer-geo/1.0 (generation de la table des villes)" } });
    const j = (await res.json()) as { lat: string; lon: string }[];
    if (j[0]) pos = { lat: Number(j[0].lat), lng: Number(j[0].lon) };
  } catch { /* repli sur le centre des fiches */ }
  await sleep(1100);
  if (!pos || (centroid && km(pos, centroid) > 40)) { pos = centroid; src = "fiches"; }
  if (!pos) continue;
  out.push({ slug: slugify(g.city), name: g.city, regionSlug: region.slug, mrc: getMunicipalityByName(g.city)?.mrc ?? null, lat: Number(pos.lat.toFixed(4)), lng: Number(pos.lng.toFixed(4)), centre: src, driveFromMontreal: null, driveFromQuebec: null, isDestination: DESTINATIONS.includes(g.city) });
}

// Temps de route : une seule requête « table » par tranche de 80 villes
const round15 = (sec: number) => Math.round(sec / 60 / 15) * 15;
for (let i = 0; i < out.length; i += 80) {
  const chunk = out.slice(i, i + 80);
  const coords = [MONTREAL, QUEBEC, ...chunk].map((p) => `${p.lng},${p.lat}`).join(";");
  const dests = chunk.map((_, k) => k + 2).join(";");
  try {
    const res = await fetch(`https://router.project-osrm.org/table/v1/driving/${coords}?sources=0;1&destinations=${dests}&annotations=duration`);
    const j = (await res.json()) as { durations?: (number | null)[][] };
    chunk.forEach((c, k) => {
      const m = j.durations?.[0]?.[k];
      const q = j.durations?.[1]?.[k];
      c.driveFromMontreal = typeof m === "number" ? round15(m) : null;
      c.driveFromQuebec = typeof q === "number" ? round15(q) : null;
    });
  } catch (e) { console.warn("OSRM indisponible pour une tranche", e); }
  await sleep(1000);
}

out.sort((a, b) => a.regionSlug.localeCompare(b.regionSlug) || a.name.localeCompare(b.name, "fr"));
const lines = out.map((c) => `  ${JSON.stringify(c)},`).join("\n");
mkdirSync("content/geo", { recursive: true });
writeFileSync("content/geo/cities.ts", `// Généré par scripts/generate-cities.mts (ne pas modifier à la main : relancer le script quand de nouvelles villes ont des fiches).
// Centre : géocodage OpenStreetMap, ou centre des fiches quand le géocodage ne correspond pas (« centre: "fiches" »).
// Temps de route en minutes, arrondis à 15 min, calculés avec OSRM : indicatifs, hors circulation. null = non calculé, jamais affiché.
export interface CityGeo {
  slug: string;
  name: string;
  regionSlug: string;
  mrc: string | null;
  lat: number;
  lng: number;
  centre: "osm" | "fiches";
  driveFromMontreal: number | null;
  driveFromQuebec: number | null;
  // Ville touristique qu'on cherche par son nom
  isDestination: boolean;
}

export const CITIES: CityGeo[] = [
${lines}
];

export const getCityGeo = (regionSlug: string, citySlug: string): CityGeo | undefined =>
  CITIES.find((c) => c.regionSlug === regionSlug && c.slug === citySlug);
`);
console.log(`${out.length} villes écrites. Centre des fiches (géocodage non retenu) :`, out.filter((c) => c.centre === "fiches").map((c) => c.name).join(", "));
