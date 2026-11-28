import type { Metadata } from "next";

// Titres et descriptions des pages SEO calculées (thèmes, régions, villes, pas cher) : longueurs adaptées aux résultats Google.
// Appelé par lib/themeRouting.ts, lib/placeRouting.ts et lib/dealsRouting.ts. Google coupe un titre vers 60 caractères et une description vers 155 à 160.

const BRAND = " | Kabanalouer";
const TITLE_MAX = 60;
const DESC_MAX = 160;

// Le gabarit du layout ajoute « | Kabanalouer ». Si cet ajout fait dépasser 60 caractères, le titre est publié sans la marque
// (`absolute`), puis sans « + N autour » et sans « · N chalets » si le titre seul dépasse encore. `og` garde toujours la marque.
export function seoTitle(title: string): { meta: Metadata["title"]; og: string } {
  const og = `${title}${BRAND}`;
  if (og.length <= TITLE_MAX) return { meta: title, og };
  const shorter = [title, title.replace(/\s\+\s[^·+]*$/, ""), title.replace(/\s[·+]\s[^·+]*$/, "")];
  const fit = shorter.find((t) => t.length <= TITLE_MAX);
  return { meta: { absolute: fit ?? title }, og };
}

// Coupe à la dernière phrase complète qui tient dans 160 caractères, sinon au dernier mot avec « … ».
export function seoDescription(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= DESC_MAX) return t;
  const cut = t.slice(0, DESC_MAX);
  const sentenceEnd = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("? "), cut.lastIndexOf("! "), cut.endsWith(".") ? cut.length - 1 : -1);
  if (sentenceEnd >= 90) return cut.slice(0, sentenceEnd + 1);
  const space = cut.lastIndexOf(" ", DESC_MAX - 2);
  return `${cut.slice(0, space > 0 ? space : DESC_MAX - 1).replace(/[,;:\s]+$/, "")}…`;
}
