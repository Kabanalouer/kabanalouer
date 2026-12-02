import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { getGooglePlace, googlePlacesConfigured } from "@/lib/googlePlaces";

export const maxDuration = 120;

// Chaque jour à 7 h UTC : remet à jour la note Google des fiches publiées reliées à un lieu, par tranches de 40, en
// commençant par les plus anciennes ; une note n'est relue que si elle a plus de 25 jours (Google demande de ne pas
// garder ces données plus de 30 jours). Si Google ne répond pas, l'ancienne note reste affichée jusqu'à la prochaine tentative.
const BATCH = 40;
const MAX_AGE_DAYS = 25;
const PAUSE_MS = 150;

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!googlePlacesConfigured()) {
    return NextResponse.json({ skipped: "GOOGLE_PLACES_API_KEY absente" });
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  const cutoff = new Date(Date.now() - MAX_AGE_DAYS * 86_400_000).toISOString();
  const { data: due, error } = await admin
    .from("listings")
    .select("id, google_place_id")
    .not("google_place_id", "is", null)
    .eq("is_published", true)
    .or(`google_rating_updated_at.is.null,google_rating_updated_at.lt.${cutoff}`)
    .order("google_rating_updated_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) {
    console.error("refresh-google-ratings: lecture", error);
    return NextResponse.json({ error: "Lecture impossible" }, { status: 500 });
  }

  let updated = 0;
  let failed = 0;
  for (const row of due ?? []) {
    const place = await getGooglePlace(row.google_place_id as string);
    if (!place) {
      failed += 1;
      continue;
    }
    const { error: updateError } = await admin
      .from("listings")
      .update({
        google_name: place.name || null,
        google_rating: place.rating,
        google_review_count: place.reviewCount,
        google_maps_url: place.mapsUrl,
        google_rating_updated_at: new Date().toISOString(),
      })
      .eq("id", row.id as string);
    if (updateError) failed += 1;
    else updated += 1;
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
  return NextResponse.json({ due: due?.length ?? 0, updated, failed });
}
