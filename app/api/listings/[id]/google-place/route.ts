import { NextResponse } from "next/server";
import { getRequestLocale, t2 } from "@/lib/requestLocale";
import { createClient } from "@/lib/supabase/server";
import { adminSupabase } from "@/lib/sendMessage";
import { getGooglePlace, googlePlacesConfigured, searchGooglePlaces } from "@/lib/googlePlaces";

// Relier une fiche à un lieu Google (le proprio cherche, choisit, confirme) pour afficher sa note.
// GET ?q= : cherche des lieux · PUT { placeId } : relie la fiche · DELETE : retire le lien.
// Les colonnes google_* ne s'écrivent qu'ici et par la tâche mensuelle, avec le client service (un déclencheur de la base
// refuse toute écriture depuis une session).

async function ownedListing(req: Request, id: string) {
  const locale = getRequestLocale(req);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: NextResponse.json({ error: t2(locale, "Non authentifié", "Not authenticated") }, { status: 401 }), locale };
  }
  const { data: listing } = await supabase
    .from("listings")
    .select("id, title, city")
    .eq("id", id)
    .eq("host_id", user.id)
    .maybeSingle();
  if (!listing) {
    return { error: NextResponse.json({ error: t2(locale, "Annonce introuvable", "Listing not found") }, { status: 404 }), locale };
  }
  return { listing, locale };
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const owned = await ownedListing(req, id);
  if (owned.error) return owned.error;
  if (!googlePlacesConfigured()) {
    return NextResponse.json({ places: [], configured: false });
  }
  const q = new URL(req.url).searchParams.get("q") ?? "";
  const places = await searchGooglePlaces(q);
  return NextResponse.json({ places, configured: true });
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const owned = await ownedListing(req, id);
  if (owned.error) return owned.error;
  const { locale } = owned;

  const body = (await req.json().catch(() => null)) as { placeId?: unknown } | null;
  const placeId = typeof body?.placeId === "string" ? body.placeId : "";
  // On relit le lieu chez Google : l'identifiant doit exister, et la note enregistrée vient de Google, jamais du navigateur.
  const place = placeId ? await getGooglePlace(placeId) : null;
  if (!place) {
    return NextResponse.json({ error: t2(locale, "Lieu Google introuvable.", "Google place not found.") }, { status: 400 });
  }

  const { error } = await adminSupabase()
    .from("listings")
    .update({
      google_place_id: place.placeId,
      google_name: place.name || null,
      google_rating: place.rating,
      google_review_count: place.reviewCount,
      google_maps_url: place.mapsUrl,
      google_rating_updated_at: new Date().toISOString(),
      google_match_source: "owner",
      google_match_checked_at: null,
    })
    .eq("id", id);
  if (error) {
    console.error("google-place: échec enregistrement", error);
    return NextResponse.json({ error: t2(locale, "Impossible d'enregistrer le lieu Google.", "Could not save the Google place.") }, { status: 500 });
  }
  return NextResponse.json({ success: true, place });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const owned = await ownedListing(req, id);
  if (owned.error) return owned.error;
  const { locale } = owned;

  const { error } = await adminSupabase()
    .from("listings")
    .update({
      google_place_id: null,
      google_name: null,
      google_rating: null,
      google_review_count: null,
      google_maps_url: null,
      google_rating_updated_at: null,
      // « removed » : le proprio ne veut pas de ce lien, la tâche automatique ne le remettra jamais.
      google_match_source: "removed",
      google_match_checked_at: null,
    })
    .eq("id", id);
  if (error) {
    console.error("google-place: échec retrait", error);
    return NextResponse.json({ error: t2(locale, "Impossible de retirer le lieu Google.", "Could not remove the Google place.") }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
