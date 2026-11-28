import { lookup } from "node:dns/promises";

// Résolveur remplaçable par les essais (aucun accès réseau).
export const resolver = { lookup };
import net from "node:net";

// Adresse IP interne, de bouclage, de lien local ou réservée : jamais téléchargée.
export function isPrivateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b, c] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      // Seulement 192.0.0.0/24 et 192.0.2.0/24 : le reste de 192.0.x.x est public (WordPress.com, 192.0.78.x)
      (a === 192 && (b === 168 || (b === 0 && (c === 0 || c === 2)))) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::" || v === "::1") return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    if (v.startsWith("::ffff:")) return true;
    return /^(fc|fd|fe[89ab])/.test(v);
  }
  return true; // format inconnu : refusé
}

// Un nom de domaine peut pointer vers une adresse interne : on vérifie l'adresse réelle
// derrière le nom avant chaque téléchargement. (Il reste une très courte fenêtre entre la
// vérification et la connexion ; l'attaque exige que le lot contienne une adresse piégée.)
export async function assertPublicHost(hostname: string): Promise<boolean> {
  try {
    const addresses = await resolver.lookup(hostname, { all: true, verbatim: true });
    return addresses.length > 0 && !addresses.some((a) => isPrivateAddress(a.address));
  } catch {
    return false;
  }
}

export async function readCapped(res: Response, max: number): Promise<Buffer | null> {
  if (!res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}


// Téléchargement d'un texte (calendrier iCal) depuis une adresse fournie par un utilisateur : https seulement,
// adresse réelle derrière le nom vérifiée à chaque étape, redirections suivies à la main (3 au plus), taille plafonnée.
export async function fetchPublicText(
  url: string,
  opts: { maxBytes: number; timeoutMs: number; headers?: Record<string, string> },
): Promise<{ status: number; text: string | null }> {
  let current = url;
  for (let hop = 0; hop <= 3; hop++) {
    const u = new URL(current);
    if (u.protocol !== "https:" || u.username || u.password || !(await assertPublicHost(u.hostname))) {
      return { status: 0, text: null };
    }
    const res = await fetch(current, { redirect: "manual", signal: AbortSignal.timeout(opts.timeoutMs), headers: opts.headers });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return { status: res.status, text: null };
      current = new URL(location, current).toString();
      continue;
    }
    if (!res.ok) return { status: res.status, text: null };
    if (Number(res.headers.get("content-length") ?? 0) > opts.maxBytes) return { status: 0, text: null };
    const buf = await readCapped(res, opts.maxBytes);
    return { status: res.status, text: buf ? buf.toString("utf8") : null };
  }
  return { status: 0, text: null };
}
