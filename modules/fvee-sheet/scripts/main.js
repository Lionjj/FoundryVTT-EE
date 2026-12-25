/**
 * D&D FoundryVTT-EE · Scheda — avvio.
 * Scheda del personaggio semplificata e accessibile (finestra propria o scheda di Foundry in «Configura scheda»).
 * Richiede il Core (fvee-core). Aggiunge al registro comune: openSheet.
 */
import { MODULE_ID } from "./constants.js";
import { API } from "../../fvee-core/scripts/api.js";
import { AccessibleSheet, registerSheetHooks, registerAccessibleActorSheet } from "./apps/accessible-sheet.js";

Hooks.once("init", () => {
  registerSheetHooks();
  registerAccessibleActorSheet();   // compare in «Configura scheda» (non predefinita)
  game.keybindings.register(MODULE_ID, "openSheet", {
    name: "FVEE.Keys.openSheet.name", hint: "FVEE.Keys.openSheet.hint",
    editable: [{ key: "KeyS", modifiers: ["Alt"] }],
    onDown: () => { AccessibleSheet.open(AccessibleSheet.defaultActor()); return true; },
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
  });
  API.openSheet = actor => AccessibleSheet.open(actor ?? AccessibleSheet.defaultActor());
});
