/**
 * Risparmio batteria — Il Golem di Ferro (prestazioni ed energia) con Il Modron.
 * Tutto vale SOLO per questo dispositivo: le impostazioni di Foundry toccate sono tutte di scope "client".
 *
 * Profilo "risparmio" (impostazioni core v14 verificate in client/game.mjs):
 *   core.maxFPS 30 (min 10, max 60; si applica subito)
 *   core.performanceMode LOW (CONST.CANVAS_PERFORMANCE_MODES; richiede ricarica)
 *   core.pixelRatioResolutionScaling false (niente risoluzione Retina; richiede ricarica)
 *   core.lightAnimation false (luci ferme; si applica subito)
 * Più, nel modulo: niente effetto vetro né animazioni (body.fvee-battery).
 * "Solo scheda, senza mappa" = core.noCanvas (richiede ricarica): il risparmio più grande sul telefono.
 *
 * I valori precedenti vengono salvati (powerBackup) e rimessi quando il risparmio si spegne.
 * "auto" = acceso sui dispositivi touch con schermo piccolo; mai sul Tavolo (è alimentato).
 */
import { MODULE_ID } from "./constants.js";
import { PHONE_BREAKPOINT, isPhone } from "./ui/compact-mode.js";

const L = k => game.i18n.localize(k);
const core = k => game.settings.get("core", k);

/** Valori del profilo risparmio. */
function profile() {
  return {
    maxFPS: 30,
    performanceMode: CONST.CANVAS_PERFORMANCE_MODES.LOW,
    pixelRatioResolutionScaling: false,
    lightAnimation: false
  };
}
const RELOAD_KEYS = new Set(["performanceMode", "pixelRatioResolutionScaling", "noCanvas"]);

const isSmallTouch = () => isPhone() || (window.matchMedia?.("(pointer: coarse)").matches ?? false)
  && Math.min(window.screen?.width ?? 9999, window.innerWidth) <= PHONE_BREAKPOINT;

export const PowerSaver = {
  /** Il risparmio è attivo su questo dispositivo? */
  get active() {
    let mode = "off";
    try { mode = game.settings.get(MODULE_ID, "batterySaver"); } catch { return false; }
    if (mode === "on") return true;
    if (mode === "off") return false;
    const isTable = game.user?.id && game.settings.settings?.has?.(`${MODULE_ID}.tableUserId`) && game.settings.get(MODULE_ID, "tableUserId") === game.user.id;
    return !isTable && isSmallTouch();
  },

  /** Allinea le impostazioni di Foundry allo stato voluto. Ritorna true se serve ricaricare. */
  async sync() {
    const want = this.active;
    document.body.classList.toggle("fvee-battery", want);
    // v0.90.0: senza mappa non c'è grafica da regolare (Foundry darebbe errore su core.performanceMode): si allinea quando la mappa torna
    if (this.mapOff) return false;
    const backup = foundry.utils.deepClone(game.settings.get(MODULE_ID, "powerBackup") ?? {});
    let reload = false;
    if (want && !backup.applied) {
      const target = profile();
      const saved = { applied: true, values: {} };
      for (const [k, v] of Object.entries(target)) {
        saved.values[k] = core(k);
        if (core(k) !== v) { await game.settings.set("core", k, v); if (RELOAD_KEYS.has(k)) reload = true; }
      }
      await game.settings.set(MODULE_ID, "powerBackup", saved);
    } else if (!want && backup.applied) {
      for (const [k, v] of Object.entries(backup.values ?? {})) {
        if (core(k) !== v) { await game.settings.set("core", k, v); if (RELOAD_KEYS.has(k)) reload = true; }
      }
      await game.settings.set(MODULE_ID, "powerBackup", {});
    }
    return reload;
  },

  /** Mappa spenta (core.noCanvas) su questo dispositivo. */
  get mapOff() { return !!core("noCanvas"); },

  async setMapOff(off) {
    if (!!core("noCanvas") === !!off) return false;
    await game.settings.set("core", "noCanvas", !!off);
    return true;
  },

  /** Chiede di ricaricare la pagina (alcune impostazioni di Foundry lo richiedono). */
  async askReload() {
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FVEE.Power.ReloadTitle", icon: "fa-solid fa-rotate" },
      // v0.58.2: stesso riquadro largo e leggibile dell'avviso della mappa (sul telefono era piccolo)
      position: { width: Math.min(460, (window.visualViewport?.width ?? window.innerWidth) - 16) },
      classes: ["fvee-mapask"],
      content: `<p>${L("FVEE.Power.ReloadText")}</p>`,
      yes: { label: "FVEE.Power.ReloadNow", icon: "fa-solid fa-rotate", default: true },
      no: { label: "FVEE.Power.ReloadLater", default: false },
      rejectClose: false
    });
    if (ok) window.location.reload();
  },

  /** All'avvio: applica il profilo; se servirebbe ricaricare, lo propone una volta. */
  async init() {
    if (await this.sync()) this.askReload();
  }
};
