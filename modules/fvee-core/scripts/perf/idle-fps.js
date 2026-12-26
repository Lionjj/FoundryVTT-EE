/**
 * Mappa a riposo — Il Golem di Ferro.
 * Foundry ridisegna la mappa a maxFPS (60) anche quando nulla si muove. Qui, su QUESTO dispositivo, tre gradini:
 *   sveglia  → velocità normale (core.maxFPS): si usa la mappa o qualcosa si muove;
 *   riposo   → 10 al secondo: ferma da 5 s, oppure il mouse è su una finestra del modulo (scheda, Schermo del Master…);
 *   sonno    → un ridisegno al secondo: nessuna attività da 30 s e nella scena non c'è niente di animato (v0.95.0).
 * Il sonno ferma i ticker (solo abbassare maxFPS costerebbe comunque un giro a ogni fotogramma del browser) e un timer
 * ridisegna una volta al secondo: se un risveglio sfuggisse, il cambiamento si vedrebbe al massimo dopo un secondo.
 * Ogni animazione di Foundry (pedine, segnali, righelli, particelle) passa da ticker.add: nel sonno lo si ascolta e sveglia la mappa.
 * Niente viene salvato: si cambia solo la velocità in memoria (come fa Foundry in Canvas#_configurePerformanceMode).
 * Luci animate, video, meteo o l'anello del turno: mai il sonno. Con il meteo nemmeno il riposo. Al Tavolo mai il sonno.
 */
import { MODULE_ID } from "../constants.js";

const REST_FPS = 10;
const REST_MS = 5000;     // dopo 5 s fermi
const PANEL_MS = 800;     // il mouse è passato su una finestra del modulo
const SLEEP_MS = 30000;   // dopo 30 s senza nessuna attività
const PULSE_MS = 1000;
const BUSY_MS = 6000;     // un cambio di pedina tiene sveglia la mappa per l'animazione del movimento
const PANEL = ".fvee-app, #fvee-gm-screen, [id^='fvee-'], .fvee-radial";

let state = "awake";      // awake | rest | sleep
let timer = null, pulse = null;
let busyUntil = 0, lastActive = 0, dragOnMap = false, panelWait = false;

const enabled = () => { try { return game.settings.get(MODULE_ID, "idleMap"); } catch { return false; } };
const normalFps = () => game.settings.get("core", "maxFPS") || 60;
const tickers = () => [canvas.app.ticker, PIXI.Ticker.shared, PIXI.Ticker.system];
const isTable = () => { try { return !!game.user?.id && game.settings.get(MODULE_ID, "tableUserId") === game.user.id; } catch { return false; } };

function setFps(fps) {
  if (!canvas?.app?.ticker) return;
  for (const t of tickers()) t.maxFPS = fps;
}

const canRest = () => enabled() && !!canvas?.ready && !canvas.scene?.weather;

/** Nella scena c'è qualcosa che si muove da solo? Allora niente sonno (a 1 al secondo scatterebbe). */
function somethingMoves() {
  if (Object.keys(foundry.canvas.animation.CanvasAnimation.animations).length) return true;
  if (game.settings.get("core", "lightAnimation") !== false) {
    for (const s of canvas.effects?.allSources?.() ?? []) if (s.active && s.data?.animation?.type) return true;
    for (const s of canvas.effects?.visionSources?.values?.() ?? []) if (s.active && s.visionMode?.animated) return true;
  }
  for (const m of canvas.primary?.videoMeshes ?? []) if (m.sourceElement && !m.sourceElement.paused) return true;
  for (const t of canvas.tokens?.turnMarkers ?? []) {
    const a = t.turnMarker?.animation;
    if (t.visible && t.turnMarker?.visible && a && (a.spin || (a.pulse?.speed && a.pulse.min !== a.pulse.max))) return true;
  }
  return false;
}

function schedule(ms) { clearTimeout(timer); timer = setTimeout(step, ms); }

/** Il timer è scaduto: scendi di un gradino, se si può. */
function step() {
  const now = Date.now();
  if (busyUntil > now) return schedule(busyUntil - now);
  if (!canRest()) return;   // riparte al prossimo segnale
  if (state === "awake") { state = "rest"; setFps(REST_FPS); }
  if (state !== "rest" || isTable()) return;
  const left = lastActive + SLEEP_MS - now;
  if (left > 0) return schedule(left);
  if (somethingMoves()) return schedule(SLEEP_MS);
  fallAsleep();
}

