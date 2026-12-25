/**
 * Registrazione impostazioni.
 * REGOLA: tutte le preferenze di accessibilità e semplificazione sono scope "client"
 * (salvate nel browser del singolo utente, mai nel mondo). Cambiarle non tocca
 * nessun altro giocatore né il Master.
 */
import { PlayerSearchPacksApp } from "./apps/player-search-packs.js";
import { MODULE_ID, linkedKeys, SCALE } from "./constants.js";
import { ClientProfile } from "./client-profile.js";
import { THEME_KEYS } from "./themes.js";
import { QuickSettingsApp } from "./apps/quick-settings.js";
import { Menus } from "./ui/menus.js";
import { MapLean } from "./ui/map-lean.js";
import { PowerSaver } from "./power-saver.js";
import { TableSetupApp } from "./apps/table-setup.js";
import { TableClient } from "./table/table-client.js";
import { TableHud } from "./table/table-hud.js";

const { NumberField } = foundry.data.fields;

/** Elenco dichiarativo: chiave → configurazione. Ordine = ordine nel menu di Foundry. */
const CLIENT_SETTINGS = {
  theme: {
    type: String,
    default: "auto",
    choices: {
      auto: "FVEE.Themes.auto",
      none: "FVEE.Themes.none",
      ...Object.fromEntries(THEME_KEYS.map(k => [k, `FVEE.Themes.${k}`]))
    }
  },
  themeWholeUi: { type: Boolean, default: true },
  autoDamage: { type: Boolean, default: true },
  phoneMode: {
    type: String,
    default: "auto",
    choices: { auto: "FVEE.Settings.phoneMode.choices.auto", on: "FVEE.Settings.phoneMode.choices.on", off: "FVEE.Settings.phoneMode.choices.off" }
  },
  reduceGlass: { type: Boolean, default: false },
  batterySaver: {
    type: String,
    default: "auto",
    choices: { auto: "FVEE.Settings.batterySaver.choices.auto", on: "FVEE.Settings.batterySaver.choices.on", off: "FVEE.Settings.batterySaver.choices.off" }
  },
  idleMap: { type: Boolean, default: true },
  simpleRollDialog: { type: Boolean, default: true },
  clearTokenHud: { type: Boolean, default: true },
  mapLean: { type: Boolean, default: true },
  tokenMenu: { type: String, default: "radial", choices: { radial: "FVEE.Settings.tokenMenu.choices.radial", classic: "FVEE.Settings.tokenMenu.choices.classic" } },   // v0.79.0: tasto destro sulla pedina   // v0.78.0: «Mappa essenziale» (chat a pulsante, pallini, scena e pausa discrete)
  organizedMenus: { type: Boolean, default: true },
  inspirationAnim: { type: String, default: "loop", choices: { loop: "FVEE.Settings.inspirationAnim.choices.loop", once: "FVEE.Settings.inspirationAnim.choices.once", off: "FVEE.Settings.inspirationAnim.choices.off" } },   // v0.81.0
  a11yEnabled: { type: Boolean, default: false },
  uiScale: {
    type: new NumberField({ nullable: false, integer: true, min: SCALE.min, max: SCALE.max, step: SCALE.step }),
    default: 100
  },
  highContrast: { type: Boolean, default: false },
  readableFont: { type: Boolean, default: false },
  scaleCoreSheets: { type: Boolean, default: false },
  reduceMotion: { type: Boolean, default: false },
  simplificationLevel: {
    type: String,
    default: "full",
    choices: {
      full: "FVEE.Settings.simplificationLevel.choices.full",
      essential: "FVEE.Settings.simplificationLevel.choices.essential",
      minimal: "FVEE.Settings.simplificationLevel.choices.minimal"
    }
  },
  openAccessibleByDefault: { type: Boolean, default: false },
  radialMenu: { type: Boolean, default: false },
  playerSearch: { type: Boolean, default: true },   // v0.67.0: «Cerca» nella scheda e nel menu a sinistra (preferenza del giocatore)   // v0.64.0: diario «Riassunti» più leggibile in lettura (solo aspetto)   // Fase 7, passo 5 (v0.63.0): «Nota veloce», a scelta del giocatore   // Fase 7, passo 5 (v0.62.0): «Sessione di oggi» nel Diario, a scelta del giocatore   // Fase 7 (v0.58.0): menu rapido ad anello in combattimento, a scelta del giocatore
  showLauncher: { type: Boolean, default: true },
  // v0.71.0: tracker dei turni (ognuno sul suo dispositivo; il Master lo accende per il mondo)
  turnTrackerShow: { type: Boolean, default: true },
  turnTrackerActions: { type: Boolean, default: true },
  turnTrackerEndTurn: { type: Boolean, default: true },
  turnTrackerHp: { type: Boolean, default: true },
  turnTrackerNowNext: { type: Boolean, default: true },
  turnTrackerSound: { type: Boolean, default: false },   // v0.72.0: suono quando tocca a me (v0.73.0: tamburi e corno)
  turnTrackerSize: { type: String, default: "medium", choices: { small: "FVEE.Tracker.Size.small", medium: "FVEE.Tracker.Size.medium", large: "FVEE.Tracker.Size.large" } }
};

