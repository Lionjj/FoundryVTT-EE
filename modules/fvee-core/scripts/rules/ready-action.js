/**
 * Azioni preparate (Il Mind Flayer, Il Modron) — regola «Preparare».
 * Con la propria Azione un combattente prepara un'azione; finché non arriva il suo turno successivo può farla scattare
 * («Scatena») usando la Reazione. Nessun innesco scritto: si segna solo quale azione è pronta.
 * Stato: flag del combattente `flags.<modulo>.ready` = {itemId, activityId, name, img, round, turn}. Scrive solo il Master
 * (come l'economia del turno). Scade all'inizio del turno di chi l'ha preparata.
 * Incantesimi (regola completa): si lancia subito «trattenuto» (slot e risorse spesi, concentrazione iniziata, nessun tiro):
 * `spell` = {effectId, scaling, level}. Allo scatto lo slot non si spende di nuovo; se la concentrazione si rompe
 * o arriva il turno di chi l'ha preparato, l'incantesimo si perde.
 */
import { MODULE_ID } from "../constants.js";
import { Economy, getEconomy, blockReason, combatantOf } from "./economy.js";

const FLAG = "ready";
const CHANNEL = `module.${MODULE_ID}`;
const REQ = "fvee.ready";
const RES = "fvee.readyDone";
const WAIT_MS = 5000;
const pending = new Map();
const L = k => game.i18n.localize(k);

/** L'azione preparata di un combattente, o null. */
export function getReady(combatant) {
  const r = combatant?.getFlag?.(MODULE_ID, FLAG);
  return r?.itemId ? r : null;
}

/** Ha ancora la Reazione per farla scattare? */
export function canRelease(combatant) {
  const eco = getEconomy(combatant);
  return !eco || !eco.reaction?.used;
}

/** Si può preparare: incantesimi solo con tempo di lancio 1 Azione. */
export function isSpell(item) { return item?.type === "spell"; }

/**
 * Incantesimo trattenuto: dnd5e lo lancia senza tiri né messaggio (sceglie lo slot nella sua finestra) e spende
 * slot e risorse; poi si inizia la concentrazione «trattenuta» — anche per incantesimi che non la richiedono
 * (dnd5e rifiuta beginConcentrating su quelli: l'effetto lo crea il modulo, come lo stato «Concentrazione»).
 * Va chiamato sul client di chi lo lancia (giocatore o Master). Restituisce {effectId, scaling, level} o null.
 */
export async function holdSpell(actor, item, activity) {
  if (!isSpell(item) || !activity) return null;
  let scaling = 0, used = false;
  const hid = Hooks.on("dnd5e.postUseActivity", (a, cfg) => { if (cfg?.fveeReadyHold) { used = true; scaling = Number(cfg.scaling) || 0; } });
  let res;
  try {
    res = await activity.use({ fveeReadyHold: true, subsequentActions: false, create: { measuredTemplate: false },
      concentration: { begin: false, end: null } }, { configure: true }, { create: false });
  } finally { Hooks.off("dnd5e.postUseActivity", hid); }
  if (!res || !used) return null;
  // Regola: chi si concentra già su qualcos'altro lo perde
  const limit = Number(actor.system?.attributes?.concentration?.limit ?? 1) || 1;
  const others = [...(actor.concentration?.effects ?? [])];
  if (others.length >= limit) await actor.endConcentration?.(others[0]);
  const base = Number(item.system?.level) || 0;
  const extra = { "flags.dnd5e.scaling": scaling, [`flags.${MODULE_ID}.readyHold`]: true };
  let eff = null;
  if (activity.duration?.concentration && actor.beginConcentrating) eff = await actor.beginConcentrating(activity, extra);
  else {
    const conc = CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating";
    const status = CONFIG.statusEffects?.find?.(e => e.id === conc) ?? { id: conc, img: "icons/svg/padlock.svg" };
    const data = { ...status, name: `${game.i18n.localize("EFFECT.DND5E.StatusConcentrating")}: ${item.name}`,
      origin: item.uuid, statuses: [status.id, ...(status.statuses ?? [])],
      flags: { dnd5e: { item: { type: item.type, id: item.id, uuid: item.uuid }, activity: { type: activity.type, id: activity.id, uuid: activity.uuid },
        spellLevel: base, scaling }, [MODULE_ID]: { readyHold: true } } };
    delete data.id;
    [eff] = await actor.createEmbeddedDocuments("ActiveEffect", [data]);
  }
  return { effectId: eff?.id ?? null, scaling, level: base ? base + scaling : 0 };
}

