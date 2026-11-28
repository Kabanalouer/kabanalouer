import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { rowFromDb } from "@/lib/themeData";
import { PROMO_DISPLAY_COLUMNS, visiblePromoFilter, type PromoDisplay } from "@/lib/promoLabel";
import type { DealRow } from "@/lib/dealsStats";

// Lecture des fiches et des promos visibles pour la page /chalets/pas-cher (client service, côté serveur seulement).
// Cache d'une heure, clé = la date du jour : une promo qui se termine disparaît au plus tard le lendemain, et la
// fenêtre « visible aujourd'hui » ne dépend jamais d'une date périmée.

const COLUMNS =
  "id, title, title_en, region, city, price_low, price_on_request, capacity, bedrooms, photos, amenities, listing_number, custom_slug, unclaimed_rank, score, created_at, site_name, claim_email, host_id, reduced_mobility, accessibility_features, dogs_allowed, dogs_max, dogs_size_limit, dogs_fee_type, dogs_fee_amount, latitude, longitude";

async function fetchDeals(today: string): Promise<{ rows: DealRow[]; updatedAt: string }> {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
  const [{ data, error }, { data: promoRows, error: promoError }] = await Promise.all([
    supabase.from("listings").select(COLUMNS).eq("is_published", true).eq("is_test", false).limit(1000),
    supabase
      .from("promotions")
      .select(`listing_id, created_at, ${PROMO_DISPLAY_COLUMNS}`)
      .eq("is_active", true)
      .or(visiblePromoFilter(today))
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  if (error) console.error("dealsData: erreur Supabase (fiches)", error);
  if (promoError) console.error("dealsData: erreur Supabase (promos)", promoError);
  // La promo la plus récente de chaque chalet
  const promoByListing = new Map<string, PromoDisplay>();
  for (const p of promoRows ?? []) {
    const id = p.listing_id as string;
    if (!promoByListing.has(id)) promoByListing.set(id, p as unknown as PromoDisplay);
  }
  const rows = ((data ?? []) as unknown as Record<string, unknown>[]).map((raw): DealRow => {
    const site = typeof raw.site_name === "string" && raw.site_name.trim() ? raw.site_name.trim() : null;
    return { ...rowFromDb(raw), ownerLabel: site, promo: promoByListing.get(String(raw.id)) ?? null };
  });
  return { rows, updatedAt: new Date().toISOString() };
}

const cachedDeals = unstable_cache(fetchDeals, ["deals-data-v1"], { revalidate: 3600 });

export const getDealsData = () => cachedDeals(new Date().toISOString().split("T")[0]);
