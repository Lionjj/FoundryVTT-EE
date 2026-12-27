/**
 * Adapter dnd5e — UNICO punto del modulo che conosce lo schema dati del sistema.
 * Verificato su dnd5e 5.3.3: le attività stanno in item.system.activities e
 * activity.activation.type vale "action" | "bonus" | "reaction" | ...
 * Le funzioni di lettura degli attori arriveranno in Fase 3.
 */
import { MODULE_ID, DND5E_TESTED } from "../constants.js";
import { abilityLabel, abilityAbbr, skillLabel } from "./names.js";

let compatible = false;

/** True se il sistema attivo è dnd5e in un range supportato. */
export function isCompatible() {
  return compatible;
}

/** Controllo all'avvio: avvisa (solo il GM) se sistema o versione non sono quelli testati. Non blocca nulla. */
export function checkCompatibility() {
  const sys = game.system;
  if (sys.id !== "dnd5e") {
    compatible = false;
    console.warn(`${MODULE_ID} | Sistema "${sys.id}" non supportato: le funzioni D&D resteranno disattivate.`);
    if (game.user.isGM) ui.notifications.warn(game.i18n.localize("FVEE.Compat.WrongSystem"));
    return false;
  }
  const v = sys.version;
  const tooOld = foundry.utils.isNewerVersion(DND5E_TESTED.minimum, v);
  const untested = !v.startsWith(`${DND5E_TESTED.maximumMinor}.`);
  compatible = !tooOld;
  if (tooOld || untested) {
    console.warn(`${MODULE_ID} | dnd5e ${v} non è nel range testato (${DND5E_TESTED.minimum} – ${DND5E_TESTED.maximumMinor}.x).`);
    if (game.user.isGM) {
      ui.notifications.warn(game.i18n.format("FVEE.Compat.UntestedVersion", { version: v }));
    }
  }
  return compatible;
}

/**
 * Tipo di attivazione normalizzato di un'attività dnd5e.
 * @param {object} activity  Un'attività dnd5e (item.system.activities.get(id))
 * @returns {"action"|"bonus"|"reaction"|"other"}
 */
export function getActivationType(activity) {
  const type = activity?.activation?.type;
  if (type === "action" || type === "bonus" || type === "reaction") return type;
  return "other";
}

/* ==========================================================================
   LETTURA DATI ATTORE (Fase 3) — schema verificato su dnd5e 5.3.3.
   Solo lettura: nessuna funzione qui modifica l'attore.
   ========================================================================== */

const L = key => (key ? game.i18n.localize(key) : "");
const DND = () => CONFIG.DND5E;

/** Numero con segno leggibile: +3 / −1 (segno meno tipografico, più visibile). */
export function signed(n) {
  const v = Number(n) || 0;
  return v >= 0 ? `+${v}` : `−${Math.abs(v)}`;
}

