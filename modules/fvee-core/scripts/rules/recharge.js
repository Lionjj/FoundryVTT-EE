/**
 * Ricarica dei mostri (Il Mind Flayer, Il Modron) — «Ricarica 5–6».
 * A inizio turno di un mostro, il Master attivo tira la ricarica di ogni capacità già usata, in segreto (solo ai Master),
 * con il tiro di dnd5e. L'esito resta visibile nella colonna «Cosa posso fare»: si può anche tirare a mano
 * o segnare «ricaricata» quando il Master usa i dadi veri.
 * API verificate (dnd5e 5.3.3): item.system.uses.rollRecharge / activity.uses.rollRecharge (UsesField.rollRecharge:
 * tira 1d6 contro recovery.formula, aggiorna uses.spent=0 se riesce), hook dnd5e.postRollRecharge(rolls, {subject}),
 * impostazione di mondo dnd5e.autoRecharge ("no" di serie: se è attiva tira già dnd5e e noi non tiriamo due volte).
 */
import { MODULE_ID } from "../constants.js";
import { withHiddenRolls } from "./monster-kit.js";

/** Ultimi esiti per attore: actorId → Map(uuid → {name, total, ok, manual, round, turn}). Solo in memoria. */
const results = new Map();
let onChange = () => {};

/** Le fonti di uso con ricarica di un attore (oggetto o singola attività). */
export function rechargeSources(actor) {
  const out = [];
  for (const item of actor?.items ?? []) {
    const own = item.system?.uses;
    const rec = own?.recovery?.find?.(r => r.period === "recharge");
    if (rec && Number(own.max) > 0) out.push({ doc: item, isItem: true, uses: own, target: parseInt(rec.formula) || 6, name: item.name, uuid: item.uuid });
    const acts = item.system?.activities;
    for (const act of (acts?.contents ?? acts ?? [])) {
      const r = act.uses?.recovery?.find?.(x => x.period === "recharge");
      if (r && Number(act.uses.max) > 0) out.push({ doc: act, isItem: false, uses: act.uses, target: parseInt(r.formula) || 6, name: `${item.name}: ${act.name}`, uuid: act.uuid });
    }
  }
  return out;
}

const spentOf = u => Number(u?.spent) || 0;

/** Stato da mostrare per una riga del kit. */
export function rechargeState(actor, item, act) {
  const src = rechargeSources(actor).find(s => s.doc === act || s.doc === item);
  if (!src) return null;
  const last = results.get(actor.id)?.get(src.uuid) ?? null;
  const combat = game.combats?.active;
  const fresh = !!last && !!combat && last.round === combat.round && last.turn === combat.turn;
  return { uuid: src.uuid, label: `${src.target}–6`, target: src.target, ready: spentOf(src.uses) === 0, last: fresh ? last : null };
}

/** Esiti di questo turno per il riquadro in cima al kit. */
export function rechargeNews(actor) {
  const combat = game.combats?.active;
  if (!combat) return [];
  return [...(results.get(actor?.id)?.values() ?? [])].filter(r => r.round === combat.round && r.turn === combat.turn);
}

function remember(actor, uuid, data) {
  const combat = game.combats?.active;
  if (!results.has(actor.id)) results.set(actor.id, new Map());
  results.get(actor.id).set(uuid, { ...data, round: combat?.round ?? 0, turn: combat?.turn ?? 0 });
  onChange();
}

/** Tira la ricarica (in segreto, solo ai Master) per le capacità usate. only = uuid per tirarne una sola. */
export async function rollRecharges(actor, { only = null } = {}) {
  if (!game.user.isGM || !actor) return [];
  const todo = rechargeSources(actor).filter(s => spentOf(s.uses) > 0 && (!only || s.uuid === only));
  const done = [];
  for (const s of todo) {
    const { value } = await withHiddenRolls(actor, () => s.uses.rollRecharge?.({}, {}, {}));
    const roll = value?.rolls?.[0];
    if (!roll) continue;
    const r = { name: s.name, total: roll.total, ok: !!roll.isSuccess, manual: false };
    remember(actor, s.uuid, r);
    done.push(r);
  }
  return done;
}

/** «Ricaricata» col dado vero: rimette gli usi senza tirare. */
export async function markRecharged(actor, uuid) {
  if (!game.user.isGM) return;
  const s = rechargeSources(actor).find(x => x.uuid === uuid);
  if (!s || !spentOf(s.uses)) return;
  if (s.isItem) await s.doc.update({ "system.uses.spent": 0 });
  else await s.doc.update({ "uses.spent": 0 });
  remember(actor, uuid, { name: s.name, total: null, ok: true, manual: true });
}

export const Recharge = {
  /** @param {Function} refresh  ridisegna lo schermo del Master */
  register(refresh) {
    onChange = refresh ?? (() => {});
    // Esiti anche dai tiri fatti da dnd5e (ricarica automatica del sistema o pulsante sulla scheda)
    Hooks.on("dnd5e.postRollRecharge", (rolls, { subject } = {}) => {
      const actor = subject?.actor;
      const roll = rolls?.[0];
      if (!actor || !roll || !game.user.isGM) return;
      const name = subject.item ? `${subject.item.name}: ${subject.name}` : subject.name;
      remember(actor, subject.uuid, { name, total: roll.total, ok: !!roll.isSuccess, manual: false });
    });
    // Inizio del turno di un mostro: tira il Master attivo (uno solo), se dnd5e non lo fa già
    Hooks.on("updateCombat", (combat, changes) => {
      if (!("turn" in changes || "round" in changes) || !combat.started) return;
      if (!game.users.activeGM?.isSelf) return;
      if (game.settings.get(MODULE_ID, "monsterRecharge") !== "auto") return;
      if (game.settings.get("dnd5e", "autoRecharge") !== "no") return;
      const actor = combat.combatant?.actor;
      if (!actor || actor.type !== "npc") return;
      rollRecharges(actor).catch(e => console.warn("FVEE | ricarica", e));
    });
  }
};
