/** Costanti e funzioni comuni della scheda, divise da accessible-sheet.js in v0.88.0. */
import { levelInfo, classesOf, levelUp, changeLevel } from "../../rules/level-up.js";
import { playerSearchOn, addToActor } from "../../../../fvee-core/scripts/apps/search-shared.js";
import { API, callApi } from "../../../../fvee-core/scripts/api.js";
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../../constants.js";
import { FveeApplication } from "../../../../fvee-core/scripts/apps/base-app.js";
import { ClientProfile } from "../../../../fvee-core/scripts/client-profile.js";
import { ThemeManager } from "../../../../fvee-core/scripts/themes.js";
import { CompactMode } from "../../../../fvee-core/scripts/ui/compact-mode.js";
import {
  isCompatible, getVitals, getAbilities, getSkills, getActionGroups, getResources, getSpells,
  getDetails, getPassives, getTraits, getFeatures, getInventory, getSpellcasting, getUnpreparedSpells,
  getEffects, getBiography, getIdentity, getItemDetail, PHYSICAL_TYPES, getCurrency, getEditableFields
} from "../../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { Economy, getEconomy, combatantOf, blockReason, attackChain } from "../../../../fvee-core/scripts/rules/economy.js";
import { Concentration, getConcentration } from "../../../../fvee-core/scripts/rules/concentration.js";
import { playerTargets, toggleTarget } from "../../../../fvee-core/scripts/rules/targets.js";
import { coverOf, coverChoices, setCover, isCoverEffect } from "../../../../fvee-core/scripts/rules/cover.js";
import { recentRolls } from "../../../../fvee-core/scripts/rules/roll-feed.js";
import { getReady, canRelease, requestReady, holdSpell } from "../../../../fvee-core/scripts/rules/ready-action.js";
export const INSP_FX = {
  monk: { anim: "ki", icons: [] },
  wizard: { anim: "orbit", icons: ["fa-solid fa-star", "fa-solid fa-star", "fa-solid fa-star"] },
  sorcerer: { anim: "rise", icons: ["fa-solid fa-fire", "fa-solid fa-fire", "fa-solid fa-fire"] },
  cleric: { anim: "ray", icons: [] }, paladin: { anim: "ray", icons: [] },
  fighter: { anim: "slash", icons: [] }, barbarian: { anim: "slash", icons: [] },
  rogue: { anim: "wink", icons: ["fa-solid fa-star"] },
  druid: { anim: "orbit", icons: ["fa-solid fa-leaf", "fa-solid fa-leaf", "fa-solid fa-leaf"] },
  ranger: { anim: "orbit", icons: ["fa-solid fa-leaf", "fa-solid fa-leaf", "fa-solid fa-leaf"] },
  bard: { anim: "rise", icons: ["fa-solid fa-music", "fa-solid fa-music", "fa-solid fa-music"] },
  warlock: { anim: "eye", icons: ["fa-solid fa-eye"] },
  artificer: { anim: "spin", icons: ["fa-solid fa-gear"] }
};
export function inspirationFx(actor, mode) {
  const classes = Object.values(actor?.classes ?? {});
  const top = classes.sort((a, b) => (b.system?.levels ?? 0) - (a.system?.levels ?? 0))[0];
  const id = top?.identifier ?? top?.system?.identifier ?? "";
  const fx = INSP_FX[id] ?? { anim: "wink", icons: ["fa-solid fa-star"] };
  return { anim: fx.anim, icons: fx.icons, loop: mode === "loop" };
}

const BREATH_PAUSE = 10000;
/**
 * Ispirazione «Va e viene lentamente», a respiri (v0.95.0, Il Golem di Ferro): un giro completo dell'animazione della classe,
 * poi una pausa con la sola stella accesa. Un'animazione CSS senza fine terrebbe sempre al lavoro la scheda grafica.
 * Il giro finisce sempre da solo; se la scheda si ridisegna durante la pausa, la pausa continua.
 */
export function breatheInspiration(app) {
  clearTimeout(app._fveeBreath);
  const fx = app.element?.querySelector(".fvee-inspfx.is-loop");
  if (!fx) return;
  const rest = ms => { fx.classList.add("is-still"); app._fveeBreath = setTimeout(turn, ms); };
  const turn = async () => {
    if (!fx.isConnected) return;
    if (document.hidden || !app.element.querySelector(".fvee-hero__portrait-wrap")?.getClientRects().length) return rest(BREATH_PAUSE);
    fx.classList.remove("is-still");
    app._fveeBreathEnd = Date.now() + 6000;
    await Promise.allSettled(fx.getAnimations({ subtree: true }).map(a => a.finished));
    if (!fx.isConnected) return;
    app._fveeBreathEnd = Date.now();
    rest(BREATH_PAUSE);
  };
  const left = (app._fveeBreathEnd ?? 0) + BREATH_PAUSE - Date.now();
  if (left > 0) rest(Math.min(left, BREATH_PAUSE)); else turn();
}

export const { HandlebarsApplicationMixin } = foundry.applications.api;
export const { ActorSheetV2 } = foundry.applications.sheets;

/** Sezioni richiudibili e stato iniziale. */
/**
 * Sezioni della scheda a tendina (chiave «scheda.sezione»). Di partenza tutto aperto, tranne in Combattimento
 * dove «Risorse» parte chiusa (con l'anteprima degli usi). «Il tuo turno» ed «Effetti attivi» aperti (scelta dell'utente).
 */