/** Grado di sfida come frazione leggibile. */
function formatCR(cr) {
  const map = { 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" };
  return map[cr] ?? String(cr ?? "—");
}

/** Usi rimasti di un'attività o del suo oggetto, se limitati. */
function usesOf(item, activity) {
  const src = (activity?.uses?.max > 0) ? activity.uses : (item.system.uses?.max > 0 ? item.system.uses : null);
  if (!src) return null;
  const max = Number(src.max) || 0;
  const value = Math.clamp(Number(src.value) || 0, 0, max);
  return { value, max, pips: max <= 10 ? Array.from({ length: max }, (_, i) => i < value) : null };
}

/** Testo sintetico del danno di un'attività ("1d10 + 4"). */
function damageText(activity) {
  return (activity?.labels?.damage ?? []).map(d => d.formula ?? d.label).filter(Boolean).join(" + ");
}

/** Intestazione e parametri vitali. */
export function getVitals(actor) {
  const sys = actor.system ?? {};
  const attr = sys.attributes ?? {};
  const hp = attr.hp ?? {};
  const hpMax = Number(hp.max) || 0;
  const hpValue = Number(hp.value) || 0;
  const pct = hpMax ? Math.clamp(Math.round((hpValue / hpMax) * 100), 0, 100) : 0;

  const mv = attr.movement ?? {};
  const unit = L(DND().movementUnits?.[mv.units]?.abbreviation) || mv.units || "";
  const otherSpeeds = ["fly", "swim", "climb", "burrow"]
    .filter(k => Number(mv[k]) > 0)
    .map(k => {
      const mt = DND().movementTypes?.[k];
      const label = L(typeof mt === "string" ? mt : mt?.label) || k;
      return { label, value: mv[k], unit };
    });

  let subtitle = "";
  if (actor.type === "character") {
    subtitle = Object.values(actor.classes ?? {}).map(c => `${c.name} ${c.system.levels}`).join(" / ");
  } else if (actor.type === "npc") {
    subtitle = game.i18n.format("FVEE.Sheet.CR", { cr: formatCR(sys.details?.cr) });
  }

  // La copertura ha i suoi pulsanti (rules/cover.js): non si ripete tra le condizioni
  const conditions = [...(actor.statuses ?? [])].filter(id => !String(id).startsWith("cover")).map(id => {
    const cfg = CONFIG.statusEffects.find(s => s.id === id);
    return cfg ? { id, label: L(cfg.name ?? cfg.label), img: cfg.img ?? cfg.icon } : null;
  }).filter(Boolean);

  return {
    name: actor.name,
    img: actor.img,
    subtitle,
    hp: {
      value: hpValue, max: hpMax, temp: Number(hp.temp) || 0, pct,
      state: pct <= 25 ? "danger" : (pct <= 50 ? "warn" : "ok")
    },
    ac: attr.ac?.value ?? "—",
    speed: { value: mv.walk ?? 0, unit, others: otherSpeeds },
    init: signed(attr.init?.total ?? 0),
    prof: signed(attr.prof ?? 0),
    death: (actor.type === "character" && hpValue <= 0 && attr.death)
      ? { success: attr.death.success ?? 0, failure: attr.death.failure ?? 0 } : null,
    conditions,
    concentrating: actor.statuses?.has?.("concentrating") ?? false
  };
}

/** Caratteristiche e tiri salvezza. */
export function getAbilities(actor) {
  const out = [];
  for (const [key, cfg] of Object.entries(DND().abilities ?? {})) {
    const a = actor.system.abilities?.[key];
    if (!a) continue;
    out.push({
      key,
      label: abilityLabel(key),
      abbr: abilityAbbr(key),
      score: a.value,
      mod: signed(a.mod),
      save: signed(a.save?.value ?? a.mod),
      saveProficient: (a.proficient ?? 0) > 0
    });
  }
  return out;
}

/** Abilità (skills), ordinate alfabeticamente nella lingua corrente. */
export function getSkills(actor) {
  const out = [];
  for (const [key, cfg] of Object.entries(DND().skills ?? {})) {
    const s = actor.system.skills?.[key];
    if (!s) continue;
    const prof = Number(s.value) || 0;
    out.push({
      key,
      label: skillLabel(key),
      abilityAbbr: s.ability ? abilityAbbr(s.ability) : "",
      total: signed(s.total ?? s.mod ?? 0),
      passive: s.passive,
      prof,
      profLabel: prof >= 2 ? "FVEE.Sheet.Expertise" : (prof >= 1 ? "FVEE.Sheet.Proficient" : (prof > 0 ? "FVEE.Sheet.HalfProficient" : "")),
      proficient: prof >= 1
    });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
}

const OTHER_ACTIVATIONS = new Set(["special", "legendary", "mythic", "lair", "crew"]);

/** Riga "azione" pronta per la UI a partire da item + attività. */
function activityEntry(item, activity, many) {
  return {
    itemId: item.id,
    activityId: activity.id,
    name: many ? `${item.name}: ${activity.name}` : item.name,
    img: item.img,
    toHit: activity.labels?.toHit || null,
    damage: damageText(activity) || null,
    save: activity.labels?.save || null,
    uses: usesOf(item, activity),
    activation: activity.activation?.type ?? ""
  };
}

/**
 * Azioni raggruppate per economia d'azione: action / bonus / reaction / other.
 * Anche gli incantesimi utilizzabili (trucchetti, preparati, sempre pronti), con l'etichetta del livello:
 * in combattimento si sceglie tutto da qui. Le armi non impugnate dei PG sono escluse.
 */
export function getActionGroups(actor) {
  const groups = { action: [], bonus: [], reaction: [], other: [] };
  for (const item of actor.items) {
    const isSpell = item.type === "spell";
    if (actor.type === "character" && !combatItem(item)) continue;   // v0.78.0: corda, razioni, torcia… restano nell'Inventario
    if (isSpell && !spellUsable(item, actor)) continue;
    if (item.type === "weapon" && actor.type === "character" && item.system.equipped === false) continue;
    const acts = (item.system.activities?.contents ?? [...(item.system.activities ?? [])]).filter(a => a.canUse);
    for (const act of acts) {
      const type = getActivationType(act);
      if (type === "other" && !OTHER_ACTIVATIONS.has(act.activation?.type)) continue;
      const e = activityEntry(item, act, acts.length > 1);
      // Tipo per i divisori dentro il gruppo: attacchi, incantesimi, privilegi, oggetti
      e.kind = isSpell ? "spell" : item.type === "weapon" ? "attack" : item.type === "feat" ? "feature" : "item";
      // Attacco con arma che usa l'Azione (quello che Attacco extra moltiplica)
      e.attackAction = item.type === "weapon" && act.type === "attack" && act.activation?.type === "action";
      if (isSpell) {
        const lvl = Number(item.system.level) || 0;
        e.spellTag = lvl ? game.i18n.format("FVEE.Sheet.SpellLevel", { level: lvl }) : game.i18n.localize("FVEE.GM.Cantrip");
        e.uses = null;
      }
      groups[type].push(e);
    }
  }
  for (const list of Object.values(groups)) list.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  return groups;
}

/** v0.78.0: oggetti che servono in combattimento (armi, incantesimi, privilegi, pozioni, pergamene, veleni, bacchette, verghe, oggetti magici). */
const COMBAT_CONSUMABLES = new Set(["potion", "scroll", "poison", "wand", "rod"]);
export function combatItem(item) {
  if (["weapon", "spell", "feat"].includes(item.type)) return true;
  if (item.type === "consumable") return COMBAT_CONSUMABLES.has(item.system.type?.value);
  const props = item.system.properties;
  return !!(props?.has?.("mgc") || item.system.rarity && item.system.rarity !== "common" && item.system.rarity !== "");
}

/** Incantesimo che si può lanciare adesso: trucchetto, preparato, sempre pronto, innato/a volontà, o di un mostro. */
function spellUsable(item, actor) {
  const level = Number(item.system.level) || 0;
  return actor.type === "npc" || level === 0 || (item.system.prepared ?? 0) >= 1 || (item.system.method && item.system.method !== "spell");
}

/** Risorse a usi limitati (privilegi, talenti…) + dadi vita. */
export function getResources(actor) {
  const list = [];
  for (const item of actor.items) {
    if (item.type === "spell" || item.type === "weapon") continue;
    if (!(item.system.uses?.max > 0)) continue;
    if (!["feat", "class", "subclass", "race", "background", "consumable"].includes(item.type)) continue;
    if (item.type === "consumable" && actor.type === "character" && !combatItem(item)) continue;   // v0.78.0: corda, razioni, torcia… solo nell'Inventario
    list.push({ itemId: item.id, name: item.name, img: item.img, uses: usesOf(item, null) });
  }
  list.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  const hd = actor.system.attributes?.hd;
  const hitDice = (actor.type === "character" && hd && Number(hd.max) > 0)
    ? { value: hd.value ?? 0, max: hd.max } : null;
  return { list, hitDice };
}

/** Slot e incantesimi disponibili, per livello. */
export function getSpells(actor, { force = false } = {}) {
  const spells = actor.items.filter(i => i.type === "spell");
  if (!spells.length && !force) return null;
  const sys = actor.system;
  const isNpc = actor.type === "npc";

  const slots = [];
  for (let lvl = 1; lvl <= 9; lvl++) {
    const s = sys.spells?.[`spell${lvl}`];
    if (Number(s?.max) > 0) slots.push({ level: lvl, label: game.i18n.format("FVEE.Sheet.SpellLevel", { level: lvl }), ...usesOf({ system: { uses: { value: s.value, max: s.max } } }, null) });
  }
  const pact = sys.spells?.pact;
  if (Number(pact?.max) > 0) slots.push({ level: pact.level, label: game.i18n.format("FVEE.Sheet.PactSlots", { level: pact.level }), pact: true, ...usesOf({ system: { uses: { value: pact.value, max: pact.max } } }, null) });

  // Slot liberi per livello (anche il patto): un incantesimo si lancia con uno slot del suo livello o più alto
  const freeAt = lvl => slots.some(x => x.level >= lvl && Number(x.value) > 0);
  const byLevel = new Map();
  for (const item of spells) {
    const level = Number(item.system.level) || 0;
    const usable = isNpc || level === 0 || (item.system.prepared ?? 0) >= 1 || (item.system.method && item.system.method !== "spell");
    if (!usable) continue;
    const acts = (item.system.activities?.contents ?? [...(item.system.activities ?? [])]).filter(a => a.canUse);
    const first = acts[0];
    if (!byLevel.has(level)) byLevel.set(level, []);
    byLevel.get(level).push({
      itemId: item.id,
      activityId: first?.id ?? null,
      name: item.name,
      img: item.img,
      activation: first ? getActivationType(first) : "other",
      toHit: first?.labels?.toHit || null,
      damage: first ? (damageText(first) || null) : null,
      save: first?.labels?.save || null,
      concentration: item.system.properties?.has?.("concentration") ?? false,
      ritual: item.system.properties?.has?.("ritual") ?? false,
      // Pronto ora (Il Mind Flayer): trucchetto, a volontà, usi propri rimasti, oppure uno slot libero del suo livello o superiore
      ready: spellReady(item, level, freeAt),
      // Incantesimo preparato che si può togliere (non «sempre preparato», non trucchetto)
      canUnprepare: !isNpc && level > 0 && canPrepareSpell(item) && Number(item.system.prepared) === 1
    });
  }
  // v0.53.0: un gruppo per livello con i suoi slot nel titolo (sempre visibili, anche senza incantesimi di quel livello)
  const slotOf = (lvl, pact) => slots.find(x => x.level === lvl && !!x.pact === pact) ?? null;
  for (const x of slots) if (!byLevel.has(x.level)) byLevel.set(x.level, []);
  const levels = [...byLevel.entries()].sort(([a], [b]) => a - b).map(([level, list]) => ({
    level,
    label: level === 0 ? L("FVEE.Sheet.Cantrips") : game.i18n.format("FVEE.Sheet.SpellLevel", { level }),
    slot: level ? slotOf(level, false) : null,
    pact: level ? slotOf(level, true) : null,
    spells: list.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang))
  }));
  // Preparati / massimo per ogni classe che prepara (dnd5e: spellcasting.preparation.value/max)
  const prepared = Object.values(actor.spellcastingClasses ?? {})
    .map(cls => ({ name: cls.name, value: Number(cls.system?.spellcasting?.preparation?.value) || 0,
      max: Number(cls.system?.spellcasting?.preparation?.max) || 0 }))
    .filter(p => p.max > 0)
    .map(p => ({ ...p, full: p.value >= p.max }));
  return { slots, levels, prepared, empty: !spells.length };
}