/** Pulizia dei dati dell'incantesimo trattenuto (arrivano dal giocatore). */
function cleanSpell(actor, spell) {
  if (!spell?.effectId || !actor?.effects?.get?.(String(spell.effectId))) return null;
  return { effectId: String(spell.effectId), scaling: Math.max(0, Math.min(9, Number(spell.scaling) || 0)), level: Math.max(0, Math.min(9, Number(spell.level) || 0)) };
}

/** Prepara: spende l'Azione e ricorda quale azione è pronta (con l'incantesimo trattenuto, se c'è). */
export async function prepare(combatant, item, activity, spell = null) {
  if (!game.user.isGM || !combatant || !item) return false;
  const name = activity && (item.system?.activities?.size ?? item.system?.activities?.contents?.length ?? 0) > 1 ? `${item.name}: ${activity.name}` : item.name;
  await Economy.useAndRecord(combatant, { name: game.i18n.format("FVEE.Ready.LogPrepare", { name }), key: "action" });
  const combat = combatant.combat ?? game.combats?.active;
  await combatant.setFlag(MODULE_ID, FLAG, { itemId: item.id, activityId: activity?.id ?? null, name, img: item.img,
    round: combat?.round ?? 0, turn: combat?.turn ?? 0, spell: isSpell(item) ? cleanSpell(combatant.actor, spell) : null });
  return true;
}

/** Scatenata (giocatore o Master per un PG): il prossimo uso di QUELL'azione conta come Reazione. */
export async function markReleasing(combatant, on = true) {
  const r = getReady(combatant);
  if (!game.user.isGM || !r) return false;
  if (on && !canRelease(combatant)) return false;
  await combatant.setFlag(MODULE_ID, FLAG, { ...r, releasing: !!on });
  return true;
}

/** L'uso di questa attività è lo scatto dell'azione preparata? */
export function isReleaseUse(combatant, item, activity) {
  const r = getReady(combatant);
  return !!r?.releasing && r.itemId === item?.id && (!r.activityId || !activity || r.activityId === activity.id);
}

/* ---------------- Richieste dei giocatori al Master ---------------- */

/** Il Master esegue la richiesta di chi possiede il personaggio. */
async function handleAsGM({ op, combatantId, itemId, activityId, spell, from }) {
  const combat = game.combats?.active;
  const c = combat?.combatants?.get(combatantId);
  const sender = game.users.get(from);
  if (!c?.actor || !sender || !c.actor.testUserPermission?.(sender, "OWNER")) return { ok: false, reason: "owner" };
  if (op === "prepare") {
    if (getReady(c)) return { ok: false, reason: "already" };
    const why = blockReason(c.actor, "action", combat);
    if (why) return { ok: false, reason: "action" };
    const item = c.actor.items.get(itemId);
    if (!item) return { ok: false, reason: "item" };
    if (isSpell(item) && !cleanSpell(c.actor, spell)) return { ok: false, reason: "spell" };
    return { ok: await prepare(c, item, item.system.activities?.get(activityId) ?? null, spell) };
  }
  if (op === "release") return canRelease(c) ? { ok: await markReleasing(c, true) } : { ok: false, reason: "reaction" };
  if (op === "notNow") return { ok: await markReleasing(c, false) };
  if (op === "drop") { await clearReady(c); return { ok: true }; }
  return { ok: false, reason: "op" };
}

/** Dal giocatore (o dal Master direttamente). op: prepare | release | notNow | drop. */
export function requestReady(op, data) {
  if (game.user.isGM) return handleAsGM({ op, ...data, from: game.user.id }).catch(() => ({ ok: false, reason: "error" }));
  if (!game.users.activeGM) return Promise.resolve({ ok: false, reason: "nogm" });
  const reqId = foundry.utils.randomID();
  return new Promise(resolve => {
    const timer = setTimeout(() => { pending.delete(reqId); resolve({ ok: false, reason: "noReply" }); }, WAIT_MS);
    pending.set(reqId, res => { clearTimeout(timer); pending.delete(reqId); resolve(res); });
    game.socket.emit(CHANNEL, { type: REQ, data: { op, ...data }, from: game.user.id, reqId });
  });
}

/** «Lascia» o scatenata: l'azione preparata non c'è più. */
export async function clearReady(combatant) {
  const r = getReady(combatant);
  if (!game.user.isGM || !r) return;
  await combatant.unsetFlag(MODULE_ID, FLAG);
  // Incantesimo: finisce la concentrazione «trattenuta» (scatenato, annullato o scaduto)
  const eff = r.spell?.effectId ? combatant.actor?.effects?.get?.(r.spell.effectId) : null;
  if (eff) await (combatant.actor.endConcentration ? combatant.actor.endConcentration(eff) : eff.delete());
}

