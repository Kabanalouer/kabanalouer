import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { autoLinkGoogleBatch } from "@/lib/autoLinkGoogle";
import { googlePlacesConfigured } from "@/lib/googlePlaces";

export const maxDuration = 300;

// Chaque jour à 7 h 30 UTC : relie automatiquement à leur lieu Google les fiches publiées qui n'en ont pas
// (règles et protections dans lib/autoLinkGoogle.ts). 100 fiches par passage, celles au meilleur score d'abord.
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

  const { failed, ...result } = await autoLinkGoogleBatch(admin);
  if (failed) return NextResponse.json({ error: failed }, { status: 500 });
  return NextResponse.json(result);
}
