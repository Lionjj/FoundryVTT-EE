/**
 * «Cosa posso fare» del mostro (Il Mind Flayer). Solo PNG, solo Master.
 * Raggruppa le attività di dnd5e per tipo di attivazione e offre due strade:
 *  - Tira: usa l'attività con dnd5e (consumi compresi), tiri nascosti ai giocatori, confronto con la CA del bersaglio;
 *  - Segna soltanto: consuma l'attività con dnd5e senza tirare e senza messaggio (dadi veri al tavolo).
 * In entrambi i casi l'azione del turno viene segnata in automatico (economy.js).
 * API verificate su dnd5e 5.3.3: Activity#use(usage, dialog, message) con usage.subsequentActions=false,
 * message.create=false; AttackActivity#rollAttack(config.target = CA), #rollDamage({isCritical});
 * Actor5e#applyDamage([{value,type}], {multiplier}); uses.spent / recovery period "recharge";
 * spell system.method ("atwill", "innate", ...); system.resources.legact; activation.value = costo leggendario.
 */
import { Economy } from "./economy.js";
import { abilityLabel } from "../compat/names.js";
import { MODULE_ID } from "../constants.js";

const L = k => game.i18n.localize(k);
const F = (k, d) => game.i18n.format(k, d);

/* ------------------------------ Tiri nascosti ------------------------------ */

const hiddenActors = new Set();
let hookId = null;
let collected = null; // id dei messaggi creati durante l'uso, per poterli togliere con «Annulla»

const isHiddenSpeaker = sp => {
  const tokenActor = sp?.token ? canvas.scene?.tokens?.get(sp.token)?.actor : null;
  return hiddenActors.has(sp?.actor) || hiddenActors.has(tokenActor?.id);
};

/**
 * Durante fn, ogni messaggio di questo attore creato da me va solo ai Master ed è marcato "fromKit"
 * (così l'automatismo dei messaggi di uso non lo conta due volte). Restituisce { value, messageIds }.
 */
/** Il kit sta tirando per questo attore (i danni li tira lui: niente danni automatici). */
export const isKitRolling = actor => !!actor && hiddenActors.has(actor.id);

export async function withHiddenRolls(actor, fn) {
  if (hookId === null) {
    hookId = Hooks.on("preCreateChatMessage", (doc, data, options, userId) => {
      if (userId !== game.user.id || !hiddenActors.size || !isHiddenSpeaker(doc.speaker)) return;
      doc.updateSource({ whisper: game.users.filter(u => u.isGM).map(u => u.id), blind: false,
        [`flags.${MODULE_ID}.fromKit`]: true });
    });
    Hooks.on("createChatMessage", (msg, options, userId) => {
      if (userId === game.user.id && collected && msg.getFlag(MODULE_ID, "fromKit")) collected.push(msg.id);
    });
  }
  hiddenActors.add(actor.id);
  const prev = collected;
  collected = [];
  try {
    const value = await fn();
    return { value, messageIds: collected };
  } finally { hiddenActors.delete(actor.id); collected = prev; }
}

const deltasOf = results => {
  const d = results?.message?.system?.deltas;
  return d?.toObject?.() ?? (d ? foundry.utils.deepClone(d) : null);
};

/* ------------------------------ Lettura ------------------------------ */

const ORDER = ["action", "bonus", "reaction", "legendary", "spell", "other"];
const GROUP_LABEL = {
  action: "FVEE.Economy.Action", bonus: "FVEE.Economy.Bonus", reaction: "FVEE.Economy.Reaction",
  legendary: "FVEE.Economy.Legendary", spell: "FVEE.Monster.Spells", other: "FVEE.Economy.Other"
};

const COST_SHAPE = {
  action: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z", bonus: "M12 3l10 18H2z",
  reaction: "M12 2l10 10-10 10L2 12z", legendary: "M12 2l10 10-10 10L2 12z"
};
const activitiesOf = item => (item.system.activities?.contents ?? [...(item.system.activities ?? [])]).filter(a => a.canUse);
const damageText = act => (act?.labels?.damage ?? []).map(d => d.formula ?? d.label).filter(Boolean).join(" + ");

