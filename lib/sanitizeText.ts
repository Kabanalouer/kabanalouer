// Textes libres écrits par un proprio (description, présentation, réponses aux
// avis) : aucun HTML conservé. Le texte est toujours affiché en texte brut (React
// échappe tout), et la base de données retire aussi les balises à l'enregistrement
// (déclencheurs strip_html_tags) — ceci sert aux routes serveur et aux aperçus.

// Exige une lettre ou « ! » après « < » : « 2 < 3 » reste intact.
const HTML_TAG = /<\/?[a-zA-Z!][^>]*>/g;

export function stripHtmlTags(text: string): string;
export function stripHtmlTags(text: string | null | undefined): string | null;
export function stripHtmlTags(text: string | null | undefined): string | null {
  if (text === null || text === undefined) return null;
  return text.replace(HTML_TAG, "");
}
