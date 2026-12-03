// Relie à leur lieu Google TOUTES les fiches publiées qui n'ont pas encore été examinées, par lots de 100 consécutifs.
// ÉCRIT dans la base (service role) et consomme des recherches Google payantes. Mêmes règles que la tâche quotidienne.
// Lancer : node --import ./tests/unit/register.mjs --env-file=.env.local scripts/google-auto-link-all.mts [nombre-max-de-lots]
import { createClient } from "@supabase/supabase-js";
import { AUTO_LINK_BATCH, autoLinkGoogleBatch } from "@/lib/autoLinkGoogle";
import { googlePlacesConfigured } from "@/lib/googlePlaces";

if (!googlePlacesConfigured()) throw new Error("GOOGLE_PLACES_API_KEY absente");
const maxBatches = Number(process.argv[2] ?? 20);
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

const total = { candidates: 0, linked: 0, none: 0, ambiguous: 0, error: 0 };
for (let i = 1; i <= maxBatches; i += 1) {
  const r = await autoLinkGoogleBatch(admin, AUTO_LINK_BATCH);
  if (r.failed) throw new Error(r.failed);
  for (const k of Object.keys(total) as Array<keyof typeof total>) total[k] += r[k];
  console.log(`Lot ${i} : ${r.candidates} fiches · ${r.linked} liées · ${r.none} sans lien · ${r.ambiguous} ambiguës · ${r.error} erreurs Google`);
  if (r.stoppedEarly) { console.log("Arrêt : Google ne répond pas. Rien n'a été noté pour les fiches en erreur."); break; }
  // Rien de traité dans ce lot (plus de candidats, ou toutes en erreur) : inutile de recommencer.
  if (r.linked + r.none + r.ambiguous === 0) break;
}
console.log("Total :", total);