/** v0.95.1: valori al posto delle formule di dnd5e: [[lookup @save.dc.value activity=…]] → 19, [[/item Rend]] → Rend, [[/damage average]] → 10d10. */
function resolveInline(html, item) {
  return String(html ?? "")
    .replace(/\[\[lookup ([^\]]+)\]\](?:\{([^}]*)\})?/gi, (m, cfg, fallback) => {
      const path = cfg.match(/@([\w.-]+)/)?.[1], id = cfg.match(/activity=(\w+)/)?.[1];
      const data = id ? item.system.activities?.get(id)?.getRollData?.().activity : item.getRollData?.();
      const v = String((path && foundry.utils.getProperty(data ?? {}, path)) ?? fallback ?? "");
      return /\bcapitalize\b/.test(cfg) ? v.capitalize() : /\blowercase\b/.test(cfg) ? v.toLowerCase() : v;
    })
    .replace(/\[\[\/item ([^\]]+)\]\](?:\{([^}]*)\})?/gi, (m, cfg, label) => {
      const ref = cfg.replace(/\s*\b\w+=("[^"]*"|\S+)/g, "").trim().replace(/^"|"$/g, "");
      return label ?? item.actor?.items.get(ref.split(".").pop())?.name ?? (/^\.|\.\w{16}$|^\w{16}$/.test(ref) ? "" : ref);
    })
    .replace(/\[\[\/damage(?: (?:average|extended))*\]\]/gi, () => damageText(activitiesOf(item).find(a => a.labels?.damage?.length)));
}

