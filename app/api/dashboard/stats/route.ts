import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buildConversations, conversationStats, daysSince, montrealMidnight, periodWindow, type Period } from "@/lib/dashboardStats";
import { googleRatingToShow } from "@/lib/googleRating";

// Chiffres du tableau de bord du proprio. Définitions uniques (lib/dashboardStats.ts) : un contact = un voyageur distinct, compté
// sur la période de sa première demande ; taux et délai de réponse sur ces mêmes conversations. Les consultations par période
// viennent de listing_view_daily (mesurées depuis la mise en service) ; « depuis le début » garde le compteur total de la fiche.
const MIN_VIEWS_FOR_CONVERSION = 10;

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const rawPeriod = searchParams.get("period") ?? "all";
  const period: Period = rawPeriod === "7d" || rawPeriod === "30d" || rawPeriod === "year" ? rawPeriod : "all";
  const listingIdFilter = searchParams.get("listingId") ?? null;
  const userId = user.id;

  // Fiches du proprio seulement (le filtre host_id vient de la session, jamais du navigateur).
  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
  let listingsQuery = admin
    .from("listings")
    .select("id, views_listing, published_at, is_published, google_rating, google_review_count, google_maps_url")
    .eq("host_id", userId);
  if (listingIdFilter) listingsQuery = listingsQuery.eq("id", listingIdFilter);
  const { data: listingRows } = await listingsQuery;
  const listings = listingRows ?? [];
  const listingIds = listings.map((l) => l.id as string);

  const w = periodWindow(period);

  // Consultations par jour pour ces fiches, et premier jour mesuré (le même pour tout le site : mise en service du comptage).
  const [{ data: dailyRows }, { data: firstDay }] = await Promise.all([
    listingIds.length > 0
      ? admin.from("listing_view_daily").select("day, views").in("listing_id", listingIds)
      : Promise.resolve({ data: [] as { day: string; views: number }[] }),
    admin.from("listing_view_daily").select("day").order("day", { ascending: true }).limit(1),
  ]);
  const daily = (dailyRows ?? []) as { day: string; views: number }[];
  const trackedSince = (firstDay?.[0]?.day as string | undefined) ?? null;
  const sumViews = (fromDay: string | null, toDayExclusive: string | null = null) =>
    daily.reduce((s, r) => (!fromDay || r.day >= fromDay) && (!toDayExclusive || r.day < toDayExclusive) ? s + r.views : s, 0);

  // Messages du proprio (jamais filtrés par période : voir lib/dashboardStats.ts)
  let messagesQuery = supabase
    .from("messages")
    .select("sender_id, receiver_id, created_at")
    .or(`receiver_id.eq.${userId},sender_id.eq.${userId}`)
    .order("created_at")
    .limit(5000);
  if (listingIdFilter) messagesQuery = messagesQuery.eq("listing_id", listingIdFilter);
  const { data: messages } = await messagesQuery;
  const convs = buildConversations(messages ?? [], userId);

  const current = conversationStats(convs, w.since);
  const previous = w.prevSince ? conversationStats(convs, w.prevSince, w.since) : null;

  // Consultations de la période
  const legacyTotal = listings.reduce((s, l) => s + ((l.views_listing as number | null) ?? 0), 0);
  const views = period === "all" ? legacyTotal : sumViews(w.sinceDay);
  const viewsPartial = period !== "all" && (trackedSince === null || (w.sinceDay !== null && trackedSince > w.sinceDay));
  const viewsPrev = w.prevSinceDay && w.sinceDay && trackedSince !== null && trackedSince <= w.prevSinceDay ? sumViews(w.prevSinceDay, w.sinceDay) : null;

  // Conversion : demandes / consultations sur la part de la période réellement mesurée (jamais un total ancien contre des visites récentes)
  const convStartDay = trackedSince === null ? null : w.sinceDay && w.sinceDay > trackedSince ? w.sinceDay : trackedSince;
  const measuredViews = convStartDay ? sumViews(convStartDay) : 0;
  const measuredContacts = convStartDay ? conversationStats(convs, montrealMidnight(convStartDay)).contacts : 0;
  const conversion = measuredViews >= MIN_VIEWS_FOR_CONVERSION ? measuredContacts / measuredViews : null;

  // Avis Kabanalouer de la période
  let reviews: { rating: number }[] = [];
  if (listingIds.length > 0) {
    let reviewsQuery = supabase.from("reviews").select("rating").in("listing_id", listingIds);
    if (w.since) reviewsQuery = reviewsQuery.gte("created_at", w.since.toISOString());
    const { data } = await reviewsQuery;
    reviews = (data ?? []) as { rating: number }[];
  }
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  // Note Google : seulement quand la portée est une seule fiche
  const google = listings.length === 1 ? googleRatingToShow(listings[0]) : null;

  const publishedDates = listings.filter((l) => l.is_published && l.published_at).map((l) => l.published_at as string).sort();

  return NextResponse.json({
    period,
    trackedSince,
    listingCount: listings.length,
    onlineDays: publishedDates.length > 0 ? daysSince(publishedDates[0]) : null,
    views,
    viewsPrev,
    viewsPartial,
    contacts: current.contacts,
    contactsPrev: previous ? previous.contacts : null,
    responseRate: current.responseRate,
    avgResponseMs: current.avgResponseMs,
    conversion,
    totalReviews: reviews.length,
    avgRating,
    google: google ? { rating: google.rating, count: google.count } : null,
  });
}
