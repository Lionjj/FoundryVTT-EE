/**
 * D&D FoundryVTT-EE · Schermo del Master — avvio.
 * Schermo a scomparsa per il Master: Preparazione, Combattimento, Tavolo; gruppo, regole, ricerca, strumenti.
 * Richiede il Core (fvee-core). Aggiunge al registro comune: toggleGmScreen, openTableControl, openGmCombat.
 */
import { MODULE_ID } from "./constants.js";
import { API, REFRESH_COMBAT } from "../../fvee-core/scripts/api.js";
import { GmScreen, registerGmScreen } from "./apps/gm-screen.js";
import { combatState } from "./apps/gm-combat.js";

Hooks.once("init", () => {
  registerGmScreen();
  game.keybindings.register(MODULE_ID, "toggleGmScreen", {
    name: "FVEE.Keys.toggleGmScreen.name",
    hint: "FVEE.Keys.toggleGmScreen.hint",
    editable: [{ key: "KeyM", modifiers: ["Alt"] }],
    restricted: true,
    onDown: () => { GmScreen.toggle(); return true; },
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
  });
  Object.assign(API, {
    toggleGmScreen: force => GmScreen.toggle(force),
    openTableControl: async () => { await GmScreen.toggle(true); GmScreen.instance?.setMode("table"); },
    /** Dal tracker dei turni: apre lo Schermo sul combattimento con quel combattente scelto. */
    openGmCombat: async combatantId => {
      combatState.lastTurnId = game.combats?.active?.combatant?.id ?? null;   // così lo Schermo non azzera la scelta
      if (combatantId) combatState.selected = combatantId;
      await GmScreen.toggle(true);
      GmScreen.instance?.setMode?.("combat");
      GmScreen.instance?.refreshCombat?.();
    }
  });
  Hooks.on(REFRESH_COMBAT, () => GmScreen.instance?.refreshCombat());
});
