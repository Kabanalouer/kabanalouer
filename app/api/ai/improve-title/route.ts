import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { readAiJson } from "@/lib/aiBody";
import { checkAiRateLimit } from "@/lib/aiRateLimit";
import { NextResponse } from "next/server";
import { getRequestLocale, t2 } from "@/lib/requestLocale";

const SYSTEM_PROMPT =
  "Tu es un expert en optimisation de titres pour annonces de location de chalets. " +
  "Tu connais les meilleures pratiques Airbnb pour les titres qui convertissent. " +
  "Tu dois proposer UN seul titre accrocheur, évocateur et optimisé pour les moteurs de recherche. " +
  "Le titre doit OBLIGATOIREMENT faire 50 caractères ou moins. " +
  "Réponds UNIQUEMENT avec le titre, sans guillemets, sans explication.";

export async function POST(request: Request) {
  const locale = getRequestLocale(request);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: t2(locale, "Non autorisé", "Unauthorized") }, { status: 401 });

  if (!(await checkAiRateLimit(supabase, user.id, "improve-title"))) {
    return NextResponse.json(
      { error: t2(locale, "Vous avez atteint la limite de 200 générations IA par heure. Réessayez plus tard.", "You have reached the limit of 200 AI generations per hour. Please try again later.") },
      { status: 429 }
    );
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: t2(locale, "Clé API Anthropic manquante.", "Missing Anthropic API key.") }, { status: 503 });
  }

  const aiBody = await readAiJson(request);
  if (aiBody instanceof NextResponse) return aiBody;
  const { title, region, capacity, amenities } = aiBody;

  if (!title?.trim()) {
    return NextResponse.json({ error: t2(locale, "Titre requis.", "Title required.") }, { status: 400 });
  }

  const context = [
    `Titre actuel : "${title}"`,
    region ? `Région : ${region}` : null,
    capacity ? `Capacité : ${capacity} personnes` : null,
    Array.isArray(amenities) && amenities.length > 0
      ? `Équipements : ${amenities.slice(0, 8).join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 80,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: context }],
    });

    const raw = msg.content[0].type === "text" ? msg.content[0].text.trim() : "";
    if (!raw) return NextResponse.json({ error: t2(locale, "Génération échouée.", "Generation failed.") }, { status: 500 });

    return NextResponse.json({ title: raw.slice(0, 50) });
  } catch (err) {
    console.error("[improve-title]", err);
    return NextResponse.json({ error: t2(locale, "Erreur lors de la génération.", "Error while generating.") }, { status: 500 });
  }
}
