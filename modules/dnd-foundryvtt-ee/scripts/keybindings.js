/**
 * Scorciatoie da tastiera. Foundry salva le combinazioni personalizzate per singolo client,
 * quindi ogni giocatore può rimapparle senza toccare gli altri.
 */
import { MODULE_ID, SCALE } from "./constants.js";
import { QuickSettingsApp } from "./apps/quick-settings.js";
import { AccessibleSheet } from "./apps/accessible-sheet.js";
import { GmScreen } from "./apps/gm-screen.js";

const notify = (key, data) => ui.notifications.info(game.i18n.format(key, data));

export function registerKeybindings() {
  const kb = (action, key, onDown) => game.keybindings.register(MODULE_ID, action, {
    name: `FVEE.Keys.${action}.name`,
    hint: `FVEE.Keys.${action}.hint`,
    editable: [{ key, modifiers: ["Alt"] }],
    onDown: () => { onDown(); return true; },
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
  });

  kb("toggleA11y", "KeyA", async () => {
    const next = !game.settings.get(MODULE_ID, "a11yEnabled");
    await game.settings.set(MODULE_ID, "a11yEnabled", next);
    notify(next ? "FVEE.Keys.toggleA11y.on" : "FVEE.Keys.toggleA11y.off");
  });

  const stepScale = async dir => {
    if (!game.settings.get(MODULE_ID, "a11yEnabled")) await game.settings.set(MODULE_ID, "a11yEnabled", true);
    const cur = game.settings.get(MODULE_ID, "uiScale");
    const next = Math.clamp(cur + dir * SCALE.step, SCALE.min, SCALE.max);
    await game.settings.set(MODULE_ID, "uiScale", next);
    notify("FVEE.Keys.scaleChanged", { value: next });
  };
  kb("scaleUp", "Equal", () => stepScale(1));
  kb("scaleDown", "Minus", () => stepScale(-1));

  kb("openPreferences", "KeyP", () => QuickSettingsApp.open());
  kb("openSheet", "KeyS", () => AccessibleSheet.open(AccessibleSheet.defaultActor()));

  // Schermo del Master (solo GM)
  game.keybindings.register(MODULE_ID, "toggleGmScreen", {
    name: "FVEE.Keys.toggleGmScreen.name",
    hint: "FVEE.Keys.toggleGmScreen.hint",
    editable: [{ key: "KeyM", modifiers: ["Alt"] }],
    restricted: true,
    onDown: () => { GmScreen.toggle(); return true; },
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL
  });
}
