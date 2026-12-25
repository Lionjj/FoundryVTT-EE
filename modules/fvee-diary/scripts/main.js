/**
 * FoundryVTT-EE · Diario — avvio del modulo.
 * Funziona da solo (anche senza il modulo principale): diario di gruppo «Riassunti», collegamenti con «@»,
 * pagine NPC · Luoghi · Linea del tempo, «La volta scorsa», nota veloce.
 * Con il Core della raccolta (fvee-core) attivo, le preferenze compaiono anche in «Le mie preferenze» e il diario segue
 * alto contrasto, font leggibile e ingrandimento del giocatore.
 */
import { MODULE_ID, LEGACY_ID, HOST_ID, flag } from "./constants.js";
import { Diary } from "./diary.js";
import { MentionLinks } from "./mention-links.js";
import { DiaryIndex } from "./diary-index.js";

/** Preferenze del singolo giocatore (scope "client"). */
export const DIARY_SETTINGS = {
  diarySessionPage: { type: Boolean, default: false },
  diaryQuickNote: { type: Boolean, default: false },
  diaryReadable: { type: Boolean, default: true },
  diaryLinks: { type: Boolean, default: true },
  diaryLastTime: { type: Boolean, default: true },
  diaryCards: { type: Boolean, default: true }
};

function registerSettings() {
  for (const [key, cfg] of Object.entries(DIARY_SETTINGS)) {
    game.settings.register(MODULE_ID, key, {
      name: `FVEE.Settings.${key}.name`, hint: `FVEE.Settings.${key}.hint`,
      scope: "client", config: true, ...cfg,
      onChange: () => {
        ui.journal?.render();
        for (const a of foundry.applications.instances.values()) if (flag(a.document, "diary")) a.render();
      }
    });
  }
  game.settings.register(MODULE_ID, "migrated", { scope: "world", config: false, type: Boolean, default: false });
}

/** Le preferenze già scelte nel modulo principale passano a questo, una volta, su ogni dispositivo. */
async function migrateClient() {
  for (const key of Object.keys(DIARY_SETTINGS)) {
    const old = localStorage.getItem(`${LEGACY_ID}.${key}`);
    if (old === null || localStorage.getItem(`${MODULE_ID}.${key}`) !== null) continue;
    try { await game.settings.set(MODULE_ID, key, JSON.parse(old)); } catch { /* valore illeggibile: resta quello di base */ }
  }
}

/** Il Master copia una volta i segni del diario dal vecchio nome al nuovo (i vecchi restano dove sono). */
export async function migrateWorld() {
  if (!game.user.isActiveGM || game.settings.get(MODULE_ID, "migrated")) return;
  const KEYS = ["diary", "session", "date", "index", "entries"];
  const pick = doc => Object.fromEntries(KEYS.filter(k => doc.flags?.[LEGACY_ID]?.[k] !== undefined && doc.flags?.[MODULE_ID]?.[k] === undefined).map(k => [k, doc.flags[LEGACY_ID][k]]));
  for (const j of game.journal.filter(j => j.flags?.[LEGACY_ID]?.diary)) {
    const own = pick(j);
    if (Object.keys(own).length) await j.update({ [`flags.${MODULE_ID}`]: own });
    const pages = j.pages.map(p => ({ _id: p.id, data: pick(p) })).filter(x => Object.keys(x.data).length)
      .map(x => ({ _id: x._id, [`flags.${MODULE_ID}`]: x.data }));
    if (pages.length) await j.updateEmbeddedDocuments("JournalEntryPage", pages);
  }
  await game.settings.set(MODULE_ID, "migrated", true);
}

Hooks.once("init", () => {
  registerSettings();
  MentionLinks.register();
  DiaryIndex.register();
  Diary.register();
});

Hooks.once("ready", () => {
  migrateClient().catch(err => console.warn(`${MODULE_ID} | preferenze`, err));
  migrateWorld().catch(err => console.warn(`${MODULE_ID} | copia dei dati`, err));
  game.modules.get(MODULE_ID).api = { Diary, settings: Object.keys(DIARY_SETTINGS) };
  // v1.1.0 — con il Core attivo, «Diario» e «Nota veloce» compaiono nel menu del pulsante EE (anche sul telefono)
  const core = game.modules.get(HOST_ID);
  if (core?.active && core.api) Object.assign(core.api, { openDiary: () => Diary.openHome(), diaryQuickNote: () => Diary.quickNote() });
});
