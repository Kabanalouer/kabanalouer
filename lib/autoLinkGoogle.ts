import type { SupabaseClient } from "@supabase/supabase-js";
import { findGoogleMatch } from "@/lib/googleMatch";
import { searchGooglePlacesStrict, type GooglePlace } from "@/lib/googlePlaces";

// Un lot de la liaison automatique des fiches publiées à leur lieu Google, avec les règles prudentes de lib/googleMatch.ts
// (au moindre doute, aucun lien). Utilisé par la tâche quotidienne (app/api/cron/auto-link-google) et par le script
// scripts/google-auto-link-all.mts, qui enchaîne les lots.
// Jamais touchées : une fiche liée par son proprio ou l'admin (google_match_source = owner/admin), ou dont le proprio a retiré le
// lien (removed). Une fiche sans correspondance sûre est notée (google_match_checked_at) et ne réessaie qu'après 90 jours.
// Si Google ne répond pas, rien n'est noté : la fiche sera reprise au prochain lot, et le lot s'arrête après 3 pannes de suite.
export const AUTO_LINK_BATCH = 100;
const RETRY_DAYS = 90;
const PAUSE_MS = 100;
const MAX_FAILURES_IN_A_ROW = 3;

export type AutoLinkCounts = { candidates: number; linked: number; none: number; ambiguous: number; error: number; stoppedEarly: boolean };

export async function autoLinkGoogleBatch(admin: SupabaseClient, batch = AUTO_LINK_BATCH): Promise<AutoLinkCounts & { failed?: string }> {
  const retryBefore = new Date(Date.now() - RETRY_DAYS * 86_400_000).toISOString();
  const { data: candidates, error } = await admin
    .from("listings")
    .select("id, title, city, site_name, latitude, longitude")
    .eq("is_published", true)
    .eq("is_test", false)
    .is("google_place_id", null)
    .is("google_match_source", null)
    .not("city", "is", null)
    .or(`google_match_checked_at.is.null,google_match_checked_at.lt.${retryBefore}`)
    .order("score", { ascending: false, nullsFirst: false })
    .order("id")
    .limit(batch);
  if (error) {
    console.error("auto-link-google: lecture", error);
    return { candidates: 0, linked: 0, none: 0, ambiguous: 0, error: 0, stoppedEarly: false, failed: "Lecture impossible" };
  }

  // Une même recherche (plusieurs chalets d'une même entreprise) n'est faite qu'une fois par lot.
  const cache = new Map<string, Promise<GooglePlace[] | null>>();
  const search = (query: string) => {
    let p = cache.get(query);
    if (!p) {
      p = searchGooglePlacesStrict(query);
      cache.set(query, p);
    }
    return p;
  };

  const counts = { linked: 0, none: 0, ambiguous: 0, error: 0 };
  let failuresInARow = 0;
  const now = () => new Date().toISOString();

  for (const row of candidates ?? []) {
    const result = await findGoogleMatch(
      {
        title: row.title as string | null,
        city: row.city as string | null,
        site_name: row.site_name as string | null,
        latitude: row.latitude as number | null,
        longitude: row.longitude as number | null,
      },
      search
    );

    if (result.status === "error") {
      counts.error += 1;
      failuresInARow += 1;
      if (failuresInARow >= MAX_FAILURES_IN_A_ROW) break;
      continue;
    }
    failuresInARow = 0;

    if (result.status === "linked") {
      // Le filtre google_match_source IS NULL protège un lien posé entre-temps par le proprio ou l'admin.
      const { error: updateError } = await admin
        .from("listings")
        .update({
          google_place_id: result.place.placeId,
          google_name: result.place.name || null,
          google_rating: result.place.rating,
          google_review_count: result.place.reviewCount,
          google_maps_url: result.place.mapsUrl,
          google_rating_updated_at: now(),
          google_match_source: "auto",
          google_match_checked_at: null,
        })
        .eq("id", row.id as string)
        .is("google_match_source", null)
        .is("google_place_id", null);
      if (updateError) console.error("auto-link-google: écriture", updateError);
      else counts.linked += 1;
    } else {
      counts[result.status] += 1;
      await admin
        .from("listings")
        .update({ google_match_checked_at: now() })
        .eq("id", row.id as string)
        .is("google_match_source", null);
    }
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }

  return { candidates: candidates?.length ?? 0, ...counts, stoppedEarly: failuresInARow >= MAX_FAILURES_IN_A_ROW };
}
