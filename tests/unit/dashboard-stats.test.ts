// Essais : chiffres du tableau de bord du proprio. Valeurs inventées, aucune base. Lancer : npm run test:unit
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildConversations, conversationStats, daysSince, montrealMidnight, periodWindow } from "@/lib/dashboardStats";

const HOST = "host";
const msg = (from: string, to: string, at: string) => ({ sender_id: from, receiver_id: to, created_at: at });

test("tableau de bord : une demande ancienne répondue récemment ne fait plus baisser le taux sur 7 jours", () => {
  // Demande il y a 10 jours, réponse hier : avant, 7 jours montrait un taux de réponse de 0 % alors que 30 jours disait 100 %.
  const convs = buildConversations([msg("t1", HOST, "2026-11-23T15:00:00Z"), msg(HOST, "t1", "2026-12-02T15:00:00Z")], HOST);
  const now = new Date("2026-12-03T15:00:00Z");
  const sept = conversationStats(convs, periodWindow("7d", now).since);
  const trente = conversationStats(convs, periodWindow("30d", now).since);
  assert.equal(sept.contacts, 0);
  assert.equal(sept.responseRate, null);
  assert.equal(trente.contacts, 1);
  assert.equal(trente.responseRate, 100);
});

test("tableau de bord : les contacts sont des voyageurs distincts et ne diminuent jamais avec la période", () => {
  const convs = buildConversations(
    [
      msg("t1", HOST, "2026-12-01T10:00:00Z"),
      msg("t1", HOST, "2026-12-01T11:00:00Z"),
      msg("t1", HOST, "2026-12-02T11:00:00Z"),
      msg("t2", HOST, "2026-11-10T10:00:00Z"),
    ],
    HOST
  );
  const now = new Date("2026-12-03T15:00:00Z");
  const w7 = conversationStats(convs, periodWindow("7d", now).since).contacts;
  const w30 = conversationStats(convs, periodWindow("30d", now).since).contacts;
  const wAll = conversationStats(convs, null).contacts;
  assert.equal(w7, 1);
  assert.equal(w30, 2);
  assert.equal(wAll, 2);
  assert.ok(w7 <= w30 && w30 <= wAll);
});

test("tableau de bord : taux et délai de réponse sur les conversations de la période", () => {
  const convs = buildConversations(
    [
      msg("t1", HOST, "2026-12-01T10:00:00Z"),
      msg(HOST, "t1", "2026-12-01T12:00:00Z"),
      msg("t2", HOST, "2026-12-02T10:00:00Z"),
    ],
    HOST
  );
  const s = conversationStats(convs, null);
  assert.equal(s.contacts, 2);
  assert.equal(s.responseRate, 50);
  assert.equal(s.avgResponseMs, 2 * 3_600_000);
});

test("tableau de bord : une conversation lancée par le proprio n'est pas une demande reçue", () => {
  const convs = buildConversations([msg(HOST, "t9", "2026-12-01T10:00:00Z")], HOST);
  assert.equal(conversationStats(convs, null).contacts, 0);
});

test("périodes : 7 jours = 7 jours civils à Montréal, période précédente de même longueur", () => {
  const w = periodWindow("7d", new Date("2026-12-03T15:00:00Z"));
  assert.equal(w.sinceDay, "2026-11-27");
  assert.equal(w.prevSinceDay, "2026-11-20");
  assert.equal(w.since?.toISOString(), "2026-11-27T05:00:00.000Z");
  assert.equal(periodWindow("all").since, null);
  assert.equal(periodWindow("year", new Date("2026-12-03T15:00:00Z")).sinceDay, "2026-01-01");
});

test("périodes : minuit de Montréal en heure d'été", () => {
  assert.equal(montrealMidnight("2026-07-10").toISOString(), "2026-07-10T04:00:00.000Z");
  assert.equal(daysSince("2026-11-23T23:09:38Z", new Date("2026-12-03T12:00:00Z")), 9);
});
