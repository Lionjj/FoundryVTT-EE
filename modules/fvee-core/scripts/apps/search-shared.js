/**
 * v0.87.0 — Parti della ricerca dei giocatori che servono anche alla Scheda (modulo «fvee-sheet»):
 * la ricerca è accesa? aggiungi un oggetto al personaggio. La finestra di ricerca è nel modulo «fvee-search».
 */
import { MODULE_ID } from "../constants.js";
import { allowedKinds } from "./gm-search.js";

/** Tipi che si possono aggiungere direttamente (classi, sottoclassi, specie e background passano dagli avanzamenti di dnd5e). */
export const ADDABLE = new Set(["spell", "feat", "weapon", "equipment", "consumable", "tool", "container", "loot"]);

/** Il giocatore ha acceso la ricerca e il Master gli permette almeno una categoria? */
export function playerSearchOn() {
  try { return !!game.settings.get(MODULE_ID, "playerSearch") && allowedKinds().length > 0; } catch { return false; }
}

/** Aggiunge un oggetto (copia dal compendio o dal mondo) al personaggio; niente doppioni di incantesimi e privilegi. */
export async function addToActor(actor, doc) {
  if (!actor?.isOwner || doc?.documentName !== "Item" || !ADDABLE.has(doc.type)) return false;
  if (["spell", "feat"].includes(doc.type) && actor.items.some(i => i.type === doc.type && i.name === doc.name)) {
    ui.notifications.info(game.i18n.format("FVEE.Edit.AlreadyHas", { name: doc.name }));
    return false;
  }
  const data = doc.toObject();
  delete data._id;
  data._stats ??= {};
  data._stats.compendiumSource = doc.uuid;
  const stack = ["consumable", "loot"].includes(data.type) && actor.items.find(i => i.type === data.type && i.name === data.name);
  if (stack) await stack.update({ "system.quantity": (Number(stack.system.quantity) || 0) + 1 });
  else {
    if (data.system?.equipped !== undefined) data.system.equipped = false;
    await actor.createEmbeddedDocuments("Item", [data]);
  }
  ui.notifications.info(game.i18n.format("FVEE.Edit.AddedOne", { name: doc.name }));
  return true;
}

