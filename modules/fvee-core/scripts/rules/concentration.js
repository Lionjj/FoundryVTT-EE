/**
 * Concentrazione (Il Mind Flayer, Il Modron): il tiro salvezza da fare resta in vista finché non è fatto.
 * dnd5e 5.3.3 fa già il calcolo e la richiesta (Actor5e#challengeConcentration: CD = metà del danno, min 10,
 * max 30 con le regole 2024; messaggio privato con data-action="concentration" data-dc). Questo modulo:
 *  - il Master attivo annota la CD sull'attore quando arriva quella richiesta (un TS per ogni danno);
 *  - scheda e schermo mostrano «Concentrazione su X: TS CD n — Tira» (Actor5e#rollConcentration({target}));
 *  - dopo il tiro (hook dnd5e.rollConcentrationV2): riuscito = sparisce; fallito = «Termina» (Actor5e#endConcentration)
 *    o «Tienila» (eccezioni decise dal Master). dnd5e da solo non termina la concentrazione.
 * Stato nel flag dell'attore `concCheck`: { dcs: [n…], failed: { total, dc } | null }.
 */
import { MODULE_ID } from "../constants.js";

const FLAG = "concCheck";
const read = actor => {
  const raw = actor?.getFlag?.(MODULE_ID, FLAG) ?? {};
  return { dcs: Array.isArray(raw.dcs) ? raw.dcs.map(Number).filter(n => n > 0) : [], failed: raw.failed ?? null };
};
const write = (actor, s) => actor.setFlag(MODULE_ID, FLAG, s);

/** Stato leggibile per scheda e schermo, o null se non serve mostrare nulla. */
export function getConcentration(actor) {
  if (!actor) return null;
  const conc = actor.concentration;
  const effects = conc?.effects ? [...conc.effects] : [];
  const s = read(actor);
  if (!effects.length && !s.failed) return null;
  const names = [...(conc?.items ?? [])].map(i => i.name);
  const spells = names.length ? names : effects.map(e => e.name);
  return {
    spells: spells.join(", "),
    active: effects.length > 0,
    next: effects.length ? (s.dcs[0] ?? null) : null,
    more: Math.max(0, s.dcs.length - 1),
    failed: s.failed,
    canRoll: !!actor.isOwner
  };
}

/** Richiesta di dnd5e in chat → CD in attesa sull'attore (solo il Master attivo scrive). */
async function fromRequest(message) {
  if (!game.users.activeGM?.isSelf) return;
  const html = String(message.content ?? "");
  if (!html.includes('data-action="concentration"')) return;
  const dc = Number(html.match(/data-dc="?(\d+)/)?.[1]);
  if (!dc) return;
  const actor = ChatMessage.implementation.getSpeakerActor(message.speaker);
  if (!actor) return;
  const s = read(actor);
  s.dcs = [...s.dcs, dc].slice(-6);
  s.failed = null;
  return write(actor, s);
}

/** Tiro fatto (sul dispositivo di chi tira, che possiede l'attore): toglie la CD, segna l'eventuale fallimento. */
async function afterRoll(rolls, { subject: actor } = {}) {
  if (!actor?.isOwner) return;
  const roll = rolls?.[0];
  if (!roll) return;
  const s = read(actor);
  const dc = Number(roll.options?.target) || s.dcs[0] || 10;
  const i = s.dcs.indexOf(dc);
  if (i >= 0) s.dcs.splice(i, 1); else s.dcs.shift();
  const ok = roll.isSuccess ?? (roll.total >= dc);
  if (!ok) { s.failed = { total: roll.total, dc }; s.dcs = []; }
  return write(actor, s);
}

export const Concentration = {
  /** Tira il prossimo TS con la sua CD. */
  roll(actor) {
    const g = getConcentration(actor);
    if (!g?.next || !actor.isOwner) return;
    return actor.rollConcentration({ target: g.next });
  },
  /** Fallito: termina la concentrazione (tutti gli effetti di concentrazione). */
  async end(actor) {
    if (!actor?.isOwner) return;
    await actor.endConcentration?.();
    // I mostri hanno limite 0: dnd5e non vede le loro concentrazioni, le togliamo noi
    await removeStatus(actor, CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating");
    return write(actor, { dcs: [], failed: null });
  },
  /** Fallito ma il Master decide di tenerla (o richiesta da ignorare): pulisce tutto. */
  dismiss(actor) {
    if (actor?.isOwner) return write(actor, { dcs: [], failed: null });
  },
  register() {
    Hooks.on("createChatMessage", m => { fromRequest(m).catch(e => console.warn("FVEE | concentrazione", e)); });
    Hooks.on("dnd5e.rollConcentrationV2", (rolls, data) => { afterRoll(rolls, data).catch(e => console.warn("FVEE | concentrazione", e)); });
    // Concentrazione finita in altro modo: niente CD in sospeso (il Master attivo pulisce)
    Hooks.on("deleteActiveEffect", effect => {
      const actor = effect.parent;
      if (!game.users.activeGM?.isSelf || actor?.documentName !== "Actor") return;
      if (!effect.statuses?.has?.(CONFIG.specialStatusEffects?.CONCENTRATING ?? "concentrating")) return;
      if (actor.concentration?.effects?.size) return;
      const s = read(actor);
      if (s.dcs.length) write(actor, { dcs: [], failed: s.failed });
    });
  }
};

/**
 * Toglie una condizione davvero: Actor#toggleStatusEffect trova solo l'effetto «di base»;
 * qui si eliminano tutti gli effetti che danno quello stato (es. concentrazione su Fear + «Concentrating»).
 */
export async function removeStatus(actor, statusId) {
  if (!actor?.isOwner || !statusId) return;
  if (CONFIG.statusEffects.some(s => s.id === statusId)) await actor.toggleStatusEffect(statusId, { active: false });
  const ids = [...(actor.effects ?? [])].filter(e => e.statuses?.has?.(statusId)).map(e => e.id);
  if (ids.length) await actor.deleteEmbeddedDocuments("ActiveEffect", ids);
}
