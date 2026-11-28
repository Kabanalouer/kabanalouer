import Anthropic from "@anthropic-ai/sdk";
import { unstable_cache } from "next/cache";
import { REGIONS } from "@/lib/regions";

// Version anglaise des pages thème : le gabarit produit le texte français (une seule source de vérité), puis ce module
// le traduit en anglais. Ainsi l'anglais a toujours les mêmes sections, les mêmes chiffres et les mêmes phrases que le
// français, sans maintenir deux versions. Traductions mises en cache 30 jours (clé = les textes eux-mêmes : un texte
// inchangé garde exactement la même traduction) ; en cas d'échec, le texte français est affiché plutôt qu'une page vide.
// Contenu éditorial seulement : aucune donnée personnelle n'est envoyée.

const MODEL = "claude-haiku-5-5";
const CHUNK = 40;
const REVALIDATE_SECONDS = 60 * 60 * 24 * 30;

const GLOSSARY = REGIONS.map((r) => `${r.name} → ${r.nameEn}`).join("; ");

const SYSTEM = `You translate short pieces of French website copy into English for Kabanalouer, a cabin rental marketplace in Quebec (direct contact between travelers and owners, no service fees).
Rules:
- You receive a JSON array of French strings. Return ONLY a JSON array of English strings, same length, same order, no commentary, no code fence.
- Translate faithfully and naturally (Canadian English, concise, sentence case). Never add, remove or reinterpret information.
- Keep every number as digits, exactly as given (reformat only the style: "1 600 $" → "$1,600", "150 $/nuit" → "$150/night", "à partir de 87 $" → "from $87", "10 à 15 minutes" → "10 to 15 minutes").
- Durations keep every digit as given: "1 h à 1 h 30" → "1 hr to 1 hr 30 min", "30 minutes" → "30 minutes". Never convert units or rewrite numbers (no "1.5 hours").
- Keep markdown links "[text](url)": translate the text, never change the url.
- "chalet" → "cabin"; "propriétaire" and "proprio" → "owner"; "voyageurs" → "guests"; "frais de service" → "service fees"; "Québec" (the province) → "Quebec"; "région de Québec" → "Quebec City region"; "Kabanalouer", "Kéroul", "Starlink", "J1772", "Tesla", "Mbps" stay unchanged.
- Region names: ${GLOSSARY}. Place names (cities, lakes, villages) stay unchanged.
- Region names take no article except where the glossary has one ("Lanaudière", never "the Lanaudière"; "the Laurentians").
- "rivière" → "river"; "fleuve" → "the St. Lawrence" (or "large river" if not about Quebec); "lac, rivière ou fleuve" → "lake, river or St. Lawrence". Never repeat the same word twice in a list.
- "Louer un chalet" → "Rent a cabin". Headings stay headings (no final period added). Questions stay questions.
- A string that is only a name, a number, a symbol or already English is returned unchanged.`;

const digitsOf = (s: string) => (s.match(/\d+/g) ?? []).sort().join("|");
const linksOf = (s: string) => (s.match(/\]\([^)]*\)/g) ?? []).join("|");
const sane = (fr: string, en: string) => !!en.trim() && digitsOf(fr) === digitsOf(en) && linksOf(fr) === linksOf(en);

async function callModel(client: Anthropic, strings: string[]): Promise<string[] | null> {
  const msg = await client.messages.create({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM,
    messages: [{ role: "user", content: JSON.stringify(strings) }],
  });
  const block = msg.content.find((b) => b.type === "text");
  const raw = block && block.type === "text" ? block.text.trim() : "";
  const json = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) && parsed.length === strings.length && parsed.every((x) => typeof x === "string") ? (parsed as string[]) : null;
  } catch {
    return null;
  }
}

// Une tranche de textes → leurs traductions (même longueur). Lève une erreur si tout échoue : rien n'est alors mis en cache.
async function translateChunk(strings: string[]): Promise<string[]> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, timeout: 40_000 });
  let out = await callModel(client, strings);
  if (!out) out = await callModel(client, strings);
  if (!out) throw new Error("Traduction illisible");
  // Garde-fou : chiffres et adresses identiques ; sinon on retraduit ce texte seul, puis on garde le français
  const fixed: string[] = [];
  for (let i = 0; i < strings.length; i++) {
    if (sane(strings[i], out[i])) { fixed.push(out[i]); continue; }
    const again = await callModel(client, [strings[i]]);
    if (!(again && sane(strings[i], again[0]))) console.warn("[translateTheme] texte laissé en français :", strings[i].slice(0, 80));
    fixed.push(again && sane(strings[i], again[0]) ? again[0] : strings[i]);
  }
  return fixed;
}

const cachedChunk = unstable_cache(translateChunk, ["theme-en-v4"], { revalidate: REVALIDATE_SECONDS });

// Apostrophes typographiques, comme sur le reste du site
const polish = (s: string) => s.replace(/'/g, "’");

export async function translateStrings(strings: string[]): Promise<Map<string, string>> {
  const dict = new Map<string, string>();
  const unique = [...new Set(strings.filter((s) => s.trim() && /[A-Za-zÀ-ÿ]/.test(s)))];
  if (unique.length === 0 || !process.env.ANTHROPIC_API_KEY) return dict;
  const chunks: string[][] = [];
  for (let i = 0; i < unique.length; i += CHUNK) chunks.push(unique.slice(i, i + CHUNK));
  const results = await Promise.all(
    chunks.map(async (c) => {
      try {
        return await cachedChunk(c);
      } catch (e) {
        console.warn("[translateTheme] échec, texte français conservé", e instanceof Error ? e.message : e);
        return c;
      }
    })
  );
  chunks.forEach((c, ci) => c.forEach((fr, i) => dict.set(fr, polish(results[ci][i]))));
  return dict;
}