/** Stato interno per-client, non mostrato nel menu. */
const HIDDEN_CLIENT_SETTINGS = {
  windowPositions: { type: Object, default: {} },
  launcherPosition: { type: Object, default: {} },
  sheetSections: { type: Object, default: {} },
  sheetTab: { type: String, default: "combat" },
  iosHintShown: { type: Boolean, default: false },
  menuState: { type: Object, default: { left: false, right: false, hotbar: false } },
  gmScreenTall: { type: Boolean, default: false },
  gmScreenTallZoom: { type: Boolean, default: true },
  phoneMapAsked: { type: Boolean, default: false },      // Fase 7: avviso «spengo la mappa?» già risposto su questo dispositivo
  phonePilotNoticed: { type: Boolean, default: false },   // Fase 7: avviso su Player Pilot già mostrato
  radialInviteDismissed: { type: Boolean, default: false },   // Fase 7: invito «Prova il menu rapido» chiuso per sempre
  gmPrefs: { type: Object, default: {} },
  searchFavorites: { type: Array, default: [] },   // v0.69.0: preferiti della ricerca (su questo dispositivo)
  searchRecent: { type: Array, default: [] },      // v0.69.0: ultime voci aperte nella ricerca
  searchSort: { type: String, default: "relevance" },
  spellsOnlyReady: { type: Boolean, default: false },   // scheda: «Solo pronti ora» negli Incantesimi (per dispositivo)   // schermo del Master: schede del Gruppo aperte, sezioni delle Regole, recenti
  powerBackup: { type: Object, default: {} }
};

/** Chiavi visibili nel pannello preferenze (usate anche per il reset). */
export const PREFERENCE_KEYS = Object.keys(CLIENT_SETTINGS);