function fallAsleep() {
  state = "sleep";
  for (const t of tickers()) t.stop();
  // Un'animazione che parte (pedina, segnale, righello…) sveglia la mappa prima di cominciare
  const t = canvas.app.ticker;
  t.add = function(...args) { wake(BUSY_MS); return this.add(...args); };
  pulse = setInterval(() => { if (!document.hidden && canvas?.ready) for (const k of tickers()) k.update(); }, PULSE_MS);
}

/** Esce dal sonno (senza cambiare la velocità). start() azzera il tempo: nessun salto nelle animazioni. */
function getUp() {
  if (state !== "sleep") return;
  clearInterval(pulse); pulse = null;
  if (canvas?.app?.ticker) { delete canvas.app.ticker.add; for (const t of tickers()) t.start(); }
  state = "rest";
}

/** Qualcosa è successo sulla mappa: velocità normale e nuovo conto alla rovescia. */
export function wake(busyMs = 0) {
  const now = Date.now();
  lastActive = now;
  if (busyMs) busyUntil = Math.max(busyUntil, now + busyMs);
  getUp();
  if (state === "rest") { state = "awake"; setFps(normalFps()); }
  schedule(REST_MS);
}

/** Attività che non chiede fluidità: dal sonno si torna al riposo, senza salire a 60. */
function stir() {
  lastActive = Date.now();
  if (state === "awake") return;
  getUp();
  schedule(SLEEP_MS);
}

/** Si lavora su una finestra del modulo: la mappa dietro può restare a riposo. */
function onPanel() {
  if (!canRest()) return wake();
  if (state !== "awake") return stir();
  const now = Date.now();
  lastActive = now;
  if (!panelWait) { panelWait = true; schedule(Math.max(PANEL_MS, busyUntil - now)); }
}

function onInput(ev) {
  const el = ev.target instanceof Element ? ev.target : null;
  if (ev.type === "pointerdown") dragOnMap = !el?.closest(PANEL);
  if (ev.type === "pointermove" && !ev.buttons) dragOnMap = false;
  const panel = !dragOnMap && !!el?.closest(PANEL) && !el.closest("#hud");
  if (panel) return onPanel();
  panelWait = false;
  wake();
}

export const IdleFps = {
  get resting() { return state !== "awake"; },
  get state() { return state; },

  register() {
    const opts = { capture: true, passive: true };
    for (const ev of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart", "dragover"]) window.addEventListener(ev, onInput, opts);
    const busy = () => { panelWait = false; wake(BUSY_MS); };
    for (const h of ["updateToken", "createToken", "deleteToken", "controlToken", "targetToken", "updateCombat", "deleteCombat",
      "updateScene", "createAmbientLight", "updateAmbientLight", "deleteAmbientLight", "createMeasuredTemplate",
      "updateMeasuredTemplate", "deleteMeasuredTemplate", "createRegion", "updateRegion", "deleteRegion", "updateWall", "createWall", "deleteWall",
      "createTile", "updateTile", "deleteTile", "createDrawing", "updateDrawing", "deleteDrawing", "createNote", "updateNote", "deleteNote",
      "applyTokenStatusEffect", "highlightObjects", "pauseGame"]) Hooks.on(h, busy);
    for (const h of ["canvasPan", "hoverToken"]) Hooks.on(h, () => { panelWait = false; wake(); });
    // PF e condizioni: barre e icone sulle pedine
    for (const h of ["updateActor", "updateActorDelta", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) Hooks.on(h, busy);
    // Altri giocatori: righelli, segnali e bersagli a velocità piena; i cursori (che si muovono sempre) bastano a riposo
    game.socket?.on("userActivity", (_id, data) => {
      if (!data) return;
      if (data.ruler || data.ping || "targets" in data) wake(BUSY_MS);
      else if (data.cursor) stir();
    });
    Hooks.on("canvasTearDown", () => { getUp(); if (state === "rest") { state = "awake"; setFps(normalFps()); } });
    Hooks.on("canvasReady", () => { state = "awake"; setFps(normalFps()); wake(BUSY_MS); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) wake(); });
    // Se l'opzione si spegne, torna subito alla velocità normale
    Hooks.on("fvee.idleMapChanged", () => wake());
  }
};
