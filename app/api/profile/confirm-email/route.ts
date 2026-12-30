import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { getRequestLocale, t2 } from "@/lib/requestLocale";
import { readEmailChangeToken } from "@/lib/emailChange";
import { sendEmailChangedNoticeEmail } from "@/lib/emails/emailChange";

// Deuxième étape : le propriétaire, connecté, confirme depuis le lien reçu à la
// nouvelle adresse. On change l'adresse de connexion ET celle où arrivent les
// notifications (public.users.email, lue par les crons), puis on avertit
// l'ancienne adresse.
export async function POST(request: Request) {
  const locale = getRequestLocale(request);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) {
    return NextResponse.json({ error: t2(locale, "Connectez-vous d'abord.", "Sign in first.") }, { status: 401 });
  }

  let body: { token?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: t2(locale, "Requête invalide.", "Invalid request.") }, { status: 400 });
  }

  const claims = readEmailChangeToken(body.token);
  const invalid = NextResponse.json(
    { error: t2(locale, "Ce lien est invalide ou a expiré. Refaites la demande depuis votre profil.", "This link is invalid or has expired. Make the request again from your profile.") },
    { status: 400 },
  );
  if (!claims || claims.userId !== user.id) return invalid;

  const currentEmail = user.email.toLowerCase();
  // Déjà changée (ou changée depuis la demande) : le lien ne vaut plus rien.
  if (claims.from !== currentEmail) return invalid;

  const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

  const { data: taken } = await admin.from("users").select("id").eq("email", claims.to).neq("id", user.id).limit(1);
  if (taken && taken.length > 0) {
    return NextResponse.json({ error: t2(locale, "Cette adresse est déjà utilisée par un autre compte.", "This address is already used by another account.") }, { status: 409 });
  }

  const { data: profile } = await admin.from("users").select("preferred_language").eq("id", user.id).maybeSingle();
  const lang = profile?.preferred_language === "en" ? "en" : profile?.preferred_language === "fr" ? "fr" : locale;

  const { error: authError } = await admin.auth.admin.updateUserById(user.id, { email: claims.to, email_confirm: true });
  if (authError) {
    console.error("profile/confirm-email: échec du changement d'adresse de connexion", authError);
    return NextResponse.json({ error: t2(locale, "Impossible de changer l'adresse pour l'instant.", "Could not change the address right now.") }, { status: 500 });
  }

  const { error: profileError } = await admin.from("users").update({ email: claims.to }).eq("id", user.id);
  if (profileError) {
    // Les deux adresses doivent rester identiques : on remet l'ancienne.
    console.error("profile/confirm-email: échec de la mise à jour du profil, retour arrière", profileError);
    await admin.auth.admin.updateUserById(user.id, { email: claims.from, email_confirm: true });
    return NextResponse.json({ error: t2(locale, "Impossible de changer l'adresse pour l'instant.", "Could not change the address right now.") }, { status: 500 });
  }

  // Par prudence : les autres appareils connectés avec l'ancienne adresse sont déconnectés.
  // Un échec ne défait pas le changement : on le journalise et on le signale à l'écran.
  let othersSignedOut = false;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      const { error: signOutError } = await admin.auth.admin.signOut(session.access_token, "others");
      if (signOutError) console.error("profile/confirm-email: déconnexion des autres appareils échouée", signOutError);
      else othersSignedOut = true;
    } else {
      console.error("profile/confirm-email: aucune session pour déconnecter les autres appareils");
    }
  } catch (error) {
    console.error("profile/confirm-email: déconnexion des autres appareils échouée", error);
  }

  const { error: noticeError } = await sendEmailChangedNoticeEmail({ to: claims.from, lang, newEmail: claims.to });
  if (noticeError) console.error("profile/confirm-email: avis à l'ancienne adresse non envoyé", noticeError);

  return NextResponse.json({ changed: true, email: claims.to, othersSignedOut });
}
