/**
 * Mappa a riposo — Il Golem di Ferro.
 * Foundry ridisegna la mappa a maxFPS (60) anche quando nulla si muove. Qui, su QUESTO dispositivo:
 * dopo IDLE_MS senza attività la mappa scende a IDLE_FPS; al primo segnale torna subito alla velocità normale.
 * Niente viene salvato: si cambia solo la velocità del ticker in memoria (come fa Foundry in
 * Canvas#_configurePerformanceMode, client/canvas/board.mjs), e la velocità normale resta core.maxFPS.
 * Attività = mouse, tocco, rotellina, tastiera, spostamento della vista, cambi di token/scena/combattimento,
 * comandi al Tavolo. Con un meteo animato nella scena il riposo resta spento (la pioggia scatterebbe).
 */
import { MODULE_ID } from "../constants.js";

const IDLE_FPS = 10;
const IDLE_MS = 5000;   // dopo 5 s fermi
const BUSY_MS = 6000;   // un cambio di token tiene sveglia la mappa per l'animazione del movimento

let idle = false;
let timer = null;
let busyUntil = 0;

const enabled = () => { try { return game.settings.get(MODULE_ID, "idleMap"); } catch { return false; } };
const normalFps = () => game.settings.get("core", "maxFPS") || 60;

function setFps(fps) {
  const app = canvas?.app;
  if (!app?.ticker) return;
  app.ticker.maxFPS = PIXI.Ticker.shared.maxFPS = PIXI.Ticker.system.maxFPS = fps;
}

function canRest() {
  if (!enabled() || !canvas?.ready) return false;
  if (canvas.scene?.weather) return false; // meteo animato: niente riposo
  return true;
}

function schedule(ms = IDLE_MS) {
  clearTimeout(timer);
  timer = setTimeout(tryRest, ms);
}

function tryRest() {
  const wait = busyUntil - Date.now();
  if (wait > 0) return schedule(wait);
  if (!canRest()) return;
  idle = true;
  setFps(IDLE_FPS);
}

/** Qualcosa è successo: velocità normale e nuovo conto alla rovescia. */
export function wake(busyMs = 0) {
  if (busyMs) busyUntil = Math.max(busyUntil, Date.now() + busyMs);
  if (idle) { idle = false; setFps(normalFps()); }
  schedule();
}

export const IdleFps = {
  get resting() { return idle; },

  register() {
    const opts = { capture: true, passive: true };
    for (const ev of ["pointermove", "pointerdown", "wheel", "keydown", "touchstart"]) window.addEventListener(ev, () => wake(), opts);
    const busy = () => wake(BUSY_MS);
    for (const h of ["updateToken", "createToken", "deleteToken", "controlToken", "targetToken", "updateCombat",
      "updateScene", "createAmbientLight", "updateAmbientLight", "deleteAmbientLight", "createMeasuredTemplate",
      "updateMeasuredTemplate", "createRegion", "updateRegion", "updateWall"]) Hooks.on(h, busy);
    Hooks.on("canvasPan", () => wake());
    Hooks.on("canvasReady", () => { idle = false; wake(BUSY_MS); });
    // Se l'opzione si spegne, torna subito alla velocità normale
    Hooks.on("fvee.idleMapChanged", () => { if (!enabled() && idle) { idle = false; setFps(normalFps()); } else wake(); });
  }
};
