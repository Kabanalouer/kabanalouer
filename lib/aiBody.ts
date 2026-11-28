import { NextResponse } from "next/server";

// Les routes IA envoient le corps tel quel à un modèle payant : on refuse tout corps de plus de 30 000 caractères
// (une description d'annonce en fait quelques milliers) avant de l'analyser.
export const AI_BODY_MAX_CHARS = 30_000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function readAiJson(request: Request): Promise<any | NextResponse> {
  const text = await request.text().catch(() => "");
  if (text.length > AI_BODY_MAX_CHARS) {
    return NextResponse.json({ error: "Requête trop volumineuse" }, { status: 413 });
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
}