/** Incantesimo lanciabile adesso quanto a risorse (l'economia d'azione la guarda la scheda). */
export function spellReady(item, level, freeAt) {
  if (level === 0) return true;
  const method = item.system.method ?? item.system.preparation?.mode;
  if (method === "atwill") return true;
  const uses = item.system.uses;
  if (Number(uses?.max) > 0) return Number(uses.value) > 0;   // innato / oggetto: conta i suoi usi
  if (method === "innate") return true;
  return freeAt(level);
}

/** Si può preparare? (dnd5e 5.x: SpellData#canPrepare; prima: metodo «spell»). */
function canPrepareSpell(item) {
  if (typeof item.system.canPrepare === "boolean") return item.system.canPrepare;
  return !item.system.method || item.system.method === "spell";
}

/* ==========================================================================
   Dati completi (livelli "Essenziale" e "Completo")
   ========================================================================== */

const labelOf = v => L(typeof v === "string" ? v : (v?.label ?? v?.name ?? ""));
const list = arr => arr.filter(Boolean).join(", ");
const TraitApi = () => globalThis.dnd5e?.documents?.Trait;

const CODE = /not-found|@(?:abilities|scale|classes|attributes|prof|details|item)\b/;
/** v0.95.1: valori che senza un personaggio non esistono (@abilities.wis.mod, @scale.…): parole al posto dei codici. */
export function readable(html) {
  if (!CODE.test(html)) return html;
  const root = document.createElement("template"); root.innerHTML = html;
  const word = path => {
    const [a, b] = path.split(".");
    if (a === "abilities" && b) return path.endsWith(".dc") ? L("FVEE.Lookup.SpellDc") : game.i18n.format("FVEE.Lookup.Mod", { ability: abilityLabel(b) });
    if (a === "classes") return game.i18n.format("FVEE.Lookup.Level", { name: DND().classes?.[b]?.label ? L(DND().classes[b].label) : b?.capitalize() ?? "" });
    if (a === "scale") return L("FVEE.Lookup.Scale");
    if (a === "prof" || path === "attributes.prof") return L("FVEE.Lookup.Prof");
    if (/spell\.?dc|spell\.dc/.test(path)) return L("FVEE.Lookup.SpellDc");
    return L("FVEE.Lookup.Other");
  };
  const walk = document.createTreeWalker(root.content, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  // Le note tecniche per il Master spiegano quale codice scrivere: lì il testo resta com'è
  for (const n of nodes) if (!n.parentElement?.closest("section.secret, code") || n.parentElement.closest(".not-found")) n.data = n.data.replace(/@((?:abilities|scale|classes|attributes|prof|details|item)(?:\.[\w-]+)*)/g, (m, path) => word(path));
  for (const el of root.content.querySelectorAll(".lookup-value.not-found")) {
    if (!el.textContent.trim() || el.textContent.startsWith("@")) el.textContent = L("FVEE.Lookup.Other");
    el.classList.remove("not-found");
  }
  return root.innerHTML;
}

/**
 * Testo arricchito (link, tiri in linea) di una descrizione HTML.
 * v0.95.1: il testo di un oggetto o di una capacità va letto rispetto a QUELL'oggetto: CD, area e danni ([[lookup …]], [[/damage …]])
 * stanno nelle sue attività, non nella creatura. Senza, dnd5e lascia a schermo le formule tra parentesi quadre.
 */
export async function enrich(html, actor, item = null) {
  if (!html) return "";
  const TE = foundry.applications.ux.TextEditor.implementation;
  const out = await TE.enrichHTML(html, { secrets: actor?.isOwner ?? game.user.isGM, rollData: (item ?? actor)?.getRollData?.() ?? {}, relativeTo: item ?? actor ?? undefined });
  return readable(out);
}

/** Dettagli d'identità: specie, background, allineamento, livello, PE, ispirazione, indebolimento. */
export function getDetails(actor) {
  const sys = actor.system ?? {};
  const d = sys.details ?? {};
  const attr = sys.attributes ?? {};
  const alignment = DND().alignments?.[d.alignment] ? L(DND().alignments[d.alignment]) : (d.alignment || "");
  const out = {
    size: labelOf(DND().actorSizes?.[sys.traits?.size]),
    alignment,
    exhaustion: Number(attr.exhaustion) || 0,
    exhaustionMax: Number(DND().conditionTypes?.exhaustion?.levels) || 6
  };
  out.exh = exhaustionTrack(out.exhaustion, out.exhaustionMax, actor);
  if (actor.type === "character") {
    Object.assign(out, {
      species: d.race?.name ?? "",
      background: d.background?.name ?? "",
      level: d.level ?? 0,
      xp: d.xp ? { value: d.xp.value ?? 0, max: d.xp.max ?? null } : null,
      inspiration: !!attr.inspiration,
      isCharacter: true
    });
  } else {
    Object.assign(out, {
      creatureType: d.type?.label ?? "",
      cr: formatCR(d.cr),
      xp: d.xp?.value ? { value: d.xp.value, max: null } : null,
      legres: (sys.resources?.legres?.max > 0) ? { value: sys.resources.legres.value, max: sys.resources.legres.max } : null,
      isCharacter: false
    });
  }
  return out;
}

/**
 * Tracciato dell'indebolimento: segmenti numerati + effetto in parole, secondo le regole del mondo
 * (dnd5e "rulesVersion": modern = 2024, legacy = 2014).
 */
function exhaustionTrack(value, max, actor) {
  const levels = Array.from({ length: max }, (_, i) => {
    const level = i + 1;
    return { level, filled: level <= value, current: level === value,
      label: game.i18n.format("FVEE.Sheet.ExhaustionSet", { level }) };
  });
  let effect = "";
  if (value > 0) {
    let modern = true;
    try { modern = game.settings.get("dnd5e", "rulesVersion") !== "legacy"; } catch { /* default moderno */ }
    if (value >= max) effect = L("FVEE.Sheet.ExhDeath");
    else if (modern) {
      const mv = actor.system.attributes?.movement ?? {};
      const metric = ["m", "km"].includes(mv.units);
      const unit = L(DND().movementUnits?.[mv.units]?.abbreviation) || mv.units || "ft";
      effect = game.i18n.format("FVEE.Sheet.ExhModern", { d20: 2 * value, speed: (metric ? 1.5 : 5) * value, unit });
    } else {
      effect = Array.from({ length: value }, (_, i) => L(`FVEE.Sheet.ExhLegacy.${i + 1}`)).join(" · ");
    }
  }
  return { levels, effect, state: value === 0 ? "none" : (value >= 4 ? "danger" : "warn") };
}

/** Voci "identità" per la scheda Profilo. */
export function getIdentity(actor, d) {
  const rows = [
    ["FVEE.Sheet.Species", d.species], ["FVEE.Sheet.Background", d.background], ["FVEE.Sheet.CreatureType", d.creatureType],
    ["FVEE.Sheet.Level", d.level || ""], ["FVEE.Sheet.CRLabel", actor.type === "npc" ? d.cr : ""],
    ["FVEE.Sheet.Alignment", d.alignment], ["FVEE.Sheet.Size", d.size],
    ["FVEE.Sheet.XP", d.xp ? (d.xp.max ? `${d.xp.value} / ${d.xp.max}` : String(d.xp.value)) : ""]
  ];
  return rows.filter(([, v]) => v !== "" && v !== null && v !== undefined).map(([label, value]) => ({ label, value }));
}

/** Percezione / Intuizione / Indagare passive. */
export function getPassives(actor) {
  const sk = actor.system.skills ?? {};
  return [["prc", "FVEE.Sheet.PassivePerception"], ["ins", "FVEE.Sheet.PassiveInsight"], ["inv", "FVEE.Sheet.PassiveInvestigation"]]
    .filter(([k]) => sk[k]).map(([k, label]) => ({ label, value: sk[k].passive ?? "—" }));
}

/** Sensi, lingue, resistenze, immunità, vulnerabilità e competenze (solo gruppi non vuoti). */
export function getTraits(actor) {
  const sys = actor.system ?? {};
  const t = sys.traits ?? {};
  const Trait = TraitApi();
  const keyLabel = (key, trait) => {
    try { return Trait?.keyLabel?.(key, { trait }) || key; } catch { return key; }
  };
  const custom = s => (s ? String(s).split(";").map(x => x.trim()).filter(Boolean) : []);
  const fromSet = (field, cfg) => field ? [...(field.value ?? [])].map(k => labelOf(cfg?.[k]) || k).concat(custom(field.custom)) : [];

  const groups = [];
  const push = (label, values, icon) => { if (values.length) groups.push({ label, value: list(values), icon }); };

  // Sensi
  const senses = sys.attributes?.senses ?? {};
  const sUnit = L(DND().movementUnits?.[senses.units]?.abbreviation) || senses.units || "";
  const senseList = Object.entries(senses.ranges ?? {}).filter(([, v]) => Number(v) > 0)
    .map(([k, v]) => `${labelOf(DND().senses?.[k]) || k} ${v} ${sUnit}`.trim()).concat(custom(senses.special));
  push("FVEE.Sheet.Senses", senseList, "fa-solid fa-eye");

  // Lingue (etichette già preparate da dnd5e)
  const lang = t.languages?.labels;
  push("FVEE.Sheet.Languages", lang ? [...(lang.languages ?? []), ...(lang.ranged ?? [])] : [], "fa-solid fa-language");

  push("FVEE.Sheet.Resistances", fromSet(t.dr, DND().damageTypes), "fa-solid fa-shield-halved");
  push("FVEE.Sheet.Immunities", fromSet(t.di, DND().damageTypes), "fa-solid fa-shield");
  push("FVEE.Sheet.Vulnerabilities", fromSet(t.dv, DND().damageTypes), "fa-solid fa-heart-crack");
  push("FVEE.Sheet.ConditionImmunities", fromSet(t.ci, DND().conditionTypes), "fa-solid fa-ban");

  if (actor.type === "character") {
    push("FVEE.Sheet.ArmorProf", [...(t.armorProf?.value ?? [])].map(k => keyLabel(k, "armor")).concat(custom(t.armorProf?.custom)), "fa-solid fa-vest");
    push("FVEE.Sheet.WeaponProf", [...(t.weaponProf?.value ?? [])].map(k => keyLabel(k, "weapon")).concat(custom(t.weaponProf?.custom)), "fa-solid fa-khanda");
    const tools = Object.entries(sys.tools ?? {}).filter(([, v]) => (v?.value ?? 0) > 0).map(([k]) => keyLabel(k, "tool"));
    push("FVEE.Sheet.ToolProf", tools, "fa-solid fa-screwdriver-wrench");
  }
  return groups;
}

/** Voce generica di oggetto per privilegi/inventario. */
async function itemEntry(item, actor, withDescription) {
  const acts = (item.system.activities?.contents ?? [...(item.system.activities ?? [])]).filter(a => a.canUse);
  const first = acts[0];
  return {
    itemId: item.id,
    name: item.name,
    img: item.img,
    uses: usesOf(item, null) ?? (first ? usesOf(item, first) : null),
    canUse: acts.length > 0,
    activation: first ? getActivationType(first) : null,
    description: withDescription ? await enrich(item.system.description?.value, actor, item) : ""
  };
}

/** Privilegi, talenti, tratti di specie/background, classi. */
export async function getFeatures(actor, withDescription) {
  const buckets = { class: [], origin: [], feat: [] };
  for (const item of actor.items) {
    let key = null;
    if (["class", "subclass"].includes(item.type)) key = "class";
    else if (["race", "background"].includes(item.type)) key = "origin";
    else if (item.type === "feat") key = "feat";
    if (!key) continue;
    const entry = await itemEntry(item, actor, withDescription);
    if (item.type === "class") entry.name = `${item.name} ${item.system.levels ?? ""}`.trim();
    buckets[key].push(entry);
  }
  const sort = arr => arr.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  return [
    { key: "class", label: "FVEE.Sheet.FeatClasses", entries: sort(buckets.class) },
    { key: "origin", label: "FVEE.Sheet.FeatOrigin", entries: sort(buckets.origin) },
    { key: "feat", label: "FVEE.Sheet.FeatFeatures", entries: sort(buckets.feat) }
  ].filter(g => g.entries.length);
}

const INVENTORY_TYPES = [
  ["weapon", "FVEE.Sheet.InvWeapons"], ["equipment", "FVEE.Sheet.InvEquipment"], ["consumable", "FVEE.Sheet.InvConsumables"],
  ["tool", "FVEE.Sheet.InvTools"], ["container", "FVEE.Sheet.InvContainers"], ["loot", "FVEE.Sheet.InvLoot"]
];

/** Inventario per categoria + monete, carico e sintonia. */
export async function getInventory(actor, withDescription) {
  const sys = actor.system ?? {};
  const utils = globalThis.dnd5e?.utils;
  const fmtWeight = (n, u) => {
    try { return utils?.formatWeight ? utils.formatWeight(n, u) : `${n} ${u}`; } catch { return `${n} ${u}`; }
  };
  // Ordine (L'Illusionista): «Equipaggiato» in cima, poi i consumabili, poi il resto per tipo
  const loose = actor.items.filter(i => INVENTORY_TYPES.some(([t]) => t === i.type) && !i.system.container);
  const isEquipped = i => !!i.system.equipped && "equipped" in i.system && i.type !== "consumable" && i.type !== "loot";
  const buckets = [
    ["equipped", "FVEE.Sheet.InvEquipped", loose.filter(isEquipped)],
    ["consumable", "FVEE.Sheet.InvConsumables", loose.filter(i => i.type === "consumable")],
    ...INVENTORY_TYPES.filter(([t]) => t !== "consumable").map(([t, label]) => [t, label, loose.filter(i => i.type === t && !isEquipped(i))])
  ];
  const groups = [];
  for (const [type, label, items] of buckets) {
    if (!items.length) continue;
    const entries = [];
    for (const item of items) {
      const e = await itemEntry(item, actor, withDescription);
      const s = item.system;
      const qty = Number(s.quantity ?? 1);
      const w = Number(s.weight?.value ?? s.weight ?? 0);
      Object.assign(e, {
        quantity: qty,
        weight: w > 0 ? fmtWeight((w * qty).toNearest(0.1), s.weight?.units ?? "lb") : "",
        equippable: "equipped" in s && item.type !== "consumable" && item.type !== "loot",
        equipped: !!s.equipped,
        attuned: !!s.attuned,
        needsAttunement: !!s.attunement
      });
      entries.push(e);
    }
    entries.sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
    groups.push({ key: type, label, entries });
  }

  const currency = Object.entries(DND().currencies ?? {}).map(([k, cfg]) => ({
    key: k, label: L(cfg.label), abbr: L(cfg.abbreviation), value: sys.currency?.[k] ?? 0
  }));
  const enc = sys.attributes?.encumbrance;
  let units = "lb";
  try { units = utils?.defaultUnits?.("weight") ?? "lb"; } catch { /* default */ }
  const encumbrance = (enc && Number.isFinite(enc.max) && enc.max > 0)
    ? { value: fmtWeight(enc.value, units), max: fmtWeight(enc.max, units), pct: Math.round(enc.pct ?? 0),
        state: (enc.pct ?? 0) >= 100 ? "danger" : ((enc.pct ?? 0) >= (enc.stops?.encumbered ?? 101) ? "warn" : "ok") }
    : null;
  const att = sys.attributes?.attunement;
  const attunement = (att && att.max) ? { value: att.value ?? 0, max: att.max } : null;
  return { groups, currency, encumbrance, attunement };
}

/** Caratteristica da incantatore, CD e bonus d'attacco. */
export function getSpellcasting(actor) {
  const s = actor.system.attributes?.spell;
  const key = actor.system.attributes?.spellcasting;
  if (!s || (!key && actor.type === "character")) return null;
  return { ability: key ? abilityLabel(key) : "—", abilityAbbr: key ? abilityAbbr(key) : "—", dc: s.dc ?? "—", attack: signed(s.attack ?? 0) };
}

/** Incantesimi conosciuti ma non preparati (solo livello Completo). */
export function getUnpreparedSpells(actor) {
  if (actor.type !== "character") return [];
  return actor.items.filter(i => i.type === "spell" && Number(i.system.level) > 0
      && !((i.system.prepared ?? 0) >= 1) && canPrepareSpell(i))
    .map(i => ({ itemId: i.id, name: i.name, img: i.img, level: i.system.level,
      levelLabel: game.i18n.format("FVEE.Sheet.SpellLevel", { level: i.system.level }) }))
    .sort((a, b) => (a.level - b.level) || a.name.localeCompare(b.name, game.i18n.lang));
}

/** Effetti attivi (anche quelli portati dagli oggetti). */
export function getEffects(actor) {
  const out = [];
  for (const effect of actor.allApplicableEffects?.() ?? []) {
    out.push({
      uuid: effect.uuid,
      name: effect.name,
      img: effect.img,
      disabled: !!effect.disabled,
      suppressed: !!effect.isSuppressed,
      source: effect.parent?.documentName === "Item" ? effect.parent.name : "",
      duration: effect.duration?.label ?? "",
      temporary: !!effect.isTemporary
    });
  }
  return out.sort((a, b) => (a.disabled - b.disabled) || a.name.localeCompare(b.name, game.i18n.lang));
}

/** Biografia e tratti di personalità. */
export async function getBiography(actor) {
  const d = actor.system.details ?? {};
  const fields = actor.type === "character"
    ? [["trait", "FVEE.Sheet.PersonalityTraits"], ["ideal", "FVEE.Sheet.Ideals"], ["bond", "FVEE.Sheet.Bonds"],
       ["flaw", "FVEE.Sheet.Flaws"], ["appearance", "FVEE.Sheet.Appearance"]]
    : [];
  const personality = fields.filter(([k]) => d[k]).map(([k, label]) => ({ label, value: d[k] }));
  const bio = await enrich(d.biography?.value, actor);
  return (personality.length || bio) ? { personality, bio } : null;
}

/** Tipi di oggetto "fisici" (stanno nell'inventario, hanno quantità). */
export const PHYSICAL_TYPES = new Set(["weapon", "equipment", "consumable", "tool", "container", "loot"]);

/**
 * Dettaglio di UN oggetto/privilegio/incantesimo, per il riquadro "Cosa fa?".
 * La descrizione viene arricchita solo qui, quando il giocatore la apre (scheda più veloce).
 */
export async function getItemDetail(actor, itemId) {
  const item = actor.items.get(itemId);
  if (!item) return null;
  return describeItem(item, actor);
}

/** Riassunto di un oggetto/incantesimo qualsiasi (anche da compendio, senza attore). */
export async function describeItem(item, actor = item.actor ?? null) {
  const s = item.system;
  const acts = (s.activities?.contents ?? [...(s.activities ?? [])]).filter(a => a.canUse);
  const first = acts[0];
  const lab = first?.labels ?? {};

  const subtitle = [
    L(CONFIG.Item.typeLabels?.[item.type]),
    item.type === "spell" ? (item.labels?.level ?? "") : "",
    item.type === "spell" ? (item.labels?.school ?? "") : "",
    s.requirements ?? ""
  ].filter(Boolean).join(" · ");

  const facts = [];
  const fact = (icon, label, value) => { if (value !== undefined && value !== null && value !== "") facts.push({ icon, label, value }); };
  fact("fa-solid fa-hourglass-half", "FVEE.Detail.Activation", lab.activation);
  fact("fa-solid fa-ruler", "FVEE.Detail.Range", lab.range);
  fact("fa-solid fa-bullseye", "FVEE.Detail.Target", lab.target);
  fact("fa-solid fa-clock", "FVEE.Detail.Duration", lab.concentrationDuration || lab.duration);
  fact("fa-solid fa-crosshairs", "FVEE.Sheet.ToHit", actor ? lab.toHit : "");   // senza personaggio sarebbe sempre «+0»
  // v0.93.0: senza un personaggio la CD non ha senso (veniva «DC 8»): solo la caratteristica del tiro salvezza
  const saves = actor ? [] : [...(first?.save?.ability ?? [])];
  fact("fa-solid fa-shield-halved", "FVEE.Sheet.Save", saves.length ? saves.map(abilityLabel).join(" / ") : lab.save);
  fact("fa-solid fa-burst", "FVEE.Sheet.Damage", first ? damageText(first) : "");
  const uses = usesOf(item, null) ?? (first ? usesOf(item, first) : null);
  if (uses) fact("fa-solid fa-battery-half", "FVEE.Sheet.UsesLeft", `${uses.value} / ${uses.max}`);

  if (item.type === "spell") {
    fact("fa-solid fa-hand-sparkles", "FVEE.Detail.Components", item.labels?.components?.vsm ?? "");
    const tags = [s.properties?.has?.("concentration") ? L("FVEE.Detail.Concentration") : "",
      s.properties?.has?.("ritual") ? L("FVEE.Detail.Ritual") : ""].filter(Boolean).join(" · ");
    fact("fa-solid fa-tag", "FVEE.Detail.Tags", tags);
  }
  const description = await enrich(s.description?.value, actor ?? item, item);
  return {
    uuid: item.uuid,
    itemId: item.id,
    name: item.name,
    img: item.img,
    subtitle,
    facts,
    activation: first ? getActivationType(first) : null,
    canUse: acts.length > 0,
    isSpell: item.type === "spell",
    // v0.55.0: «Togli dalla preparazione» sta qui (non più come icona accanto a «Lancia»)
    canUnprepare: item.type === "spell" && actor?.type === "character" && Number(item.system.level) > 0 && canPrepareSpell(item) && Number(item.system.prepared) === 1,
    equippable: "equipped" in s && !["consumable", "loot", "spell", "feat"].includes(item.type),
    equipped: !!s.equipped,
    // Passo 1: quantità (solo oggetti fisici) e rimozione
    hasQuantity: PHYSICAL_TYPES.has(item.type) && ("quantity" in s),
    quantity: Number(s.quantity ?? 1),
    description
  };
}

/** Monete del personaggio (passo 3). */
export function getCurrency(actor) {
  return Object.entries(DND().currencies ?? {}).map(([k, cfg]) => ({
    key: k, label: L(cfg.label), abbr: L(cfg.abbreviation), value: actor.system.currency?.[k] ?? 0
  }));
}

/**
 * Valori modificabili a mano (passo 4). Si leggono dai dati SALVATI (_source), non da quelli calcolati,
 * così bonus di oggetti/effetti non vengono "congelati" nel personaggio.
 * Esclusi di proposito: CA (calcolata dall'armatura) e livello (si cambia con il Level up guidato).
 */
export function getEditableFields(actor) {
  const src = actor._source.system ?? {};
  const isChar = actor.type === "character";
  const num = (path, label, value, opts = {}) => ({ path, label, value: value ?? "", min: 0, step: 1, ...opts });
  const hp = src.attributes?.hp ?? {};
  const groups = [{
    key: "hp", label: "FVEE.Sheet.HitPoints", icon: "fa-solid fa-heart",
    fields: [
      num("system.attributes.hp.value", "FVEE.Edit.HpCurrent", hp.value),
      num("system.attributes.hp.temp", "FVEE.Edit.HpTemp", hp.temp),
      isChar
        ? num("system.attributes.hp.max", "FVEE.Edit.HpMaxOverride", hp.max, { nullable: true, hint: "FVEE.Edit.HpMaxHint",
            placeholder: String(actor.system.attributes?.hp?.max ?? "") })
        : num("system.attributes.hp.max", "FVEE.Edit.HpMax", hp.max)
    ]
  }, {
    key: "abilities", label: "FVEE.Sheet.Abilities", icon: "fa-solid fa-dumbbell", grid: true,
    fields: Object.entries(DND().abilities ?? {}).filter(([k]) => src.abilities?.[k])
      .map(([k]) => num(`system.abilities.${k}.value`, abilityLabel(k), src.abilities[k].value, { min: 1, max: 30 }))
  }, {
    key: "other", label: "FVEE.Edit.Other", icon: "fa-solid fa-sliders",
    fields: [
      num("system.attributes.movement.walk", "FVEE.Sheet.Speed", src.attributes?.movement?.walk, { nullable: true }),
      isChar ? num("system.details.xp.value", "FVEE.Sheet.XP", src.details?.xp?.value) : null
    ].filter(Boolean)
  }];
  return groups;
}

/* ---------------------------------------------------------------------------
   Schermo del Master (Fase 2): riga riassuntiva di un personaggio del gruppo
   --------------------------------------------------------------------------- */

/** Personaggi del gruppo: PG del mondo con almeno un giocatore proprietario. */
export function getPartyActors() {
  return game.actors.filter(a => a.type === "character" && a.hasPlayerOwner)
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
}

/** Tutti i dati dello schermo per un PG, già pronti da mostrare. */
export function getPartyMember(actor) {
  const v = getVitals(actor);
  const d = getDetails(actor);
  const abilities = getAbilities(actor);
  const save = k => abilities.find(a => a.key === k);
  const sc = getSpellcasting(actor);
  const slots = getSpells(actor)?.slots ?? [];
  const traits = getTraits(actor);
  const trait = key => traits.find(t => t.label === key)?.value ?? "";
  const owner = game.users.find(u => !u.isGM && u.character?.id === actor.id)
    ?? game.users.find(u => !u.isGM && actor.testUserPermission(u, "OWNER"));
  return {
    id: actor.id,
    uuid: actor.uuid,
    name: actor.name,
    img: actor.img,
    subtitle: v.subtitle,
    player: owner ? { name: owner.name, color: owner.color?.css ?? String(owner.color ?? ""), active: owner.active } : null,
    hp: v.hp,
    ac: v.ac,
    speed: v.speed,
    passives: Object.fromEntries(["prc", "ins", "inv"].map(k => [k, actor.system.skills?.[k]?.passive ?? "—"])),
    spellDc: sc?.dc ?? null,
    slots: slots.map(s => ({ label: s.label, short: s.level ? `${s.level}°` : "P", value: s.value, max: s.max,
      pips: Array.from({ length: Math.min(Number(s.max) || 0, 9) }, (_, i) => ({ on: i < (Number(s.value) || 0) })) })),
    saves: ["str", "dex", "con", "int", "wis", "cha"].map(k => save(k)).filter(Boolean)
      .map(a => ({ abbr: a.abbr, value: a.save, prof: a.saveProficient })),
    conditions: v.conditions,
    concentrating: v.concentrating,
    exhaustion: d.exhaustion,
    inspiration: !!d.inspiration,
    death: v.death,
    senses: trait("FVEE.Sheet.Senses"),
    languages: trait("FVEE.Sheet.Languages")
  };
}

/** Riassunto di una creatura (statblock compatto) per lo schermo del Master. */
export async function describeActor(actor) {
  const v = getVitals(actor);
  const d = getDetails(actor);
  const facts = [];
  const fact = (icon, label, value) => { if (value !== undefined && value !== null && value !== "") facts.push({ icon, label, value }); };
  fact("fa-solid fa-shield", "FVEE.GM.AC", v.ac);
  fact("fa-solid fa-heart", "FVEE.GM.HP", actor.system.attributes?.hp?.formula
    ? `${v.hp.max} (${actor.system.attributes.hp.formula})` : v.hp.max);
  const speeds = [`${v.speed.value} ${v.speed.unit}`, ...v.speed.others.map(o => `${o.label} ${o.value} ${o.unit}`)];
  fact("fa-solid fa-person-running", "FVEE.GM.Speed", speeds.join(", "));
  if (actor.type === "npc") fact("fa-solid fa-skull", "FVEE.Sheet.CRLabel", d.cr);
  fact("fa-solid fa-dragon", "FVEE.Sheet.CreatureType", d.creatureType);
  for (const t of getTraits(actor)) fact(t.icon, t.label, t.value);
  const abilities = getAbilities(actor).map(a => ({ abbr: a.abbr, score: a.score, mod: a.mod }));
  const features = [];
  for (const item of actor.items) {
    if (!["feat", "weapon"].includes(item.type) && !(item.type === "spell" && actor.type === "npc")) continue;
    features.push({ name: item.name, img: item.img, type: item.type, uuid: item.uuid,
      text: await enrich(item.system.description?.value, actor, item) });
  }
  const order = { weapon: 0, feat: 1, spell: 2 };
  features.sort((a, b) => order[a.type] - order[b.type]);
  return {
    uuid: actor.uuid, name: actor.name, img: actor.img,
    subtitle: [v.subtitle, d.size, d.alignment].filter(Boolean).join(" · "),
    facts, abilities, features,
    description: await enrich(actor.system.details?.biography?.value ?? "", actor)
  };
}

/** Riassunto di una voce del diario (prime pagine di testo). */
export async function describeJournal(entry) {
  // solo le pagine che chi legge può vedere (i giocatori non vedono le pagine riservate al Master)
  const pages = (entry.pages?.contents ?? []).filter(p => p.type === "text" && (game.user.isGM || (p.testUserPermission?.(game.user, "OBSERVER") ?? true)))
    .sort((a, b) => a.sort - b.sort).slice(0, 3);
  const parts = [];
  for (const p of pages) parts.push(`<h4>${foundry.utils.escapeHTML(p.name)}</h4>${await enrich(p.text?.content ?? "", null)}`);
  return { uuid: entry.uuid, name: entry.name, img: "icons/svg/book.svg", subtitle: L("DOCUMENT.JournalEntry"), facts: [], description: parts.join("") };
}

/** v0.93.0 — Testo di una pagina: testo semplice, regola, classe, oppure elenco di incantesimi. */
export function pageHtml(p) {
  const list = p.type === "spells" ? [...(p.system?.spells ?? [])].map(u => `<li>@UUID[${u}]</li>`).join("") : "";
  return [p.text?.content || p.system?.description?.value || "", list && `<ul>${list}</ul>`].filter(Boolean).join("");
}
/** v0.93.0 — Riassunto di una sola pagina di diario; null se chi legge non può vederla. */
export async function describePage(p) {
  if (!game.user.isGM && !(p.testUserPermission?.(game.user, "OBSERVER") ?? true)) return null;
  return { uuid: p.uuid, name: p.name, img: p.type === "image" ? "" : "icons/svg/book.svg", subtitle: p.parent?.name === p.name ? "" : p.parent?.name ?? "", facts: [], description: await enrich(pageHtml(p), p) };
}
