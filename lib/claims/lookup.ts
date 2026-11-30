import { unstable_cache } from "next/cache";
import { adminSupabase } from "@/lib/sendMessage";
import { buildListingPath } from "@/lib/listingUrl";
import { firstPhotoUrl } from "@/lib/photo";
import { maskEmail } from "@/lib/claims/maskedEmail";
import { normalizeDest } from "@/lib/destinationSearch";
import { airbnbRoomId } from "@/lib/listingImport";

// Fiches non revendiquées (en ligne OU en brouillon : un propriétaire invité qui n'a pas encore activé ses fiches doit
// pouvoir les retrouver) qui pourraient être celles d'un proprio qui arrive pour inscrire son chalet : trouvées par CITQ (étape « Votre chalet est peut-être déjà sur Kabanalouer »)
// ou par courriel du compte (bandeau du tableau de bord). Lues avec le client service : seules des
// données déjà publiques sur la fiche (titre, ville, photo) et l'adresse MASQUÉE sortent du serveur.

export type UnclaimedMatch = {
  id: string;
  title: string;
  city: string | null;
  photo: string | null;
  path: string | null;
  maskedEmail: string | null;
  // Voyageurs distincts qui ont écrit à cette fiche non réclamée (seulement posé par attachPendingRequests, page « Trouver mon chalet »)
  pendingRequests?: number;
};

const COLUMNS = "id, title, title_en, city, region, photos, listing_number, custom_slug, claim_email, is_published";

// Réclamable = en ligne, ou brouillon préparé pour un propriétaire (`mode_publication`, colonne privée : client service seulement).
// Une fiche non publiée sans ce mode (en cours d'import, en pause) ne se trouve jamais par la recherche.
const CLAIMABLE = "is_published.eq.true,mode_publication.eq.brouillon";

type Row = {
  id: string;
  title: string | null;
  title_en: string | null;
  city: string | null;
  region: string | null;
  photos: unknown;
  listing_number: number | null;
  custom_slug: string | null;
  claim_email: string | null;
  is_published: boolean | null;
};

function toMatch(row: Row, locale: "fr" | "en"): UnclaimedMatch {
  return {
    id: row.id,
    title: ((locale === "en" ? row.title_en : null) || row.title || "") as string,
    city: row.city,
    photo: firstPhotoUrl(row.photos) ?? null,
    // Un brouillon n'a pas de page publique (404) : pas d'adresse, la page cache alors « Voir l'annonce »
    path: row.is_published ? buildListingPath(row, locale) : null,
    maskedEmail: row.claim_email ? maskEmail(row.claim_email) : null,
  };
}

// Villes : au plus ce nombre de fiches (une même ville peut en compter des centaines) ; le propriétaire peut préciser par le nom.
const MAX_CITY_RESULTS = 100;

type Light = { id: string; title: string | null; title_en: string | null; city: string | null };

// Toutes les fiches réclamables, en colonnes légères (sans photos) : la comparaison des noms se fait en code (accents, « st » = « saint »).
// Une requête Supabase ne renvoie jamais plus de 1000 lignes : lecture par pages. Mise en cache 5 minutes ; les détails des fiches
// trouvées sont relus à chaque recherche (hydrate), une fiche réclamée entre-temps disparaît donc tout de suite.
const loadClaimableLight = unstable_cache(
  async (): Promise<Light[]> => {
    const admin = adminSupabase();
    const rows: Light[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await admin
        .from("listings")
        .select("id, title, title_en, city")
        .eq("claim_status", "unclaimed")
        .eq("is_test", false)
        .or(CLAIMABLE)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + 999);
      if (error) throw new Error(error.message);
      rows.push(...((data ?? []) as Light[]));
      if (!data || data.length < 1000) return rows;
    }
  },
  ["claims-claimable-light-v1"],
  { revalidate: 300 }
);

async function claimableLight(): Promise<Light[]> {
  try {
    return await loadClaimableLight();
  } catch (err) {
    console.error("claims/lookup: lecture des fiches réclamables échouée", err instanceof Error ? err.message : err);
    return [];
  }
}

// Détails (photo, adresse masquée…) des fiches trouvées, dans l'ordre donné. Une fiche déjà réclamée est écartée.
async function hydrate(ids: string[], locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  if (ids.length === 0) return [];
  const { data } = await adminSupabase().from("listings").select(COLUMNS).in("id", ids).eq("claim_status", "unclaimed");
  const byId = new Map(((data ?? []) as Row[]).map((r) => [r.id, r]));
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [toMatch(row, locale)] : [];
  });
}

export async function findUnclaimedByCitq(citq: string, locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  if (!/^\d{6}$/.test(citq)) return [];
  const { data } = await adminSupabase()
    .from("listings")
    .select(COLUMNS)
    .eq("citq_number", citq)
    .eq("claim_status", "unclaimed")
    .or(CLAIMABLE)
    .eq("is_test", false)
    .order("created_at", { ascending: true })
    .limit(10);
  return ((data ?? []) as Row[]).map((r) => toMatch(r, locale));
}