export const SECTION_CLOSED_BY_DEFAULT = new Set(["combat.resources", "spells.unprepared"]);
/** Indice «Vai a» solo se la scheda ha almeno tante sezioni. */
export const JUMP_MIN = 3;

/** Forme dell'economia d'azione: cerchio = Azione, triangolo = Bonus, rombo = Reazione. */
export const SHAPES = {
  action: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z",
  bonus: "M12 3l10 18H2z",
  reaction: "M12 2l10 10-10 10L2 12z",
  other: "M12 2l2.9 6.9L22 9.3l-5.5 4.8L18.2 22L12 18.3L5.8 22l1.7-7.9L2 9.3l7.1-.4z"
};

/** Larghezza scalata in base alla preferenza di ingrandimento, mai oltre lo schermo. */
export function scaledWidth(base, view = window) {
  return Math.min(Math.round(base * ClientProfile.scale()), Math.max(320, view.innerWidth - 32));
}

/** Altezza fissa (le schede scorrono all'interno): niente finestra che "salta" cambiando tab. */
export function sheetHeight(view = window) {
  return Math.max(420, Math.min(view.innerHeight - 48, Math.round(860 * ClientProfile.scale())));
}

/* ---------------- Ricerca oggetti (compendi + oggetti del mondo) ---------------- */

/**
 * Indici leggeri (nome, icona, tipo…) per il pannello «Aggiungi», uno per genere; creati una volta.
 *  - item: oggetti fisici · spell: incantesimi (livello, scuola) · feat: privilegi e talenti
 */
export const ADD_KINDS = {
  item: { types: PHYSICAL_TYPES, fields: ["type"] },
  spell: { types: new Set(["spell"]), fields: ["type", "system.level", "system.school"] },
  feat: { types: new Set(["feat"]), fields: ["type", "system.type.value"] }
};
export const INDEX = new Map();
export const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function itemIndex(kind = "item") {
  if (INDEX.has(kind)) return INDEX.get(kind);
  const { types, fields } = ADD_KINDS[kind] ?? ADD_KINDS.item;
  const out = [];
  const typeLabel = t => game.i18n.localize(CONFIG.Item.typeLabels?.[t] ?? t);
  const extra = e => kind === "spell" ? { level: Number(foundry.utils.getProperty(e, "system.level")) || 0,
    school: CONFIG.DND5E.spellSchools?.[foundry.utils.getProperty(e, "system.school")]?.label ?? "" } : {};
  for (const item of game.items ?? []) {
    if (!types.has(item.type) || !item.visible) continue;
    out.push({ uuid: item.uuid, name: item.name, img: item.img, type: item.type, typeLabel: typeLabel(item.type),
      source: game.i18n.localize("FVEE.Edit.WorldItems"), rank: 0, key: norm(item.name), ...extra(item) });
  }
  let modern = true;
  try { modern = game.settings.get("dnd5e", "rulesVersion") !== "legacy"; } catch { /* moderno */ }
  for (const pack of game.packs) {
    if (pack.documentName !== "Item" || !pack.visible) continue;
    const index = await pack.getIndex({ fields });
    const is2024 = /24$/.test(pack.metadata.name);
    for (const e of index) {
      if (!types.has(e.type)) continue;
      out.push({ uuid: e.uuid, name: e.name, img: e.img, type: e.type, typeLabel: typeLabel(e.type),
        source: pack.metadata.label, rank: (is2024 === modern) ? 1 : 2, key: norm(e.name), ...extra(e) });
    }
  }
  INDEX.set(kind, out);
  return out;
}
Hooks.on("createItem", item => { if (!item.parent) INDEX.clear(); });

/** Liste di incantesimi delle classi (e sottoclassi) dell'attore, come le usa dnd5e (registry.spellLists). */
export function classListIds(actor) {
  const ids = new Set();
  for (const [id, cls] of Object.entries(actor?.spellcastingClasses ?? {})) {
    ids.add(`class:${id}`);
    const sub = cls.subclass?.identifier;
    if (sub) ids.add(`subclass:${sub}`);
  }
  return ids;
}
export function inClassList(uuid, ids) {
  if (!ids.size) return false;
  for (const l of globalThis.dnd5e?.registry?.spellLists?.forSpell?.(uuid) ?? []) {
    const m = l.metadata ?? {};
    if (ids.has(`${m.type}:${m.identifier}`)) return true;
  }
  return false;
}

/**
 * Cerca per parole (ordine libero, senza accenti): prima chi inizia con la ricerca, poi le regole del mondo.
 * Incantesimi: filtro per livello e «solo la lista della mia classe»; con un filtro attivo basta anche nessuna parola.
 */
export async function searchItems(query, { kind = "item", level = null, classOnly = false, actor = null, limit = 40 } = {}) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const all = await itemIndex(kind);
  const first = words[0] ?? "";
  const ids = kind === "spell" ? classListIds(actor) : new Set();
  return all.filter(e => words.every(w => e.key.includes(w))
      && (level === null || e.level === level)
      && (!classOnly || inClassList(e.uuid, ids)))
    .map(e => (kind === "spell" ? { ...e, mine: inClassList(e.uuid, ids) } : e))
    .sort((a, b) => (Number(!!b.mine) - Number(!!a.mine))
      || (Number(!a.key.startsWith(first)) - Number(!b.key.startsWith(first)))
      || (a.rank - b.rank) || a.name.localeCompare(b.name, game.i18n.lang))
    .slice(0, limit);
}

/* ==========================================================================
   Logica condivisa
   ========================================================================== */