function plain(html, max = 170, item = null) {
  const div = document.createElement("div");
  div.innerHTML = (item ? resolveInline(html, item) : String(html ?? "")).replace(/\[\[\/[^\]]*\]\]|@\w+\[[^\]]*\](\{([^}]*)\})?/g, (m, a, label) => label ?? "");
  const t = (div.textContent ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max).replace(/\s\S*$/, "")}…` : t;
}

function usesInfo(item, act) {
  const src = act?.uses?.max > 0 ? act.uses : (item.system.uses?.max > 0 ? item.system.uses : null);
  if (!src) return null;
  const max = Number(src.max) || 0;
  const value = Math.clamp(Number(src.value ?? (max - (Number(src.spent) || 0))) || 0, 0, max);
  const recharge = (src.recovery ?? []).find(r => r.period === "recharge");
  return { value, max, empty: value <= 0, recharge: recharge ? `${recharge.formula || 6}–6` : null };
}

function spellUse(item, actor) {
  const sys = item.system;
  const level = Number(sys.level) || 0;
  if (sys.method === "atwill" || level === 0) return { label: L("FVEE.Monster.AtWill") };
  const u = sys.uses?.max > 0 ? usesInfo(item) : null;
  if (u) return { label: F("FVEE.Monster.PerDay", { value: u.value, max: u.max }), empty: u.empty };
  const slot = actor.system.spells?.[`spell${level}`];
  if (Number(slot?.max) > 0) return { label: F("FVEE.Monster.Slot", { level, value: slot.value ?? 0, max: slot.max }), empty: !(slot.value > 0) };
  return { label: F("FVEE.Monster.SpellLevel", { level }) };
}

/** Breve esempio d'uso, generato dai dati (testi originali). */
function usageHint(entry) {
  if (entry.group === "reaction") return L("FVEE.Monster.Hint.reaction");
  if (entry.group === "legendary") return L("FVEE.Monster.Hint.legendary");
  if (entry.areaSave) return L("FVEE.Monster.Hint.area");
  if (entry.save && entry.concentration) return L("FVEE.Monster.Hint.control");
  if (entry.save) return L("FVEE.Monster.Hint.save");
  if (entry.heal) return L("FVEE.Monster.Hint.heal");
  if (entry.ranged) return L("FVEE.Monster.Hint.ranged");
  if (entry.attack) return L("FVEE.Monster.Hint.melee");
  if (entry.uses?.recharge) return L("FVEE.Monster.Hint.recharge");
  return "";
}

function entryFor(item, act, group, many, actor) {
  const type = act.type;
  const isSpell = item.type === "spell";
  const range = act.range ?? item.system.range ?? {};
  const e = {
    itemId: item.id, activityId: act.id,
    name: many ? `${item.name}: ${act.name}` : item.name,
    img: item.img, group,
    attack: type === "attack",
    toHit: act.labels?.toHit || null,
    save: act.labels?.save || null,
    damage: damageText(act) || null,
    heal: type === "heal",
    ranged: type === "attack" && (act.attack?.type?.value === "ranged" || Number(range.value) > 5 && range.units !== "touch"),
    areaSave: !!act.target?.template?.type && !!act.labels?.save,
    concentration: item.system.properties?.has?.("concentration") ?? false,
    legCost: group === "legendary" ? (Number(act.activation?.value) || 1) : 0,
    uses: isSpell ? null : usesInfo(item, act),
    spell: isSpell ? spellUse(item, actor) : null,
    summary: plain(item.system.description?.value, undefined, item)
  };
  const cost = act.activation?.type || "other";
  e.cost = ["action", "bonus", "reaction", "legendary"].includes(cost) ? cost : "other";
  e.costShape = COST_SHAPE[e.cost] ?? null;
  e.costLabel = L(GROUP_LABEL[e.cost] ?? "FVEE.Economy.Other");
  e.level = isSpell && Number(item.system.level) > 0 ? Number(item.system.level) : null;
  e.hint = usageHint(e);
  e.empty = !!(e.uses?.empty || e.spell?.empty);
  e.canRoll = !!(e.toHit || e.damage || e.save || type === "heal" || type === "save" || type === "check");
  return e;
}

/** Azioni che ogni creatura può fare (regole base): solo da segnare. */
const COMMON = {
  action: ["dash", "disengage", "dodge", "help", "hide", "ready"],
  reaction: ["opportunity"]
};

/** Gruppi della colonna. open = "itemId:activityId" della riga aperta. */
export function monsterKit(actor, eco, { open = null } = {}) {
  const groups = Object.fromEntries(ORDER.map(k => [k, []]));
  for (const item of actor.items) {
    const acts = activitiesOf(item);
    for (const act of acts) {
      const t = act.activation?.type;
      let g = item.type === "spell" ? "spell" : (["action", "bonus", "reaction", "legendary"].includes(t) ? t : null);
      if (!g) { if (["special", "mythic", "lair"].includes(t)) g = "other"; else continue; }
      groups[g].push(entryFor(item, act, g, acts.length > 1, actor));
    }
  }
  const concentrating = actor.statuses?.has("concentrating");
  const spent = { action: eco?.action.used, bonus: eco?.bonus.used, reaction: eco?.reaction.used };
  const legLeft = eco?.legendary ? eco.legendary.max - eco.legendary.spent : 0;
  return ORDER.map(key => ({
    key, label: L(GROUP_LABEL[key]),
    spent: !!spent[key] || (key === "legendary" && legLeft <= 0),
    entries: groups[key].sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang))
      .map(e => ({ ...e, concWarn: e.concentration && concentrating, legTooMuch: key === "legendary" && e.legCost > legLeft,
        open: open === `${e.itemId}:${e.activityId}` })),
    common: (COMMON[key] ?? []).map(id => ({ id, label: L(`FVEE.Monster.Common.${id}`) }))
  })).filter(g => g.entries.length || g.common.length);
}

/** Parametri d'incantatore del mostro. */
export function casterInfo(actor) {
  const sp = actor.system.attributes?.spell;
  if (!actor.items.some(i => i.type === "spell") || !sp) return null;
  const atk = Number(sp.attack);
  const abKey = actor.system.attributes?.spellcasting;
  return { dc: sp.dc, attack: Number.isFinite(atk) ? (atk >= 0 ? `+${atk}` : `−${Math.abs(atk)}`) : null,
    ability: abKey ? abilityLabel(abKey) : null };
}

/* ------------------------------ Tattiche (testi originali) ------------------------------ */

const TYPES = ["aberration", "beast", "celestial", "construct", "dragon", "elemental", "fey", "fiend", "giant", "humanoid", "monstrosity", "ooze", "plant", "undead"];

/** Consigli per tipo, intelligenza e situazione del momento. */
export function tactics(actor) {
  const sys = actor.system;
  const type = sys.details?.type?.value;
  const int = Number(sys.abilities?.int?.value) || 10;
  const band = int <= 3 ? "instinct" : int <= 7 ? "simple" : int <= 12 ? "tactical" : "genius";
  const hp = sys.attributes?.hp ?? {};
  const pct = hp.max ? (hp.value / hp.max) : 1;
  const out = [];
  if (TYPES.includes(type)) out.push({ icon: "fa-dragon", text: L(`FVEE.Monster.Tactic.type.${type}`) });
  out.push({ icon: "fa-brain", text: L(`FVEE.Monster.Tactic.int.${band}`) });
  if (pct <= 0.25) out.push({ icon: "fa-person-running", text: L(type === "undead" || type === "construct" || band === "instinct" && type !== "beast" ? "FVEE.Monster.Tactic.lowFearless" : "FVEE.Monster.Tactic.low") });
  else if (pct <= 0.5) out.push({ icon: "fa-heart-crack", text: L("FVEE.Monster.Tactic.bloodied") });
  return out;
}

/* ------------------------------ Uso ------------------------------ */

function activityOf(actor, itemId, activityId) {
  const item = actor.items.get(itemId);
  return item?.system.activities?.get(activityId) ?? null;
}

/** Segna l'azione del turno e registra l'uso (annullabile). Le leggendarie le consuma già dnd5e. */
async function spendAndRecord(combatant, act, results, messageIds = [], key = null) {
  return Economy.useAndRecord(combatant, {
    name: act.item.name, key: key || act.activation?.type || "other", itemUuid: act.item.uuid,
    deltas: deltasOf(results), messageIds
  }).then(() => Economy.lastEntryId(combatant));
}

/** «Segna soltanto»: dnd5e consuma usi/slot senza tirare e senza messaggio. */
export async function markOnly(combatant, itemId, activityId, { key = null } = {}) {
  const actor = combatant.actor;
  const act = activityOf(actor, itemId, activityId);
  if (!act) return null;
  const results = await act.use({ subsequentActions: false, create: { measuredTemplate: false } }, { configure: false }, { create: false });
  if (!results) return null;
  const entryId = await spendAndRecord(combatant, act, results, [], key);
  return { name: act.item.name, marked: true, entryId };
}

/**
 * «Tira»: uso con dnd5e (messaggio solo ai Master) + tiro per colpire contro la CA del bersaglio.
 * Restituisce il risultato da mostrare nella colonna.
 */
export async function rollActivity(combatant, itemId, activityId, target, mode = "normal", { key = null } = {}) {
  const actor = combatant.actor;
  const act = activityOf(actor, itemId, activityId);
  if (!act) return null;
  const targetAc = Number(target?.actor?.system?.attributes?.ac?.value);
  const area = act.target?.template?.type ? (act.target.template.label || act.labels?.target || act.target.template.type) : null;
  const result = { name: act.item.name, itemId, activityId, targetId: target?.id ?? null, targetName: target?.name ?? null,
    area, areaIds: area && target ? [target.id] : [], areaDone: {},
    save: act.labels?.save || null, hasDamage: !!damageText(act) && typeof act.rollDamage === "function" };
  let usedResults = null;
  const { messageIds } = await withHiddenRolls(actor, async () => {
    const used = await act.use({ subsequentActions: false, create: { measuredTemplate: false } }, { configure: false }, {});
    if (!used) { result.cancelled = true; return; }
    usedResults = used;
    if (act.type === "attack") {
      // Vantaggio / svantaggio scelti nello schermo (D20RollProcessConfiguration advantage / disadvantage)
      const rolls = await act.rollAttack({ target: Number.isFinite(targetAc) ? targetAc : undefined,
        advantage: mode === "advantage", disadvantage: mode === "disadvantage" }, { configure: false }, {});
      const r = rolls?.[0];
      if (r) {
        result.attack = { mode, total: r.total, crit: !!(r.isCritical ?? r.isCriticalSuccess), fumble: !!(r.isFumble ?? r.isCriticalFailure) };
        if (Number.isFinite(targetAc)) {
          result.attack.ac = targetAc;
          result.attack.hit = !result.attack.fumble && (result.attack.crit || r.total >= targetAc);
        }
      }
    }
  });
  if (result.cancelled) return result;
  result.entryId = await spendAndRecord(combatant, act, usedResults, messageIds, key);
  return result;
}

/** Tiro dei danni (nascosto) del risultato in corso. */
export async function rollDamageFor(combatant, last) {
  const act = activityOf(combatant.actor, last.itemId, last.activityId);
  if (!act?.rollDamage) return null;
  const { value: rolls, messageIds } = await withHiddenRolls(combatant.actor, () => act.rollDamage({ isCritical: !!last.attack?.crit }, { configure: false }, {}));
  if (last.entryId && messageIds.length) await Economy.addMessages(combatant, last.entryId, messageIds);
  if (!rolls?.length) return null;
  return { total: rolls.reduce((s, r) => s + (Number(r.total) || 0), 0), parts: rolls.map(r => ({ value: Number(r.total) || 0, type: r.options?.type })) };
}

/**
 * Piazza la sagoma dell'area (dnd5e.canvas.AbilityTemplate#drawPreview: clic per confermare, tasto destro annulla)
 * e restituisce i combattenti che ci sono dentro (MeasuredTemplate#testPoint sul centro del token).
 */
export async function placeArea(combatant, last) {
  const act = activityOf(combatant.actor, last.itemId, last.activityId);
  const AT = globalThis.dnd5e?.canvas?.AbilityTemplate;
  if (!act || !AT || !canvas?.ready) return null;
  const docs = [];
  for (const t of AT.fromActivity(act) ?? []) {
    try { docs.push(...((await t.drawPreview()) ?? [])); } catch { /* annullato col tasto destro */ }
  }
  if (!docs.length) return null;
  // v14: la «sagoma» creata è una Regione con lo stesso id (MeasuredTemplateDocument.createDocuments → RegionDocument)
  const regions = docs.map(d => canvas.scene.regions.get(d.id)).filter(Boolean);
  const inside = new Set();
  for (const region of regions) {
    for (const c of game.combats.active?.turns ?? []) {
      const tok = c.token?.object;
      if (tok && c.id !== combatant.id && !c.isDefeated && region.polygonTree?.testPoint(tok.center)) inside.add(c.id);
    }
  }
  return { ids: [...inside], templateUuids: regions.map(r => r.uuid) };
}

/** Applica il danno al bersaglio con resistenze e immunità di dnd5e (intero o metà). */
export async function applyDamageTo(targetActor, damage, half = false, fveeEntry = null) {
  if (!targetActor || !damage) return;
  const parts = damage.parts.filter(p => p.value > 0);
  if (typeof targetActor.applyDamage === "function") return targetActor.applyDamage(parts, { multiplier: half ? 0.5 : 1, ...(fveeEntry ? { fveeEntry } : {}) });
  const hp = targetActor.system.attributes.hp;
  const n = Math.floor(damage.total * (half ? 0.5 : 1));
  return targetActor.update({ "system.attributes.hp.value": Math.max(0, hp.value - n) });
}
