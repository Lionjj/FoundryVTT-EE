/**
 * Vista del Tavolo: quando il browser è collegato come utente Tavolo mostra SOLO la mappa.
 * Passo 1 — interfaccia nascosta, griglia marcata, note nascoste, nessun token selezionato.
 * Passo 3 — inquadratura comandata dal Master e scala calibrata:
 *   • scala FISSA: 1 casella = tableSquareCm cm reali (serve la calibrazione px/cm del monitor);
 *   • scala LIBERA: il Master può zoomare; torna alla fissa con un clic.
 *   La modalità e la calibrazione sono impostazioni di mondo (le scrive il Master, il Tavolo le segue
 *   subito); i comandi momentanei (centra, zoom, righello) viaggiano sul canale del modulo.
 * Nessun dato del mondo viene modificato dal Tavolo: è tutto disegno locale.
 * API verificate (v14): canvas.interface.grid.initializeMesh, scene.grid, canvas.dimensions.{sceneRect,size},
 * canvas.pan / canvas.animatePan({x,y,scale,duration}), canvas.stage.{pivot,scale}, Hooks canvasReady/updateScene/
 * refreshNote/controlToken.
 */
import { MODULE_ID } from "../constants.js";
import { TableUser } from "./table-user.js";
import { registerMinisTable } from "./table-minis.js";
import { TableSocket } from "./table-socket.js";
import { TableHud } from "./table-hud.js";

const BODY = "fvee-table-client";
const RULER_PX = 600; // lunghezza del righello di calibrazione, in pixel CSS
const get = k => game.settings.get(MODULE_ID, k);

/** Scala del canvas che rende 1 casella = squareCm cm sul monitor del Tavolo (o null se non calibrato). */
export function calibratedScale({ pxPerCm = get("tableCalibration")?.pxPerCm, squareCm = get("tableSquareCm"), gridSize = canvas.dimensions?.size } = {}) {
  if (!(pxPerCm > 0) || !(squareCm > 0) || !(gridSize > 0)) return null;
  return (pxPerCm * squareCm) / gridSize;
}

export const TableClient = {
  active: false,

  /** Chiamato in "setup": utente e impostazioni sono già noti, l'interfaccia non ancora disegnata. */
  init() {
    this.active = TableUser.isTableClient();
    if (!this.active) return;
    document.body.classList.add(BODY);
    registerMinisTable(); // miniature fisiche → solo base colorata
    // Solo su questo browser: Foundry di base non lascia rimpicciolire sotto "scena intera",
    // e su scene piccole falserebbe la scala calibrata.
    CONFIG.Canvas.minZoom = 0.05;
    Hooks.on("canvasReady", () => { this.strongGrid(); this.hideNotes(); this.frameScene(); });
    Hooks.on("updateScene", (scene, changes) => {
      if (scene.isView && ("grid" in changes)) { this.strongGrid(); this.applyMode(); }
    });
    Hooks.on("refreshNote", note => { note.visible = false; });
    // Nessun token "selezionato" sul Tavolo: così vale la visione di TUTTI i PG osservati
    Hooks.on("controlToken", (token, controlled) => { if (controlled) token.release(); });
    TableSocket.listen((type, data) => this.onCommand(type, data));
    Hooks.once("ready", () => TableHud.register()); // ordine di iniziativa a ritratti
    window.addEventListener("resize", foundry.utils.debounce(() => this.applyMode(), 200));
  },

  /* ----------------------------- Comandi del Master ----------------------------- */

  onCommand(type, data) {
    switch (type) {
      case "image": return TableHud.showImage(data);
      case "imageHide": return TableHud.hideImage();
      case "hud": return TableHud.render();
    }
    if (!canvas.ready && type !== "ruler") return;
    switch (type) {
      case "view": return this.showArea(data);
      case "fit": return this.frameScene(true);
      case "zoom": return this.zoom(data.factor);
      case "ruler": return this.toggleRuler(data.show);
    }
  },

  get fixed() { return get("tableScaleMode") === "fixed" && !!calibratedScale(); },

  /** Mostra un'area {x,y,w,h} (coordinate della scena): in scala fissa centra soltanto. */
  showArea({ x, y, w, h }) {
    if (![x, y].every(Number.isFinite)) return;
    const scale = this.fixed ? calibratedScale()
      : (w > 0 && h > 0 ? Math.min(window.innerWidth / w, window.innerHeight / h) : canvas.stage.scale.x);
    return canvas.animatePan({ x, y, scale, duration: 400 });
  },

  zoom(factor) {
    if (this.fixed || !(factor > 0)) return;
    const { x, y } = canvas.stage.pivot;
    return canvas.animatePan({ x, y, scale: canvas.stage.scale.x * factor, duration: 250 });
  },

  /** Al caricamento della scena (o a richiesta): scala fissa al centro, altrimenti scena intera. */
  frameScene(animate = false) {
    const r = canvas.dimensions?.sceneRect;
    if (!r) return;
    const view = { x: r.x + r.width / 2, y: r.y + r.height / 2,
      scale: this.fixed ? calibratedScale() : Math.min(window.innerWidth / r.width, window.innerHeight / r.height) };
    return animate ? canvas.animatePan({ ...view, duration: 400 }) : canvas.pan(view);
  },

  /** Cambiata modalità o calibrazione: in fissa riapplica la scala tenendo il centro attuale. */
  applyMode() {
    if (!this.active || !canvas.ready) return;
    if (!this.fixed) return;
    const { x, y } = canvas.stage.pivot;
    canvas.pan({ x, y, scale: calibratedScale() });
  },

  /* ----------------------------- Righello di calibrazione ----------------------------- */

  toggleRuler(show) {
    document.getElementById("fvee-table-ruler")?.remove();
    if (!show) return;
    const el = document.createElement("div");
    el.id = "fvee-table-ruler";
    el.className = "fvee-table-ui fvee-table-ruler";
    const ticks = Array.from({ length: RULER_PX / 50 + 1 }, (_, i) => `<span style="left:${i * 50}px"></span>`).join("");
    const label = foundry.utils.escapeHTML(game.i18n.localize("FVEE.Table.RulerLabel"));
    el.innerHTML = `<p class="fvee-table-ruler__text is-flipped">${label}</p>
      <div class="fvee-table-ruler__bar" style="width:${RULER_PX}px">${ticks}</div>
      <p class="fvee-table-ruler__text">${label}</p>`;
    document.body.append(el);
  },

  /* ----------------------------- Passo 1 ----------------------------- */

  /** Griglia del Tavolo: «marcata» (opacità e spessore scelti dal Master) oppure come nella scena. */
  strongGrid() {
    const g = canvas.scene?.grid;
    const layer = canvas.interface?.grid;
    if (!g || !layer?.mesh) return;
    const opts = { mode: "strong", thickness: 3, alpha: 0.85, color: "", ...(get("tableGrid") ?? {}) };
    const scene = opts.mode === "scene";
    layer.initializeMesh({
      style: g.style,
      thickness: scene ? g.thickness : Math.clamp(Number(opts.thickness) || 3, 1, 8),
      color: (!scene && opts.color) || g.color,
      alpha: scene ? g.alpha : Math.clamp(Number(opts.alpha) || 0, 0, 1)
    });
  },

  hideNotes() {
    if (canvas.notes) for (const n of canvas.notes.placeables) n.visible = false;
  }
};

export { RULER_PX };
