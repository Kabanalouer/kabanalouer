"use server";

import { createClient } from "@supabase/supabase-js";
import { sendContactMessageNotification } from "@/lib/emails/contactMessageNotification";
import { CONTACT_SUBJECTS, SUBJECT_TAG, type ContactSubject } from "@/content/contact";

export type ContactFormState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; message: string };

export async function submitContactForm(
  _prev: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const name = ((formData.get("name") as string | null) ?? "").replace(/\s+/g, " ").trim();
  const email = (formData.get("email") as string | null)?.trim() ?? "";
  const message = (formData.get("message") as string | null)?.trim() ?? "";
  // Sujet choisi (liste fermée : une autre valeur est ignorée), lien du chalet (proprio seulement), et pour « Une idée ou
  // un problème » la page précédente et le type d'appareil, posés par le formulaire dans des champs cachés.
  const rawSubject = (formData.get("subject") as string | null) ?? "";
  const subjectKey: ContactSubject = (CONTACT_SUBJECTS as string[]).includes(rawSubject) ? (rawSubject as ContactSubject) : "voyageur";
  const chalet = subjectKey === "proprio" ? ((formData.get("chalet") as string | null) ?? "").trim() : "";
  const referrer = subjectKey === "idee" ? ((formData.get("referrer") as string | null) ?? "").trim() : "";
  const deviceRaw = subjectKey === "idee" ? ((formData.get("device") as string | null) ?? "") : "";
  const device = deviceRaw === "mobile" ? "mobile" : deviceRaw === "ordinateur" ? "ordinateur" : "";
  // Champ caché posé par ContactForm (langue de la page).
  const isEn = formData.get("locale") === "en";

  // Piège à robots rempli : on fait comme si tout allait bien, sans rien enregistrer
  if ((formData.get("website") as string | null)?.trim()) return { status: "success" };

  if (name.length > 160 || email.length > 254 || chalet.length > 300 || referrer.length > 500) {
    return { status: "error", message: isEn ? "One of the fields is too long." : "Un des champs est trop long." };
  }

  if (!name || !email || message.length < 10) {
    return {
      status: "error",
      message: isEn ? "Please fill in your name, your email and a message of at least 10 characters." : "Indiquez votre nom, votre courriel et un message d'au moins 10 caractères.",
    };
  }

  if (message.length > 5000) {
    return { status: "error", message: isEn ? "The message cannot exceed 5,000 characters." : "Le message ne peut pas dépasser 5000 caractères." };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { status: "error", message: isEn ? "Invalid email address." : "Adresse courriel invalide." };
  }

  // Précisions ajoutées sous le message (courriel reçu par l'équipe et message gardé en base)
  const details = [
    chalet ? `Chalet : ${chalet}` : "",
    referrer ? `Page précédente : ${referrer}` : "",
    device ? `Appareil : ${device}` : "",
  ].filter(Boolean);
  const fullMessage = details.length ? `${message}\n\n—\n${details.join("\n")}` : message;
  const subject = `Formulaire de contact : ${SUBJECT_TAG[subjectKey]}`;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Limites anti-inondation : même adresse 3 fois par heure, 30 messages par
  // heure au total (au-delà, c'est un robot — la boîte de Simon reste lisible).
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const [{ count: sameEmail }, { count: total }] = await Promise.all([
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", hourAgo),
    supabase.from("contact_messages").select("id", { count: "exact", head: true }).gte("created_at", hourAgo),
  ]);
  if ((sameEmail ?? 0) >= 3 || (total ?? 0) >= 30) {
    return { status: "error", message: isEn ? "Too many messages sent. Please try again later." : "Trop de messages envoyés. Réessayez plus tard." };
  }

  const { error } = await supabase
    .from("contact_messages")
    .insert({ name, email, subject, message: fullMessage });

  if (error) {
    console.error("contact_messages insert error:", error.message);
    return { status: "error", message: isEn ? "Something went wrong. Please try again." : "Une erreur est survenue. Veuillez réessayer." };
  }

  // Notification à l'admin — ne doit jamais faire échouer la soumission du
  // formulaire si Resend est indisponible (le message est déjà en base).
  try {
    const { error: emailError } = await sendContactMessageNotification({ name, email, message: fullMessage, tag: SUBJECT_TAG[subjectKey], lang: isEn ? "en" : "fr" });
    if (emailError) {
      console.error("sendContactMessageNotification error:", emailError.message);
    }
  } catch (emailErr) {
    console.error("sendContactMessageNotification threw:", emailErr);
  }

  return { status: "success" };
}
