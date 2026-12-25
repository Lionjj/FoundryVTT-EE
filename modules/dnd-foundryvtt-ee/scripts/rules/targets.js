/**
 * Bersagli (Il Mind Flayer, Il Modron): regole comuni a schermo del Master e scheda del giocatore.
 * Schieramento dal token (disposition), vista con i muri (polygonBackends.sight.testCollision),
 * token nascosto o condizione «invisibile», distanza sulla griglia (canvas.grid.measurePath).
 * Il bersaglio scelto è quello di Foundry (TokenLayer#setTargets): lo usano anche i tiri di dnd5e.
 */

import { coverOf } from "./cover.js";

/** Schieramento: 1 amici, -1 ostili, 0 neutrali (TOKEN_DISPOSITIONS: SECRET -2 conta come ostile). */
export const sideOf = c => {
  const d = c.token?.disposition ?? 0;
  return d >= 1 ? 1 : d <= -1 ? -1 : 0;
};

/** Chi attacca vede il bersaglio? Muri che bloccano la vista, token nascosto o condizione «invisibile». */
export function canSee(from, to) {
  return seeReason(from, to) === null;
}

/** Perché non lo vede: "hidden" | "invisible" | "wall" | null (lo vede). */
export function seeReason(from, to) {
  if (to.hidden || to.token?.hidden) return "hidden";
  if (to.actor?.statuses?.has("invisible")) return "invisible";
  const a = from.token?.object?.center, b = to.token?.object?.center;
  if (!a || !b) return null;
  try {
    return CONFIG.Canvas.polygonBackends.sight.testCollision(a, b, { type: "sight", mode: "any" }) ? "wall" : null;
  } catch (err) { return null; }
}

export function distanceBetween(from, to) {
  const a = from.token?.object?.center, b = to.token?.object?.center;
  if (!a || !b || !canvas.grid?.measurePath) return null;
  try { return Math.round(canvas.grid.measurePath([a, b]).distance * 10) / 10; } catch (err) { return null; }
}

/**
 * Bersagli per un giocatore: niente token nascosti dal Master, niente CA dei nemici (non la conosce).
 * Gruppi: nemici che vedi, nemici che non vedi (invisibili o dietro un muro), alleati e altri.
 */
export function playerTargets(self, combat = game.combats?.active) {
  if (!self || !combat?.started) return [];
  const me = sideOf(self) || 1;
  const unit = canvas.scene?.grid?.units || "ft";
  const mine = new Set([...(game.user.targets ?? [])].map(t => t.document?.id ?? t.id));
  const rows = (combat.turns ?? []).filter(c => c.id !== self.id && c.actor && !c.isDefeated && !c.hidden && !c.token?.hidden)
    .map(c => {
      const why = seeReason(self, c);
      const dist = distanceBetween(self, c);
      const side = sideOf(c);
      return { id: c.id, tokenId: c.tokenId, name: c.token?.name ?? c.name, img: c.img || c.actor.img,
        enemy: side !== 0 && side !== me,   // neutrali tra «altri»
        seen: !why, why: why ? `FVEE.Target.Why.${why}` : null,
        dist, distText: dist != null ? `${dist} ${unit}` : "",
        on: mine.has(c.tokenId), canTarget: !!c.token?.object, cover: coverOf(c.actor)?.text ?? "" };
    });
  const near = (a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9);
  return [
    { key: "seen", label: "FVEE.Target.Seen", rows: rows.filter(r => r.enemy && r.seen).sort(near) },
    { key: "unseen", label: "FVEE.Target.Unseen", rows: rows.filter(r => r.enemy && !r.seen).sort(near) },
    { key: "others", label: "FVEE.Target.Others", rows: rows.filter(r => !r.enemy).sort(near) }
  ].filter(g => g.rows.length);
}

/** Scegli (o togli) il bersaglio: uno alla volta, come il clic con T su Foundry. */
export function toggleTarget(tokenId) {
  const t = canvas.tokens?.get(tokenId);
  if (!t) return false;
  const on = game.user.targets.has(t);
  canvas.tokens.setTargets(on ? [] : [t.id], { mode: "replace" });
  return true;
}