/** Azioni preparate di tutto il combattimento, per gli Avvisi del Master. */
export function readyList(combat = game.combats?.active, releasingId = null) {
  if (!combat || !game.user.isGM) return [];
  return (combat.turns ?? []).map(c => {
    const r = getReady(c);
    const isPC = c.actor?.type === "character";
    return r ? { combatantId: c.id, who: c.token?.name ?? c.name, name: r.name, img: r.img, canRelease: canRelease(c),
      itemId: r.itemId, activityId: r.activityId, isPC, releasing: c.id === releasingId || !!r.releasing,
      spell: r.spell ? { level: r.spell.level } : null } : null;
  }).filter(Boolean);
}

/** Concentrazione persa mentre l'incantesimo era trattenuto. */
function spellLost(c, r) {
  clearReady(c).then(() => ui.notifications.warn(game.i18n.format("FVEE.Ready.SpellLost", { who: c.token?.name ?? c.name, name: r.name })))
    .catch(e => console.warn("FVEE | incantesimo trattenuto", e));
}

export const ReadyAction = {
  register() {
    game.socket?.on(CHANNEL, async msg => {
      if (msg?.type === RES) { if (msg.to === game.user.id) pending.get(msg.reqId)?.(msg.result); return; }
      if (msg?.type !== REQ || !msg.data || !game.users.activeGM?.isSelf) return;
      let result;
      try { result = await handleAsGM({ ...msg.data, from: msg.from }); }
      catch (e) { console.warn("FVEE | azione preparata (richiesta)", e); result = { ok: false, reason: "error" }; }
      if (msg.reqId) game.socket.emit(CHANNEL, { type: RES, to: msg.from, reqId: msg.reqId, result });
    });
    // L'uso di dnd5e dell'azione scatenata conta come Reazione (lo registra il Master attivo) e la toglie
    Economy.usageOverride = (c, item, act) => isReleaseUse(c, item, act)
      ? { key: "reaction", done: () => clearReady(c) } : null;
    // Il giocatore può usare l'azione scatenata fuori turno (ha ancora la Reazione)
    Economy.releaseAllowed = activity => {
      const actor = activity?.actor ?? activity?.item?.actor;
      const c = combatantOf(actor);
      return !!c && isReleaseUse(c, activity?.item, activity) && canRelease(c);
    };
    // Scatto di un incantesimo trattenuto: nessuno slot in più, stesso livello, niente finestra; la concentrazione
    // trattenuta la toglie clearReady (quella dell'incantesimo stesso, se la richiede, comincia ora)
    Hooks.on("dnd5e.preUseActivity", (activity, usage, dialog) => {
      if (!usage || usage.fveeReadyHold) return;
      const item = activity?.item;
      if (!isSpell(item)) return;
      const r = getReady(combatantOf(item.actor));
      if (!r?.spell || r.itemId !== item.id) return;
      if (usage.consume !== false) { usage.consume ??= {}; usage.consume.spellSlot = false; usage.consume.resources = []; }
      usage.scaling = r.spell.scaling ?? 0;
      if (usage.concentration) usage.concentration.end = null;
      if (dialog) dialog.configure = false;
    });
    // Concentrazione rotta (danni, incapacitato, tolta a mano): l'incantesimo trattenuto si perde
    Hooks.on("deleteActiveEffect", effect => {
      if (!game.users.activeGM?.isSelf) return;
      const c = combatantOf(effect?.parent);
      const r = getReady(c);
      if (!r?.spell || r.spell.effectId !== effect.id) return;
      spellLost(c, r);
    });
    // Inizio del turno di chi aveva preparato: l'azione non usata scade (Master attivo, uno solo)
    Hooks.on("updateCombat", (combat, changes) => {
      if (!("turn" in changes || "round" in changes) || !combat.started) return;
      if (!game.users.activeGM?.isSelf) return;
      const c = combat.combatant;
      const r = getReady(c);
      if (!r) return;
      clearReady(c).then(() => ui.notifications.info(game.i18n.format(r.spell ? "FVEE.Ready.ExpiredSpell" : "FVEE.Ready.Expired", { who: c.token?.name ?? c.name, name: r.name })))
        .catch(e => console.warn("FVEE | azione preparata", e));
    });
  },
  L
};
