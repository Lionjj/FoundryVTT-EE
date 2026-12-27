/**
 * D&D FoundryVTT-EE · Scheda — avvio.
 * Scheda del personaggio semplificata e accessibile (finestra propria o scheda di Foundry in «Configura scheda»).
 * Richiede il Core (fvee-core). Aggiunge al registro comune: openSheet.
 */
import { MODULE_ID } from "./constants.js";
import { API } from "../../fvee-core/scripts/api.js";
import { CompactMode } from "../../fvee-core/scripts/ui/compact-mode.js";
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

// v0.96.0: «La mia scheda» nel menu a sinistra (gruppo dei token), accanto a «Cerca»; senza personaggio la scheda avvisa e non apre nulla
Hooks.on("getSceneControlButtons", controls => {
  const tokens = controls?.tokens;
  if (!tokens?.tools) return;
  tokens.tools.fveeSheet = {
    name: "fveeSheet", order: 89, title: "FVEE.Launcher.MySheet", icon: "fa-solid fa-id-card",
    button: true, visible: true, onChange: () => API.openSheet?.()
  };
});

// v0.90.0: sul telefono i modelli della scheda si chiedono subito, non dopo la chat e i pannelli nascosti
Hooks.once("setup", () => queueMicrotask(() => {
  if (!CompactMode.starting) return;
  const { template, templates } = AccessibleSheet.PARTS.sheet;
  foundry.applications.handlebars.loadTemplates([template, ...templates]).catch(() => {});   // se fallisce ci pensa il disegno normale
}));
