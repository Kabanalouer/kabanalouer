import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getRequestLocale, t2 } from "@/lib/requestLocale";
import { normalizeWebsiteUrl } from "@/lib/url";

// Enregistre le site web du proprio après validation côté serveur (mêmes règles
// que le navigateur, lib/url.ts). Écrit avec la session du proprio : la RLS
// « auth.uid() = id » garantit qu'il ne peut modifier que sa propre ligne.
export async function PATCH(request: Request) {
  const locale = getRequestLocale(request);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: t2(locale, "Non autorisé", "Unauthorized") }, { status: 401 });

  let body: { website_url?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t2(locale, "Requête invalide.", "Invalid request.") }, { status: 400 });
  }

  const result = normalizeWebsiteUrl(body.website_url);
  if (!result.ok) {
    return NextResponse.json(
      { error: t2(locale, "Entrez une adresse web valide, par exemple chaletdulac.ca", "Enter a valid web address, for example chaletdulac.ca") },
      { status: 400 },
    );
  }

  const { error } = await supabase.from("users").update({ website_url: result.value }).eq("id", user.id);
  if (error) {
    console.error("profile/website: échec sauvegarde", error);
    return NextResponse.json({ error: t2(locale, "Erreur lors de la sauvegarde.", "Error while saving.") }, { status: 500 });
  }
  return NextResponse.json({ website_url: result.value });
}
