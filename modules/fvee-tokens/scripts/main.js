/**
 * D&D FoundryVTT-EE · Pedine e tiri — avvio.
 * Menu della pedina col tasto destro (radiale o classico con nomi e condizioni leggibili)
 * e finestra del tiro di dnd5e più grande e semplice. Richiede il Core (fvee-core):
 * le preferenze (es. «Menu della pedina») restano nel pannello Preferenze del Core.
 */
import { registerRollDialogHooks } from "./hooks/roll-dialog.js";
import { registerTokenHudHooks } from "./hooks/token-hud.js";
import { registerTokenRadialHooks } from "./hooks/token-radial.js";

Hooks.once("init", () => {
  registerRollDialogHooks();   // finestra del tiro più grande e semplice
  registerTokenRadialHooks();  // menu radiale della pedina (a scelta di ogni giocatore)
  registerTokenHudHooks();     // menu classico del token con nomi e condizioni leggibili
});
