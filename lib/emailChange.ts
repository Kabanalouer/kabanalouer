import { createHmac, timingSafeEqual } from "node:crypto";

// Changement d'adresse courriel du compte. Le jeton est signé (HMAC) et sans
// état : rien à stocker. Il contient le compte, l'adresse actuelle et la
// nouvelle adresse : une fois l'adresse changée, l'ancien lien ne correspond
// plus à l'adresse actuelle du compte et cesse de fonctionner (usage unique).
// Le lien n'ouvre qu'une page : seul le clic sur « Confirmer » (POST) change
// l'adresse, pour que les antivirus qui ouvrent les liens ne la changent pas.

export const EMAIL_CHANGE_TTL_MS = 24 * 60 * 60 * 1000;
// Caractères courants seulement (pas de < > " * % ni d'espace) : l'adresse finit dans un courriel HTML et dans des requêtes.
const EMAIL_RE = /^[a-z0-9._+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase();
  return v.length <= 254 && EMAIL_RE.test(v) ? v : null;
}

function secret(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY manquante");
  return `email-change:${key}`;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export type EmailChangeClaims = { userId: string; from: string; to: string };

export function createEmailChangeToken(claims: EmailChangeClaims, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ u: claims.userId, f: claims.from, t: claims.to, x: now + EMAIL_CHANGE_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readEmailChangeToken(token: unknown, now = Date.now()): EmailChangeClaims | null {
  if (typeof token !== "string") return null;
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      u?: unknown; f?: unknown; t?: unknown; x?: unknown;
    };
    if (typeof data.u !== "string" || typeof data.f !== "string" || typeof data.t !== "string") return null;
    if (typeof data.x !== "number" || data.x < now) return null;
    return { userId: data.u, from: data.f, to: data.t };
  } catch {
    return null;
  }
}

// « jean.tremblay@gmail.com » → « j…@gmail.com » : l'ancienne adresse ne doit
// pas apprendre la nouvelle en entier.
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  return `${local[0]}…@${domain}`;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}