// Fiches non revendiquées d'une ville, pour la page publique « Trouver mon chalet » (sans compte). La base écrit
// les villes de façons variables (« Ste-Agathe-des-Monts », « St-Zénon ») : la comparaison se fait sur les noms
// normalisés (accents, tirets, « st » = « saint »), comme la barre de recherche.
export async function findUnclaimedByCity(city: string, locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  const wanted = normalizeDest(city);
  if (!wanted) return [];
  const rows = (await claimableLight()).filter((r) => r.city && normalizeDest(r.city) === wanted);
  return hydrate(rows.slice(0, MAX_CITY_RESULTS).map((r) => r.id), locale);
}

// Fiches non revendiquées dont le titre contient tous les mots saisis (bannière « Pour les proprios » de l'accueil :
// « Nom de votre chalet ou ville »). Comparaison sur les noms normalisés (accents, tirets, majuscules) ; 12 résultats au plus.
export async function findUnclaimedByName(query: string, locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  // Requête assez précise : des mots d'au moins 3 lettres (un texte comme « le » ne renvoie jamais une liste de fiches au hasard).
  const tokens = normalizeDest(query).split(" ").filter((w) => w.length >= 3);
  if (tokens.length === 0) return [];
  const rows = (await claimableLight()).filter((r) => {
    const hay = normalizeDest(`${r.title ?? ""} ${r.title_en ?? ""}`);
    return tokens.every((w) => hay.includes(w));
  });
  return hydrate(rows.slice(0, 12).map((r) => r.id), locale);
}

// Fiches non activées (brouillons compris) dont l'adresse au dossier est exactement celle du compte. Jamais par
// domaine : une liste de messageries à exclure serait toujours incomplète, et quelqu'un pourrait prendre les fiches d'un autre.
export async function selectUnclaimedForEmail<T extends { id: string }>(columns: string, email: string, limit = 100): Promise<T[]> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  const { data } = await adminSupabase()
    .from("listings")
    .select(columns)
    .ilike("claim_email", normalized.replace(/[\\%_]/g, "\\$&"))
    .eq("claim_status", "unclaimed")
    .eq("is_test", false)
    .order("created_at", { ascending: true })
    .limit(limit);
  return (data ?? []) as unknown as T[];
}

export async function findUnclaimedByEmail(email: string, locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  const rows = await selectUnclaimedForEmail<Row>(COLUMNS, email, 10);
  return rows.map((r) => toMatch(r, locale));
}

// ── Page « Trouver mon chalet » : recherche élargie (2026-11-29). La logique de réclamation n'a pas changé. ──

// Recherche partielle sur le titre ou la ville : tous les mots saisis (3 lettres ou plus) doivent s'y trouver, sans tenir
// compte des accents, des tirets ni des majuscules (« tremblant » trouve Mont-Tremblant, « bois rond » trouve « Chalets Bois Rond »).
export async function findUnclaimedByText(query: string, locale: "fr" | "en"): Promise<UnclaimedMatch[]> {
  const tokens = normalizeDest(query).split(" ").filter((w) => w.length >= 3);
  if (tokens.length === 0) return [];
  const rows = (await claimableLight()).filter((r) => {
    const hay = normalizeDest(`${r.title ?? ""} ${r.title_en ?? ""} ${r.city ?? ""}`);
    return tokens.every((w) => hay.includes(w));
  });
  return hydrate(rows.slice(0, 24).map((r) => r.id), locale);
}

// Lien Airbnb : fiches non réclamées dont l'adresse d'origine contient le même numéro d'annonce (rooms/{id}), quel que soit
// le domaine (.ca, .fr, .com) ou les paramètres. Null = le lien n'est pas celui d'une annonce (pas de numéro).
export async function findUnclaimedByAirbnb(link: string, locale: "fr" | "en"): Promise<UnclaimedMatch[] | null> {
  const id = airbnbRoomId(link);
  if (!id) return null;
  const { data } = await adminSupabase()
    .from("listings")
    .select(COLUMNS)
    .eq("claim_status", "unclaimed")
    .or(CLAIMABLE)
    .eq("is_test", false)
    .ilike("import_source_url", `%/rooms/%${id}%`)
    .limit(10);
  return ((data ?? []) as Row[]).map((r) => toMatch(r, locale));
}

// Nombre de voyageurs qui ont déjà écrit à chaque fiche (messages reçus par le compte système, qui détient la fiche en attendant
// son propriétaire). Les fiches sans demande gardent 0 : la page n'affiche rien dans ce cas.
export async function attachPendingRequests(matches: UnclaimedMatch[]): Promise<UnclaimedMatch[]> {
  if (matches.length === 0) return matches;
  const admin = adminSupabase();
  const { data: sys } = await admin.from("users").select("id").eq("is_system", true).limit(1);
  const sysId = sys?.[0]?.id as string | undefined;
  if (!sysId) return matches;
  const { data } = await admin
    .from("messages")
    .select("listing_id, sender_id")
    .eq("receiver_id", sysId)
    .in("listing_id", matches.map((m) => m.id))
    .limit(5000);
  const senders = new Map<string, Set<string>>();
  for (const m of (data ?? []) as { listing_id: string; sender_id: string }[]) {
    if (!senders.has(m.listing_id)) senders.set(m.listing_id, new Set());
    senders.get(m.listing_id)!.add(m.sender_id);
  }
  return matches.map((m) => ({ ...m, pendingRequests: senders.get(m.id)?.size ?? 0 }));
}
