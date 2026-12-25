/**
 * Preferenze dello schermo del Master su questo dispositivo (impostazione client «gmPrefs»):
 * partyOpen {actorId: bool}, rulesOpen {sectionId: bool}, recentRules [chiavi], recentSearch [testi].
 */
import { MODULE_ID } from "../constants.js";

export function getPrefs() {
  try { return foundry.utils.deepClone(game.settings.get(MODULE_ID, "gmPrefs") ?? {}); } catch (err) { return {}; }
}

export async function patchPrefs(fn) {
  const p = getPrefs();
  fn(p);
  try { await game.settings.set(MODULE_ID, "gmPrefs", p); } catch (err) { console.warn("FVEE | preferenze dello schermo non salvate", err); }
  return p;
}

/** In cima alla lista, senza doppioni, al massimo `max`. */
export function pushRecent(list, value, max) {
  return [value, ...(list ?? []).filter(x => x !== value)].slice(0, max);
}
