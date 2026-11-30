import { normalizePhotos } from "@/lib/photo";
import { previewPath } from "@/lib/claims/tokens";
import type { adminSupabase } from "@/lib/sendMessage";

// Cartes de la liste d'aperçu privé (/apercu/[jeton]) : les brouillons de l'adresse du jeton, PREVIEW_PAGE_SIZE à la fois.
// Un propriétaire peut en avoir plus de 100 : la page affiche les premières, « Voir plus » (action preview-more) demande les suivantes.
// Lecture avec le client service ; le jeton a déjà été vérifié par l'appelant.

export const PREVIEW_PAGE_SIZE = 10;

export type PreviewCard = {
  id: string;
  title: string;
  place: string | null;
  photo: string | null;
  href: string;
};

export async function loadPreviewCards(
  admin: ReturnType<typeof adminSupabase>,
  claimEmail: string,
  jeton: string,
  offset: number,
  isEn: boolean
): Promise<{ cards: PreviewCard[]; total: number }> {
  const { data, count } = await admin
    .from("listings")
    .select("id, title, title_en, city, region, photos", { count: "exact" })
    .eq("claim_email", claimEmail)
    .eq("claim_status", "unclaimed")
    .eq("mode_publication", "brouillon")
    .eq("is_test", false)
    // id en second : un ordre stable, sinon une même fiche pourrait revenir d'une tranche à l'autre
    .order("title")
    .order("id")
    .range(offset, offset + PREVIEW_PAGE_SIZE - 1);

  const cards = (data ?? []).map((l) => ({
    id: l.id as string,
    title: ((isEn ? (l.title_en as string | null) : null) || (l.title as string | null) || "") as string,
    place: [l.city, l.region].filter(Boolean).join(", ") || null,
    photo: normalizePhotos(l.photos)[0]?.url ?? null,
    href: previewPath(isEn ? "en" : "fr", jeton, l.id as string),
  }));
  return { cards, total: count ?? cards.length };
}
