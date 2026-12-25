/**
 * v0.87.0 — Dal vecchio nome «dnd-foundryvtt-ee» (fino alla 0.86 conteneva tutto) al Core «fvee-core».
 * Niente si perde e niente si cancella: si copia solo ciò che manca sotto il nuovo nome.
 * - Preferenze di questo dispositivo e tasti scelti: copiati subito all'avvio (prima di essere letti).
 * - Impostazioni del mondo e segni sui documenti (attori, scene e token, combattimenti e combattenti, utenti, oggetti):
 *   li copia il Master attivo, una volta per mondo.
 */
import { MODULE_ID, LEGACY_ID } from "./constants.js";

const OLD = `${LEGACY_ID}.`, NEW = `${MODULE_ID}.`;

/** Preferenze del dispositivo (localStorage) e tasti scelti: chiamare in init, prima di registrare le impostazioni. */
export function migrateClientEarly(storage = globalThis.localStorage) {
  if (!storage) return 0;
  let n = 0;
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (!k?.startsWith(OLD)) continue;
    const nk = NEW + k.slice(OLD.length);
    if (storage.getItem(nk) === null) { storage.setItem(nk, storage.getItem(k)); n++; }
  }
  try {
    const raw = storage.getItem("core.keybindings");
    if (raw) {
      const kb = JSON.parse(raw);
      let changed = false;
      for (const [action, binds] of Object.entries(kb)) {
        if (!action.startsWith(OLD)) continue;
        const na = NEW + action.slice(OLD.length);
        if (!(na in kb)) { kb[na] = binds; changed = true; }
      }
      if (changed) storage.setItem("core.keybindings", JSON.stringify(kb));
    }
  } catch { /* tasti illeggibili: restano quelli di base */ }
  return n;
}

/** Segni del vecchio nome che mancano sotto il nuovo: {_id, flags.fvee-core: {...}} oppure null. */
export function flagPatch(doc) {
  const old = doc?.flags?.[LEGACY_ID];
  if (!old || typeof old !== "object") return null;
  const now = doc.flags?.[MODULE_ID] ?? {};
  const add = Object.fromEntries(Object.entries(old).filter(([k]) => now[k] === undefined));
  return Object.keys(add).length ? { _id: doc.id, [`flags.${MODULE_ID}`]: add } : null;
}

const EMBEDDED = { Scene: ["tokens"], Combat: ["combatants"], Actor: ["items"] };

/** Il Master attivo copia una volta impostazioni del mondo e segni. */
export async function migrateWorld() {
  if (!game.user?.isActiveGM || game.settings.get(MODULE_ID, "legacyMigrated")) return;
  // impostazioni del mondo
  const world = game.settings.storage.get("world");
  for (const [id, cfg] of game.settings.settings) {
    if (cfg.namespace !== MODULE_ID || cfg.scope !== "world" || id.endsWith(".legacyMigrated")) continue;
    const key = id.slice(NEW.length);
    if (world.getSetting(id)) continue;
    const old = world.getSetting(OLD + key);
    if (!old) continue;
    let value = old._source?.value;
    try { value = JSON.parse(value); } catch { /* già un valore */ }
    await game.settings.set(MODULE_ID, key, value);
  }
  // segni sui documenti
  for (const coll of [game.actors, game.scenes, game.combats, game.users, game.items]) {
    if (!coll) continue;
    const top = coll.map(flagPatch).filter(Boolean);
    if (top.length) await coll.documentClass.updateDocuments(top);
    for (const doc of coll) {
      for (const name of EMBEDDED[doc.documentName] ?? []) {
        const emb = doc[name]; if (!emb?.size) continue;
        const patches = emb.map(flagPatch).filter(Boolean);
        if (patches.length) await doc.updateEmbeddedDocuments(emb.documentClass.documentName, patches);
      }
    }
  }
  await game.settings.set(MODULE_ID, "legacyMigrated", true);
  console.log(`${MODULE_ID} | dati copiati da ${LEGACY_ID}`);
}
