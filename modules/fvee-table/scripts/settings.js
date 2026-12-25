/**
 * Impostazioni del Tavolo (per mondo, solo Master). Nome dei dati: «fvee-core» come prima (niente da copiare).
 */
import { MODULE_ID } from "./constants.js";
import { TableSetupApp } from "./apps/table-setup.js";
import { TableClient } from "./table/table-client.js";
import { TableHud } from "./table/table-hud.js";

export function registerTableSettings() {
  // Schermo del tavolo (per mondo, solo Master): utente "Tavolo" opzionale
  game.settings.registerMenu(MODULE_ID, "tableSetupMenu", {
    name: "FVEE.Table.MenuName",
    label: "FVEE.Table.MenuLabel",
    hint: "FVEE.Table.MenuHint",
    icon: "fa-solid fa-chess-board",
    type: TableSetupApp,
    restricted: true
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
