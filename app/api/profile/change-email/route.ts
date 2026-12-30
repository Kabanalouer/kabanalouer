import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { getRequestLocale, t2 } from "@/lib/requestLocale";
import { createEmailChangeToken, escapeLike, normalizeEmail } from "@/lib/emailChange";
import { sendEmailChangeConfirmEmail, sendEmailChangeRequestedNoticeEmail } from "@/lib/emails/emailChange";

// Première étape du changement d'adresse : envoie un lien de confirmation à la
// NOUVELLE adresse. Rien ne change tant que le lien n'est pas confirmé
// (/api/profile/confirm-email).

// Limite simple par compte (mémoire de l'instance) : 3 demandes par 10 minutes.
const recent = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 3;

export async function POST(request: Request) {
  const locale = getRequestLocale(request);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: t2(locale, "Non autorisé", "Unauthorized") }, { status: 401 });
  }

  let body: { email?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t2(locale, "Requête invalide.", "Invalid request.") }, { status: 400 });
  }

  const newEmail = normalizeEmail(body.email);
  if (!newEmail) {
    return NextResponse.json({ error: t2(locale, "Entrez une adresse courriel valide.", "Enter a valid email address.") }, { status: 400 });
  }
  const currentEmail = user.email.toLowerCase();
  if (newEmail === currentEmail) {
    return NextResponse.json({ error: t2(locale, "C'est déjà l'adresse de votre compte.", "That is already your account address.") }, { status: 400 });
  }

  const now = Date.now();
  const hits = (recent.get(user.id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_REQUESTS) {
    return NextResponse.json({ error: t2(locale, "Trop de demandes. Réessayez dans quelques minutes.", "Too many requests. Try again in a few minutes.") }, { status: 429 });
  }
  recent.set(user.id, [...hits, now]);

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

  const { data: taken } = await admin.from("users").select("id").ilike("email", escapeLike(newEmail)).neq("id", user.id).limit(1);
  if (taken && taken.length > 0) {
    return NextResponse.json({ error: t2(locale, "Cette adresse est déjà utilisée par un autre compte.", "This address is already used by another account.") }, { status: 409 });
  }

  const { data: profile } = await admin.from("users").select("preferred_language").eq("id", user.id).maybeSingle();
  const lang = profile?.preferred_language === "en" ? "en" : profile?.preferred_language === "fr" ? "fr" : locale;

  const token = createEmailChangeToken({ userId: user.id, from: currentEmail, to: newEmail });
  const { error } = await sendEmailChangeConfirmEmail({ to: newEmail, lang, token });
  if (error) {
    console.error("profile/change-email: envoi du courriel échoué", error);
    return NextResponse.json({ error: t2(locale, "Impossible d'envoyer le courriel de confirmation.", "Could not send the confirmation email.") }, { status: 500 });
  }
  // Avertit l'adresse actuelle dès la demande (pas seulement après le changement).
  const { error: noticeError } = await sendEmailChangeRequestedNoticeEmail({ to: currentEmail, lang, newEmail });
  if (noticeError) console.error("profile/change-email: avis à l'adresse actuelle non envoyé", noticeError);
  return NextResponse.json({ sent: true });
}
