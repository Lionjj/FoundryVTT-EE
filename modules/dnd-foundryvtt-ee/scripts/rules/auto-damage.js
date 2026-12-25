/**
 * Attacco e danni insieme (Il Mind Flayer, Il Modron): sul telefono la chat non si vede, quindi il pulsante «Danni»
 * della carta di dnd5e non è comodo. Dopo il tiro per colpire fatto da QUESTO client:
 *  - se colpisce (o non c'è un bersaglio con CA nota) tira subito i danni, raddoppiati se critico;
 *  - se manca, niente danni.
 * API verificate (dnd5e 5.3.3): hook dnd5e.postUseActivity(activity, usageConfig, results{message}),
 * dnd5e.rollAttackV2(rolls, {subject}), D20Roll#isCritical/isFumble, AttackActivity#rollDamage(config, dialog, message)
 * con data["flags.dnd5e.originatingMessage"] (così «Annulla» trova anche il danno).
 * Il kit del mostro nello schermo del Master tira i danni da sé: lì non si interviene.
 * Preferenza per giocatore: autoDamage (scope client).
 */
import { MODULE_ID } from "../constants.js";
import { isKitRolling } from "./monster-kit.js";

const usageOf = new Map();   // activity.uuid → id del messaggio d'uso (ultimo)
const CHANNEL = `module.${MODULE_ID}`;
const REQ = "fvee.applyDamage";
const RES = "fvee.applyDamageDone";
const pending = new Map();   // reqId → resolve (risposta del Master)
const WAIT_MS = 5000;

/** Tiri di danno → descrizioni per Actor5e#applyDamage (come la carta in chat di dnd5e: tipi e proprietà). */
export function damagesOf(rolls) {
  const agg = globalThis.dnd5e?.dice?.aggregateDamageRolls;
  const list = agg ? agg(rolls, { respectProperties: true }) : rolls;
  const healing = CONFIG.DND5E?.healingTypes ?? {};
  return list.map(r => ({ value: Math.max(0, Number(r.total) || 0) * (r.options?.type in healing ? -1 : 1),
    type: r.options?.type ?? "", properties: [...(r.options?.properties ?? [])] }))
    .filter(d => Number.isFinite(d.value) && Math.abs(d.value) <= 9999);
}

/** Il Master attivo applica il danno (i giocatori non possono cambiare i PF dei mostri).
 *  Risponde sempre con un esito: {ok:true} oppure {ok:false, reason}. */
export async function applyAsGM({ attackerUuid, targetUuid, damages, usageId, from }) {
  if (!game.users.activeGM?.isSelf) return { ok: false, reason: "gm" };
  const sender = game.users.get(from);
  const attacker = fromUuidSync(attackerUuid, { strict: false });
  const targetDoc = fromUuidSync(targetUuid, { strict: false });
  const combat = game.combats?.active;
  // Controlli: chi chiede possiede l'attaccante, il bersaglio è in combattimento, i danni sono numeri sensati
  if (!sender || !attacker?.testUserPermission?.(sender, "OWNER")) return { ok: false, reason: "owner" };
  if (!targetDoc?.actor || !combat?.combatants?.some?.(c => c.tokenId === targetDoc.id)) return { ok: false, reason: "combat" };
  if (!Array.isArray(damages) || !damages.length || damages.length > 12) return { ok: false, reason: "damage" };
  const clean = damages.map(d => ({ value: Number(d.value) || 0, type: String(d.type ?? ""), properties: new Set(Array.isArray(d.properties) ? d.properties.map(String) : []) }))
    .filter(d => Math.abs(d.value) <= 9999);
  const originatingMessage = usageId ? game.messages.get(usageId) : undefined;
  await targetDoc.actor.applyDamage(clean, { isDelta: true, ...(originatingMessage ? { originatingMessage } : {}) });
  return { ok: true };
}

/** Il giocatore chiede al Master e aspetta la conferma (al massimo 5 s). */
export function requestFromGM(req) {
  if (!game.users.activeGM) return Promise.resolve({ ok: false, reason: "nogm" });
  const reqId = foundry.utils.randomID();
  return new Promise(resolve => {
    const timer = setTimeout(() => { pending.delete(reqId); resolve({ ok: false, reason: "noReply" }); }, WAIT_MS);
    pending.set(reqId, res => { clearTimeout(timer); pending.delete(reqId); resolve(res); });
    game.socket.emit(CHANNEL, { type: REQ, data: req, from: game.user.id, reqId });
  });
}