export function registerSettings() {
  // Pulsante nel menu Impostazioni → apre il pannello preferenze grande e accessibile
  game.settings.registerMenu(MODULE_ID, "preferencesMenu", {
    name: "FVEE.Settings.preferencesMenu.name",
    label: "FVEE.Settings.preferencesMenu.label",
    hint: "FVEE.Settings.preferencesMenu.hint",
    icon: "fa-solid fa-universal-access",
    type: QuickSettingsApp,
    restricted: false
  });

  for (const [key, cfg] of Object.entries(CLIENT_SETTINGS)) {
    game.settings.register(MODULE_ID, key, {
      name: `FVEE.Settings.${key}.name`,
      hint: `FVEE.Settings.${key}.hint`,
      scope: "client",
      config: true,
      ...cfg,
      onChange: () => {
        ClientProfile.apply();
        if (key === "organizedMenus") Menus.refresh();
        if (key === "mapLean") MapLean.apply();
        if (key === "inspirationAnim") for (const a of foundry.applications.instances.values()) if (a.actor && a.element?.classList?.contains("fvee-sheet")) a.render();
        if (key === "tokenMenu" && canvas?.hud?.token?.rendered) canvas.hud.token.close();
        if (key === "idleMap") Hooks.callAll("fvee.idleMapChanged");
        if (key === "playerSearch") { ui.controls?.render(); for (const a of foundry.applications.instances.values()) if (a.actor && a.element?.classList?.contains("fvee-sheet")) a.render(); }
        if (key.startsWith("turnTracker")) Hooks.callAll("fvee.trackerChanged");
        if (key === "batterySaver") PowerSaver.sync().then(reload => reload && PowerSaver.askReload());
      }
    });
  }

  for (const [key, cfg] of Object.entries(HIDDEN_CLIENT_SETTINGS)) {
    game.settings.register(MODULE_ID, key, { scope: "client", config: false, ...cfg });
  }

  // Schermo del tavolo (per mondo, solo Master): utente "Tavolo" opzionale
  game.settings.registerMenu(MODULE_ID, "tableSetupMenu", {
    name: "FVEE.Table.MenuName",
    label: "FVEE.Table.MenuLabel",
    hint: "FVEE.Table.MenuHint",
    icon: "fa-solid fa-chess-board",
    type: TableSetupApp,
    restricted: true
  });
  // v0.67.0: cosa possono cercare i giocatori in questo mondo (lo sceglie il Master). Mostri spenti di base.
  for (const k of ["spell", "item", "feature", "journal", "monster"]) {
    const key = `playerSearch${k[0].toUpperCase()}${k.slice(1)}`;
    game.settings.register(MODULE_ID, key, {
      name: `FVEE.Settings.${key}.name`, hint: "FVEE.Settings.playerSearchKinds.hint",
      scope: "world", config: true, restricted: true, type: Boolean, default: k !== "monster",
      onChange: () => { ui.controls?.render(); foundry.applications.instances.get("fvee-player-search")?.render(); }
    });
  }
  // v0.71.0: tracker dei turni per questo mondo (il Master); ogni giocatore può comunque spegnerlo per sé
  game.settings.register(MODULE_ID, "turnTrackerWorld", {
    name: "FVEE.Settings.turnTrackerWorld.name", hint: "FVEE.Settings.turnTrackerWorld.hint",
    scope: "world", config: true, restricted: true, type: Boolean, default: true,
    onChange: () => Hooks.callAll("fvee.trackerChanged")
  });
  // v0.70.0: quali compendi usano i giocatori nella ricerca (si salvano solo quelli spenti: i nuovi restano accesi)
  game.settings.register(MODULE_ID, "playerSearchPacks", { scope: "world", config: false, type: Object, default: {},
    onChange: () => foundry.applications.instances.get("fvee-player-search")?.render() });
  game.settings.registerMenu(MODULE_ID, "playerSearchPacksMenu", {
    name: "FVEE.PSearch.Packs.MenuName", label: "FVEE.PSearch.Packs.MenuLabel", hint: "FVEE.PSearch.Packs.MenuHint",
    icon: "fa-solid fa-book-atlas", type: PlayerSearchPacksApp, restricted: true
  });
  // Ricarica 5–6 dei mostri: tirata in segreto a inizio turno dal Master attivo, oppure solo a mano
  game.settings.register(MODULE_ID, "monsterRecharge", {
    name: "FVEE.Settings.monsterRecharge.name", hint: "FVEE.Settings.monsterRecharge.hint",
    scope: "world", config: true, restricted: true, type: String, default: "auto",
    choices: { auto: "FVEE.Settings.monsterRecharge.auto", manual: "FVEE.Settings.monsterRecharge.manual" }
  });
  game.settings.register(MODULE_ID, "tableUserId", { scope: "world", config: false, type: String, default: "" });
  // Griglia sul Tavolo: "strong" = marcata (opacità e spessore scelti qui), "scene" = come nella scena
  game.settings.register(MODULE_ID, "tableGrid", { scope: "world", config: false, type: Object,
    default: { mode: "strong", thickness: 3, alpha: 0.85, color: "" },
    onChange: () => { if (TableClient.active && canvas.ready) TableClient.strongGrid(); } });
  // Scala del Tavolo: le scrive il Master, il Tavolo le applica subito
  const reframe = () => TableClient.applyMode();
  game.settings.register(MODULE_ID, "tableScaleMode", { scope: "world", config: false, type: String, default: "fixed", onChange: reframe });
  game.settings.register(MODULE_ID, "tableSquareCm", { scope: "world", config: false, type: Number, default: 2.5, onChange: reframe });
  game.settings.register(MODULE_ID, "tableCalibration", { scope: "world", config: false, type: Object, default: { pxPerCm: 0 }, onChange: reframe });
  const rehud = () => { if (TableClient.active) TableHud.render(); };
  game.settings.register(MODULE_ID, "tableTracker", { scope: "world", config: false, type: Boolean, default: true, onChange: rehud });
  // v0.74.0: tracker a ritratti sul Tavolo — contenuto, disposizione, copie e dimensione scelti dal Master
  for (const [k, def] of [["tableTrackerContent", "mixed"], ["tableTrackerLayout", "sides"], ["tableTrackerCopies", "double"], ["tableTrackerSize", "medium"]])
    game.settings.register(MODULE_ID, k, { scope: "world", config: false, type: String, default: def, onChange: rehud });
  game.settings.register(MODULE_ID, "tableAutoObserve", { scope: "world", config: false, type: Boolean, default: true });
  // (la vecchia chiave "tableSetupOffered" della 0.10.0 non si usa più: la proposta riappare una volta)
  game.settings.register(MODULE_ID, "tableSetupAnswered", { scope: "world", config: false, type: Boolean, default: false });

}

/** Lettura comoda. */
export function getSetting(key) {
  return game.settings.get(MODULE_ID, key);
}

/** Scrittura comoda (per le impostazioni client resta tutto nel browser locale). */
export function setSetting(key, value) {
  return game.settings.set(MODULE_ID, key, value);
}

/** Riporta ai valori predefiniti tutte le preferenze client visibili. */
export async function resetPreferences() {
  for (const key of PREFERENCE_KEYS) {
    const setting = game.settings.settings.get(`${MODULE_ID}.${key}`);
    await game.settings.set(MODULE_ID, key, setting.default);
  }
  // anche quelle dei moduli separati (diario…)
  for (const [ns, key] of linkedKeys()) await game.settings.set(ns, key, game.settings.settings.get(`${ns}.${key}`).default);
}
