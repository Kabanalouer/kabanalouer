import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

function adminSupabase() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// In-memory throttle: one view increment per IP per listing per 5 minutes.
// Resets on cold start — intentional for a lightweight counter endpoint.
const viewThrottle = new Map<string, number>();
const THROTTLE_MS = 5 * 60 * 1000;

export async function POST(req: NextRequest) {
  // Only accept requests originating from the site itself
  const origin = req.headers.get("origin") ?? "";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "https://kabanalouer.vercel.app").replace(/\/$/, "");
  if (origin !== appUrl && origin !== "http://localhost:3000") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as { listingId?: unknown } | null;
  const listingId = typeof body?.listingId === "string" ? body.listingId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(listingId)) return NextResponse.json({ error: "Invalid listingId" }, { status: 400 });

  // Deduplicate rapid requests from the same IP+listing
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const key = `${ip}:${listingId}`;
  const now = Date.now();
  const last = viewThrottle.get(key);
  if (last && now - last < THROTTLE_MS) {
    return NextResponse.json({ ok: true });
  }
  viewThrottle.set(key, now);

  // Les robots (Google, aperçus de liens, moniteurs) ne sont pas des visiteurs.
  const userAgent = req.headers.get("user-agent") ?? "";
  if (!userAgent || /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor|uptime/i.test(userAgent)) {
    return NextResponse.json({ ok: true });
  }

  // Une seule source de comptage, atomique : +1 pour le jour (table listing_view_daily) et +1 au total de la fiche.
  const { error } = await adminSupabase().rpc("record_listing_view", { p_listing_id: listingId });
  if (error) console.warn("views: comptage impossible", error.message);

  return NextResponse.json({ ok: true });
}
