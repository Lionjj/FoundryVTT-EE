/**
 * Esplorazione manuale ed effetti (passo 5) — lato Master.
 * Foundry non ha un comando "svela quest'area". La soluzione usa una funzione di base:
 * una luce con «Fornisce visione» (AmbientLight.vision = true) fa vedere la zona che illumina,
 * e la zona finisce anche nella nebbia esplorata. Il modulo crea queste luci, le segna con un flag
 * (flags.dnd-foundryvtt-ee.reveal) e le elenca, così si tolgono con un clic.
 * - Togliere una zona: la luce sparisce, la zona resta "già esplorata" (in penombra), come in Foundry.
 * - Ricoprire tutto: toglie le zone e azzera la nebbia esplorata della scena (per tutti), su conferma.
 * Effetti: meteo della scena (CONFIG.weatherEffects) e oscurità (environment.darknessLevel, animata).
 * Sono dati della scena: li vedono Tavolo e giocatori, come quando li cambi dalla configurazione.
 * API verificate (v14): AmbientLight {x,y,walls,vision,config{dim,bright,alpha,luminosity}},
 * Scene#createEmbeddedDocuments / deleteEmbeddedDocuments, canvas.canvasCoordinatesFromClient,
 * canvas.fog.reset(), Scene#update(..., {animateDarkness}).
 */
import { MODULE_ID } from "../constants.js";

const L = k => game.i18n.localize(k);

export const RADII = [1, 2, 4, 6, 10]; // caselle

export const Reveal = {
  /** Zone svelate dal modulo nella scena mostrata. */
  zones(scene = canvas.scene) {
    if (!scene) return [];
    return scene.lights.filter(l => l.getFlag(MODULE_ID, "reveal"))
      .map((l, i) => ({ id: l.id, index: i + 1, squares: l.getFlag(MODULE_ID, "squares") ?? null, walls: l.walls }));
  },

  /** Crea una zona svelata nel punto (coordinate della scena). */
  async create({ x, y, squares = 4, walls = true }) {
    const scene = canvas.scene;
    if (!game.user.isGM || !scene) return null;
    const dist = squares * (scene.grid.distance || 1);
    const [light] = await scene.createEmbeddedDocuments("AmbientLight", [{
      x: Math.round(x), y: Math.round(y), walls, vision: true,
      config: { dim: dist, bright: dist, alpha: 0, luminosity: 0.3 },
      flags: { [MODULE_ID]: { reveal: true, squares } }
    }]);
    return light;
  },

  async remove(id) {
    if (!game.user.isGM || !canvas.scene?.lights.get(id)) return;
    await canvas.scene.deleteEmbeddedDocuments("AmbientLight", [id]);
  },

  /** Toglie tutte le zone; con resetFog azzera anche l'esplorazione della scena. */
  async clearAll({ resetFog = false } = {}) {
    if (!game.user.isGM || !canvas.scene) return;
    const ids = this.zones().map(z => z.id);
    if (ids.length) await canvas.scene.deleteEmbeddedDocuments("AmbientLight", ids);
    if (resetFog) await canvas.fog.reset();
  },

  /**
   * Attende UN clic sulla mappa del Master e restituisce il punto (o null con Esc / clic destro).
   * Il clic viene "consumato": non seleziona né deseleziona token.
   */
  pickPoint() {
    const view = canvas.app?.view;
    if (!view) return Promise.resolve(null);
    document.body.classList.add("fvee-picking");
    ui.notifications.info(L("FVEE.Table.PickHint"));
    return new Promise(resolve => {
      const done = value => {
        view.removeEventListener("pointerdown", onDown, true);
        window.removeEventListener("keydown", onKey, true);
        document.body.classList.remove("fvee-picking");
        resolve(value);
      };
      const onDown = ev => {
        ev.preventDefault(); ev.stopImmediatePropagation();
        if (ev.button !== 0) return done(null);
        const p = canvas.canvasCoordinatesFromClient({ x: ev.clientX, y: ev.clientY });
        done({ x: p.x, y: p.y });
      };
      const onKey = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopImmediatePropagation(); done(null); } };
      view.addEventListener("pointerdown", onDown, true);
      window.addEventListener("keydown", onKey, true);
    });
  }
};

export const Atmosphere = {
  weatherChoices() {
    const cur = canvas.scene?.weather ?? "";
    return [{ id: "", label: L("FVEE.Table.WeatherNone"), selected: !cur },
      ...Object.values(CONFIG.weatherEffects ?? {}).map(w => ({ id: w.id, label: L(w.label), selected: w.id === cur }))];
  },

  async setWeather(id) {
    if (!game.user.isGM || !canvas.scene) return;
    if (id && !(id in (CONFIG.weatherEffects ?? {}))) return;
    await canvas.scene.update({ weather: id ?? "" });
  },

  darkness() { return canvas.scene?.environment?.darknessLevel ?? 0; },

  async setDarkness(v) {
    if (!game.user.isGM || !canvas.scene) return;
    const level = Math.clamp(Number(v) || 0, 0, 1);
    await canvas.scene.update({ "environment.darknessLevel": level }, { animateDarkness: 2000 });
  }
};
