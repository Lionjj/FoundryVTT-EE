/**
 * Resistenze leggendarie (Il Mind Flayer, Il Modron).
 * Quando un mostro con resistenze leggendarie fallisce un tiro salvezza, lo schermo del Master chiede:
 * «Usa resistenza leggendaria / No». Il contatore si può anche scalare a mano (dadi veri al tavolo).
 * API verificate (dnd5e 5.3.3): system.resources.legres {max, spent, value}; NPCData#resistSave(message)
 * (scala 1 e marca il messaggio flags.dnd5e.roll.forceSuccess); messaggio del TS: flags.dnd5e.roll.type === "save",
 * D20Roll.isSuccess / options.target (CD, se nota).
 */
import { MODULE_ID } from "../constants.js";
import { abilityAbbr } from "../compat/names.js";

const L = k => game.i18n.localize(k);

/** {max, value, spent, pips} oppure null se il mostro non ne ha. */
export function legres(actor) {
  const r = actor?.system?.resources?.legres;
  const max = Number(r?.max) || 0;
  if (!max || actor.type === "character") return null;
  const spent = Math.clamp(Number(r.spent) || 0, 0, max);
  return { max, spent, value: max - spent, pips: Array.from({ length: max }, (_, i) => ({ used: i >= max - spent })) };
}

function actorOf(message) {
  const sp = message.speaker ?? {};
  const tokenActor = sp.token ? game.scenes?.get(sp.scene)?.tokens?.get(sp.token)?.actor : null;
  return tokenActor ?? game.actors?.get(sp.actor) ?? null;
}

/**
 * Tiri salvezza falliti (o con CD non nota) di mostri del combattimento che hanno ancora resistenze,
 * non ancora decisi. Guarda solo gli ultimi messaggi, dal più recente.
 */
export function pendingResists(combat = game.combats?.active, messages = game.messages?.contents ?? [], look = 20) {
  if (!combat || !game.user.isGM) return [];
  const inCombat = new Set((combat.turns ?? []).map(c => c.actor?.id).filter(Boolean));
  const out = [];
  for (let i = messages.length - 1, n = 0; i >= 0 && n < look; i--) {
    const m = messages[i];
    if (!m?.rolls?.length) continue;
    n++;
    const roll = m.flags?.dnd5e?.roll;
    if (roll?.type !== "save" || roll.forceSuccess || m.flags?.[MODULE_ID]?.legresNo) continue;
    if (m.rolls.some(r => r.isSuccess)) continue;
    const actor = actorOf(m);
    const lr = legres(actor);
    if (!lr?.value || !inCombat.has(actor.id)) continue;
    const r0 = m.rolls[0];
    const dc = Number.isFinite(Number(r0.options?.target)) ? Number(r0.options.target) : null;
    out.push({
      messageId: m.id, actorId: actor.id, name: m.speaker?.alias || actor.name,
      ability: roll.ability ? abilityAbbr(roll.ability) : "",
      total: Number(r0.total) || 0, dc, known: dc !== null, left: lr.value, max: lr.max
    });
  }
  return out;
}

/** «Usa»: la resistenza di dnd5e (scala 1, il TS diventa riuscito). */
export async function useResist(messageId) {
  const m = game.messages?.get(messageId);
  const actor = m ? actorOf(m) : null;
  if (!actor?.system?.resistSave) return false;
  try { await actor.system.resistSave(m); return true; }
  catch (err) { console.warn("FVEE | resistenza leggendaria", err); ui.notifications.warn(L("FVEE.LegRes.CantUse")); return false; }
}

/** «No»: il Master decide di non usarla per quel tiro; la domanda sparisce. */
export async function skipResist(messageId) {
  const m = game.messages?.get(messageId);
  if (m && game.user.isGM) await m.setFlag(MODULE_ID, "legresNo", true);
}

/** A mano (dado vero): delta +1 = una usata, -1 = una rimessa. */
export async function spendManual(actor, delta) {
  const lr = legres(actor);
  if (!lr || !actor.isOwner) return;
  const spent = Math.clamp(lr.spent + delta, 0, lr.max);
  if (spent !== lr.spent) await actor.update({ "system.resources.legres.spent": spent });
}
