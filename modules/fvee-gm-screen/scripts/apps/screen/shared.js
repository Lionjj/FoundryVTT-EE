/** Costanti e funzioni comuni, divise da gm-screen.js in v0.88.0. */
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../../constants.js";
import { ClientProfile } from "../../../../fvee-core/scripts/client-profile.js";
import { API } from "../../../../fvee-core/scripts/api.js";
import { COMBAT_ACTIONS, combatContext, isCombatActor, combatState, noticesFor } from "../gm-combat.js";
import { getPartyActors, getPartyMember } from "../../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { partySummary } from "../gm-party.js";
import { getPrefs, patchPrefs, pushRecent } from "../gm-prefs.js";
import { wireRules, renderSearchStart, renderSecretHistory } from "../gm-general.js";
import { RULES_IT } from "../../../../fvee-core/scripts/data/rules-it.js";
import { SEARCH_KINDS, search, describe, sendToChat, searchIndex } from "../../../../fvee-core/scripts/apps/gm-search.js";
import { DC_TABLE, NAME_STYLES, TREASURE_TIERS, rollChoices, secretGroupRoll, randomNames, rollTreasure } from "../gm-tools.js";
/** Colonna «Tavolo»: la porta il modulo «fvee-table», se è attivo. */
export const TP = () => API.gmTablePanel ?? null;
export const hideRuler = () => TP()?.hideRuler?.();

/** Normalizza per la ricerca: minuscole, senza accenti. */
export const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const RULES = RULES_IT.map(sec => ({ ...sec, entries: sec.entries.map(e => ({ ...e, search: norm(`${sec.title} ${e.title} ${e.text.join(" ")}`) })) }));

export const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
export const COLUMNS = ["party", "rules", "search", "tools"];
/** Modalità dello schermo: colonne mostrate in ciascuna. */
export const MODES = {
  prep: { icon: "fa-solid fa-book-open-reader", cols: COLUMNS },
  combat: { icon: "fa-solid fa-swords", cols: ["combat"] },
  table: { icon: "fa-solid fa-chess-board", cols: ["table"] }
};
/** Pannelli che si possono tenere accanto al combattimento. */
export const ALL_SIDES = ["rules", "search", "tools", "table"];
export const sidesNow = () => ALL_SIDES.filter(id => id !== "table" || TP());
export const modesNow = () => Object.entries(MODES).filter(([id]) => id !== "table" || TP());
export const L = k => game.i18n.localize(k);
/** Tiri segreti di questa sessione (solo memoria, solo il Master): il primo è quello mostrato sopra. */
export const secretHistory = [];
