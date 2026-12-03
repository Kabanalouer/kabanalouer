// Calculs du tableau de bord du proprio (pur, testé par tests/unit/dashboard-stats.test.ts). Définitions uniques, partagées par
// tous les écrans : un « contact » = un voyageur distinct, compté sur la période où il a écrit pour la première fois ; le taux
// et le délai de réponse portent sur ces mêmes conversations. Ainsi 7 jours ≤ 30 jours ≤ année ≤ depuis le début, toujours.

export type DashboardMessage = { sender_id: string; receiver_id: string; created_at: string };
export type Conversation = { partner: string; firstIncoming: Date; firstReply: Date | null };

// Messages classés du plus ancien au plus récent (tous les messages du proprio dans la portée voulue, jamais filtrés par période :
// une demande d'il y a 10 jours qui reçoit une réponse hier doit rester une conversation avec réponse).
export function buildConversations(messages: DashboardMessage[], hostId: string): Conversation[] {
  const byPartner = new Map<string, Conversation>();
  for (const m of messages) {
    const incoming = m.receiver_id === hostId;
    const partner = incoming ? m.sender_id : m.receiver_id;
    const at = new Date(m.created_at);
    const conv = byPartner.get(partner);
    if (incoming) {
      if (!conv) byPartner.set(partner, { partner, firstIncoming: at, firstReply: null });
    } else if (conv && conv.firstReply === null) {
      conv.firstReply = at;
    }
  }
  return [...byPartner.values()];
}

export type ConversationStats = { contacts: number; responseRate: number | null; avgResponseMs: number | null };

// Conversations dont la première demande tombe dans [from, to[ (from absent = depuis toujours).
export function conversationStats(convs: Conversation[], from: Date | null, to: Date | null = null): ConversationStats {
  const inWindow = convs.filter((c) => (!from || c.firstIncoming >= from) && (!to || c.firstIncoming < to));
  let replied = 0;
  let totalMs = 0;
  let timed = 0;
  for (const c of inWindow) {
    if (!c.firstReply) continue;
    replied += 1;
    const ms = c.firstReply.getTime() - c.firstIncoming.getTime();
    if (ms > 0) {
      totalMs += ms;
      timed += 1;
    }
  }
  return {
    contacts: inWindow.length,
    responseRate: inWindow.length > 0 ? Math.round((replied / inWindow.length) * 100) : null,
    avgResponseMs: timed > 0 ? totalMs / timed : null,
  };
}

// ── Périodes, en jours civils à l'heure de Montréal ──
export type Period = "7d" | "30d" | "year" | "all";
const TZ = "America/Montreal";

function montrealDay(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(at);
}

function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

// Minuit de Montréal pour un jour donné, en instant UTC (heure d'hiver UTC-5 ou d'été UTC-4).
export function montrealMidnight(day: string): Date {
  for (const hour of ["04", "05"]) {
    const candidate = new Date(`${day}T${hour}:00:00Z`);
    const hourInMontreal = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, hour: "2-digit", hour12: false }).format(candidate);
    if (montrealDay(candidate) === day && (hourInMontreal === "24" || hourInMontreal === "00")) return candidate;
  }
  return new Date(`${day}T05:00:00Z`);
}

export type PeriodWindow = { sinceDay: string | null; since: Date | null; prevSinceDay: string | null; prevSince: Date | null; days: number | null };

// 7d = aujourd'hui et les 6 jours d'avant (7 jours civils). La période précédente est la fenêtre de même longueur juste avant.
export function periodWindow(period: Period, now: Date = new Date()): PeriodWindow {
  const today = montrealDay(now);
  if (period === "all") return { sinceDay: null, since: null, prevSinceDay: null, prevSince: null, days: null };
  if (period === "year") {
    const sinceDay = `${today.slice(0, 4)}-01-01`;
    return { sinceDay, since: montrealMidnight(sinceDay), prevSinceDay: null, prevSince: null, days: null };
  }
  const days = period === "7d" ? 7 : 30;
  const sinceDay = addDays(today, -(days - 1));
  const prevSinceDay = addDays(sinceDay, -days);
  return { sinceDay, since: montrealMidnight(sinceDay), prevSinceDay, prevSince: montrealMidnight(prevSinceDay), days };
}

// Nombre de jours depuis une date (arrondi vers le bas, au moins 0).
export function daysSince(iso: string | null | undefined, now: Date = new Date()): number | null {
  if (!iso) return null;
  const ms = now.getTime() - new Date(iso).getTime();
  return ms < 0 ? 0 : Math.floor(ms / 86_400_000);
}
