// Adresse web du proprio (users.website_url) et détection d'adresses dans les
// textes libres. Utilisé côté navigateur (message d'erreur immédiat) ET côté
// serveur (app/api/profile/website). Les mêmes règles sont aussi appliquées
// par le déclencheur sanitize_users_text() dans la base de données.

export const WEBSITE_URL_MAX_LENGTH = 200;

// Raccourcisseurs refusés : ils cachent la destination réelle du lien.
const URL_SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "cutt.ly",
];

const OWN_DOMAIN = "kabanalouer.ca";

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export type WebsiteUrlResult =
  | { ok: true; value: string | null }
  | { ok: false };

/**
 * Normalise et valide l'adresse saisie.
 * - champ vide → { ok: true, value: null }
 * - « chaletdulac.ca » → « https://chaletdulac.ca » (https:// ajouté)
 * - seulement http(s), domaine avec un point, 200 caractères max, pas de
 *   raccourcisseur, pas de lien vers kabanalouer.ca.
 */
export function normalizeWebsiteUrl(input: unknown): WebsiteUrlResult {
  if (input === null || input === undefined) return { ok: true, value: null };
  if (typeof input !== "string") return { ok: false };
  const raw = input.trim();
  if (!raw) return { ok: true, value: null };
  if (raw.length > WEBSITE_URL_MAX_LENGTH || /\s/.test(raw)) return { ok: false };

  // Un schéma explicite (« xxx: ») autre que http(s) est refusé : javascript:,
  // data:, mailto:, ftp:… Un simple « domaine:8080 » n'est pas un schéma.
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(raw);
  const looksLikeHostPort = /^[^/?#:@]+:\d+(?:[/?#]|$)/.test(raw);
  if (scheme && !looksLikeHostPort && !/^https?:\/\//i.test(raw)) return { ok: false };

  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  if (withScheme.length > WEBSITE_URL_MAX_LENGTH) return { ok: false };

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false };
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return { ok: false };
  if (url.username || url.password) return { ok: false };

  const host = url.hostname.toLowerCase();
  // Domaine valide avec un point : refuse « test », « localhost », une adresse IP v6.
  // (new URL() convertit déjà les noms accentués en ASCII « xn-- ».)
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) return { ok: false };
  if (/^\d+(\.\d+){3}$/.test(host)) return { ok: false };
  if (URL_SHORTENERS.some((d) => matchesDomain(host, d))) return { ok: false };
  if (matchesDomain(host, OWN_DOMAIN)) return { ok: false };

  // Valeur enregistrée telle que saisie (avec https:// ajouté au besoin),
  // sans la barre oblique finale d'une adresse sans chemin.
  const value = url.pathname === "/" && !url.search && !url.hash
    ? `${url.protocol}//${url.host}`
    : url.toString();
  if (value.length > WEBSITE_URL_MAX_LENGTH) return { ok: false };
  return { ok: true, value };
}

/** Nom de domaine propre pour l'affichage : sans https://, sans www., sans barre oblique finale. */
export function websiteDisplayHost(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    const host = u.hostname.replace(/^www\./i, "");
    const path = u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, "");
    return `${host}${path}` || null;
  } catch {
    return null;
  }
}

// Adresse ou nom de domaine dans un texte : http(s)://, www., ou « mot.ca » /
// « mot.com » / etc. Volontairement limité aux extensions courantes pour ne pas
// déclencher sur « 3.5 » ou « fin.Ensuite ».
const TLDS = "ca|com|net|org|info|biz|qc\\.ca|quebec|travel|ltd|co|io|me|tv|ws|fr|app";
const URL_IN_TEXT = new RegExp(
  `(?:https?://|www\\.)\\S+|\\b[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})\\b(?![a-z0-9-])`,
  "i",
);

/** Vrai si le texte contient une adresse web ou un nom de domaine. */
export function containsUrlLike(text: string | null | undefined): boolean {
  if (!text) return false;
  return URL_IN_TEXT.test(text);
}
