/**
 * "Lente" per le schede STANDARD di Foundry/dnd5e (opzione client, disattivata di default).
 * Usa l'ingrandimento nativo di ApplicationV2 (setPosition({scale})): non modifica CSS core,
 * non scrive nulla su attori o mondo (la scala delle finestre non viene salvata da Foundry).
 * Limite noto: la scheda dnd5e ha un layout in px, quindi viene ingrandita "in blocco" (lente),
 * non riorganizzata. La scheda accessibile vera, che si riorganizza fino al 250%, arriva in Fase 3.
 */
import { MODULE_ID, SCALE } from "../constants.js";
import { ClientProfile } from "../client-profile.js";
import { QuickSettingsApp } from "../apps/quick-settings.js";
import { API, callApi } from "../api.js";
/** La scheda accessibile (modulo «fvee-sheet») si riorganizza da sola: niente lente e niente rimando. */
const isAccessible = app => !!app?.constructor?.fveeAccessible;

const { ActorSheetV2, ItemSheetV2 } = foundry.applications.sheets;

function isTarget(app) {
  if (isAccessible(app)) return false; // si riorganizza da sola, niente lente
  return (app instanceof ActorSheetV2) || (app instanceof ItemSheetV2);
}

/** Scala desiderata, limitata in modo che la finestra ingrandita stia sempre nello schermo. */
function targetScale(app) {
  const p = ClientProfile.get();
  if (!p.a11yEnabled || !game.settings.get(MODULE_ID, "scaleCoreSheets")) return 1;
  const desired = p.uiScale / 100;
  const view = app.element?.ownerDocument?.defaultView ?? window;
  const rect = app.element?.getBoundingClientRect();
  const current = app.position.scale || 1;
  const baseW = (rect?.width || 800) / current;
  const baseH = (rect?.height || 700) / current;
  const fit = Math.min((view.innerWidth * 0.96) / baseW, (view.innerHeight * 0.96) / baseH);
  return Math.max(1, Math.min(desired, fit));
}

function applyScale(app) {
  if (!isTarget(app) || !app.rendered) return;
  const scale = Math.round(targetScale(app) * 100) / 100;
  if ((app.position.scale || 1) === scale) return;
  app.setPosition({ scale });
}

/** Cambia l'ingrandimento della lente dalla scheda stessa (attiva automaticamente ciò che serve). */
async function stepSheetZoom(dir) {
  const set = (k, v) => game.settings.set(MODULE_ID, k, v);
  if (!game.settings.get(MODULE_ID, "a11yEnabled")) await set("a11yEnabled", true);
  if (!game.settings.get(MODULE_ID, "scaleCoreSheets")) await set("scaleCoreSheets", true);
  const next = Math.clamp(game.settings.get(MODULE_ID, "uiScale") + dir * SCALE.step, SCALE.min, SCALE.max);
  await set("uiScale", next);
  ui.notifications.info(game.i18n.format("FVEE.Keys.scaleChanged", { value: next }));
}

/** Voci aggiunte al menu "⋮" dell'intestazione delle schede (API ufficiale getHeaderControls). */
function addHeaderControls(app, controls) {
  const isOurs = isAccessible(app);
  if (!isOurs && API.openSheet && app instanceof ActorSheetV2 && ["character", "npc"].includes(app.document?.type)) {
    controls.unshift({ action: "fveeAccessible", icon: "fa-solid fa-id-card", label: "FVEE.Sheet.OpenAccessible",
      onClick: () => callApi("openSheet", app.document) });
  }
  controls.push(
    { action: "fveeZoomIn", icon: "fa-solid fa-magnifying-glass-plus", label: "FVEE.Sheet.ZoomIn",
      onClick: () => stepSheetZoom(1) },
    { action: "fveeZoomOut", icon: "fa-solid fa-magnifying-glass-minus", label: "FVEE.Sheet.ZoomOut",
      onClick: () => stepSheetZoom(-1) },
    { action: "fveePrefs", icon: "fa-solid fa-universal-access", label: "FVEE.Sheet.Preferences",
      onClick: () => QuickSettingsApp.open() }
  );
}

/**
 * Opzione client "Apri sempre la scheda accessibile": quando si apre la scheda standard di un
 * PERSONAGGIO su questo dispositivo, la si sostituisce con la vista accessibile.
 * Il pulsante "Scheda standard" della vista accessibile imposta un bypass per una volta.
 */
function maybeRedirect(app, options) {
  if (!options?.isFirstRender) return false;
  if (isAccessible(app) || !API.openSheet) return false;
  if (app._fveeBypass) { delete app._fveeBypass; return false; }
  if (!game.settings.get(MODULE_ID, "openAccessibleByDefault")) return false;
  if (app.document?.type !== "character") return false;
  app.close({ animate: false });
  callApi("openSheet", app.document);
  return true;
}

export function registerUiHooks() {
  Hooks.on("getHeaderControlsActorSheetV2", addHeaderControls);
  Hooks.on("getHeaderControlsItemSheetV2", addHeaderControls);
  Hooks.on("renderActorSheetV2", (app, element, context, options) => {
    if (maybeRedirect(app, options)) return;
    applyScale(app);
  });
  Hooks.on("renderItemSheetV2", app => applyScale(app));
  // Al cambio di preferenze, aggiorna anche le schede già aperte
  Hooks.on(`${MODULE_ID}.profileChanged`, () => {
    for (const app of foundry.applications.instances.values()) applyScale(app);
  });
}