/** Avviso finale: «applicati» solo se il Master ha confermato. */
export function notifyResult(res, name) {
  if (res?.ok) return ui.notifications.info(game.i18n.format("FVEE.AutoDamage.Applied", { name }));
  const why = game.i18n.localize(`FVEE.AutoDamage.Why.${res?.reason ?? "noReply"}`);
  ui.notifications.warn(game.i18n.format("FVEE.AutoDamage.NotApplied", { name, why }));
}

function enabled() {
  try { return game.settings.get(MODULE_ID, "autoDamage") !== false; } catch { return true; }
}

/** CA del bersaglio scelto, se è uno solo. */
function targetAc() {
  const t = [...(game.user.targets ?? [])];
  if (t.length !== 1) return null;
  const ac = Number(t[0].actor?.system?.attributes?.ac?.value);
  return Number.isFinite(ac) ? ac : null;
}

/** Decide (puro, provabile): "damage" | "miss" | null. */
export function decide(roll, ac) {
  if (!roll) return null;
  if (roll.isFumble) return "miss";
  if (roll.isCritical) return "damage";
  if (ac == null) return "damage";
  return Number(roll.total) >= ac ? "damage" : "miss";
}

export const AutoDamage = {
  register() {
    game.socket?.on(CHANNEL, async msg => {
      if (msg?.type === RES) { if (msg.to === game.user.id) pending.get(msg.reqId)?.(msg.result); return; }
      if (msg?.type !== REQ || !msg.data || !game.users.activeGM?.isSelf) return;
      let result;
      try { result = await applyAsGM({ ...msg.data, from: msg.from }); }
      catch (e) { console.warn("FVEE | danni dal giocatore", e); result = { ok: false, reason: "error" }; }
      if (msg.reqId) game.socket.emit(CHANNEL, { type: RES, to: msg.from, reqId: msg.reqId, result });
    });
    // Un attacco colpisce un solo bersaglio: con più bersagli scelti lo dico PRIMA del tiro
    Hooks.on("dnd5e.preRollAttackV2", config => {
      if (!enabled() || isKitRolling(config?.subject?.actor)) return;
      if ((game.user.targets?.size ?? 0) > 1) ui.notifications.warn(game.i18n.localize("FVEE.AutoDamage.OneTarget"));
    });
    Hooks.on("dnd5e.postUseActivity", (activity, usageConfig, results) => {
      if (results?.message?.id && activity?.type === "attack") usageOf.set(activity.uuid, results.message.id);
    });
    Hooks.on("dnd5e.rollAttackV2", (rolls, { subject } = {}) => {
      if (!enabled() || !subject?.rollDamage || isKitRolling(subject.actor)) return;
      const roll = rolls?.[0];
      const what = decide(roll, targetAc());
      if (what === "miss") return ui.notifications.info(game.i18n.format("FVEE.AutoDamage.Miss", { name: subject.item?.name ?? "" }));
      if (what !== "damage") return;
      const origin = usageOf.get(subject.uuid);
      const targets = [...(game.user.targets ?? [])];
      const target = targets.length === 1 ? targets[0].document : null;
      // un attimo dopo: la carta dell'attacco è già in chat, i danni arrivano sotto; poi si applicano al bersaglio
      setTimeout(async () => {
        try {
          const dmg = await subject.rollDamage({ isCritical: !!roll.isCritical }, { configure: false },
            origin ? { data: { "flags.dnd5e.originatingMessage": origin } } : {});
          if (!dmg?.length) return;
          if (!target) return ui.notifications.info(game.i18n.localize("FVEE.AutoDamage.NoTarget"));
          const req = { attackerUuid: subject.actor.uuid, targetUuid: target.uuid, damages: damagesOf(dmg), usageId: origin ?? null, from: game.user.id };
          const res = game.user.isGM ? await applyAsGM(req) : await requestFromGM(req);
          notifyResult(res, target.name);
        } catch (e) { console.warn("FVEE | danni automatici", e); }
      }, 50);
    });
  }
};
