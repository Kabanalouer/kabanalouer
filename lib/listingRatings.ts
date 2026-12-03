import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { pickCardRating } from "@/lib/listingRating";

// Notes de toutes les fiches publiées, en une lecture : { idDeLaFiche: [note, nombreDAvis] }. Seules les fiches qui ont une
// note y figurent, plus les fiches non revendiquées sans note, marquées [0, 0]. Lues avec le client service (aucune donnée privée : une note et un nombre) et gardées 10 minutes.
export type ListingRatingsMap = Record<string, [number, number]>;

async function readRatings(): Promise<ListingRatingsMap> {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

  const reviewSums = new Map<string, { sum: number; count: number }>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from("reviews").select("listing_id, rating").order("id").range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) {
      const cur = reviewSums.get(r.listing_id as string) ?? { sum: 0, count: 0 };
      cur.sum += r.rating as number;
      cur.count += 1;
      reviewSums.set(r.listing_id as string, cur);
    }
    if (!data || data.length < 1000) break;
  }

  const out: ListingRatingsMap = {};
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("listings")
      .select("id, claim_status, google_rating, google_review_count, google_maps_url")
      .eq("is_published", true)
      .order("id")
      .range(from, from + 999);
    if (error) throw error;
    for (const l of data ?? []) {
      const s = reviewSums.get(l.id as string);
      const rating = pickCardRating(s ? { avg: s.sum / s.count, count: s.count } : null, l);
      if (rating) out[l.id as string] = [rating.value, rating.count];
      // Fiche non revendiquée sans note : [0, 0] = rien à afficher, pas même « Nouveau » (décision de Simon, 2026-12-03).
      else if (l.claim_status === "unclaimed") out[l.id as string] = [0, 0];
    }
    if (!data || data.length < 1000) break;
  }
  return out;
}

const cached = unstable_cache(readRatings, ["listing-ratings-v2"], { revalidate: 600 });

// Une panne de lecture ne doit jamais casser une page : sans notes, les cartes affichent « Nouveau ».
export async function getListingRatings(): Promise<ListingRatingsMap> {
  try {
    return await cached();
  } catch (e) {
    console.warn("listing-ratings: lecture impossible", e);
    return {};
  }
}
