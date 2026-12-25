/**
 * Comandi del Tavolo DENTRO lo schermo del Master (modalità "Tavolo" e pannello accanto al combattimento).
 * Sostituisce la vecchia finestra separata: stesse funzioni, nessuna pagina in più.
 * Le azioni girano con `this` = GmScreen e ridisegnano solo la parte "table".
 */
import { MODULE_ID } from "../constants.js";
import { TableUser } from "../table/table-user.js";
import { TableSocket } from "../table/table-socket.js";
import { Reveal, Atmosphere, RADII } from "../table/table-reveal.js";
import { TableSetupApp, TableCalib } from "./table-setup.js";

const get = k => game.settings.get(MODULE_ID, k);
const set = (k, v) => game.settings.set(MODULE_ID, k, v);
const L = k => game.i18n.localize(k);

/** Stato solo in memoria su questo browser. */
const state = { radius: 4, walls: true, imageShown: null, prepTab: false };

const WX_ICON = { "": "fa-sun", leaves: "fa-leaf", rain: "fa-cloud-rain", rainStorm: "fa-cloud-showers-heavy",
  fog: "fa-smog", snow: "fa-snowflake", blizzard: "fa-wind" };

const rerender = app => app.render({ parts: ["table"] });
const q = (app, sel) => app.element.querySelector(`[data-col="table"] ${sel}`);

/** Centra il Tavolo su un token (usato anche dalla lista del combattimento). */
export function showTokenOnTable(token, squares = 8) {
  const t = token?.object ?? token;
  if (!t?.center) return;
  const size = canvas.dimensions.size * squares;
  TableSocket.send("view", { x: t.center.x, y: t.center.y, w: size, h: size });
}

export function tableContext() {
  const table = TableUser.get();
  const cal = get("tableCalibration") ?? {};
  const calibrated = cal.pxPerCm > 0;
  const mode = get("tableScaleMode");
  return {
    table: table ? { name: table.name, active: table.active } : null,
    fixed: mode === "fixed",
    calibrated,
    effectiveFixed: mode === "fixed" && calibrated,
    tracker: get("tableTracker"),
    prepTab: state.prepTab,
    combat: !!game.combats?.active?.started,
    imageShown: state.imageShown,
    radii: RADII.map(r => ({ value: r, selected: r === state.radius })),
    walls: state.walls,
    zones: Reveal.zones(),
    weather: Atmosphere.weatherChoices().map(w => ({ ...w, icon: WX_ICON[w.id] ?? "fa-cloud" })),
    darkness: Math.round(Atmosphere.darkness() * 100),
    grid: gridContext(),
    hasScene: !!canvas.scene
  };
}

const GRID_THICK = [1, 2, 3, 5];
function gridOpts() { return { mode: "strong", thickness: 3, alpha: 0.85, color: "", ...(get("tableGrid") ?? {}) }; }
function gridContext() {
  const g = gridOpts();
  return { scene: g.mode === "scene", alpha: Math.round(g.alpha * 100),
    thick: GRID_THICK.map(t => ({ value: t, selected: t === Number(g.thickness) })) };
}
const setGrid = patch => set("tableGrid", { ...gridOpts(), ...patch });

function sendImage(src, caption = "") {
  if (!src) return;
  TableSocket.send("image", { src, caption });
  state.imageShown = { src, caption };
}

/** Azioni (data-action) del pannello Tavolo. */
export const TABLE_ACTIONS = {
  showMine() {
    if (!canvas.ready) return;
    const { x, y } = canvas.stage.pivot;
    const s = canvas.stage.scale.x;
    TableSocket.send("view", { x, y, w: window.innerWidth / s, h: window.innerHeight / s });
  },
  showToken() {
    const t = canvas.tokens?.controlled?.[0];
    if (!t) return ui.notifications.warn(L("FVEE.Table.NoTokenSelected"));
    showTokenOnTable(t);
  },
  fit: () => TableSocket.send("fit"),
  zoomIn: () => TableSocket.send("zoom", { factor: 1.25 }),
  zoomOut: () => TableSocket.send("zoom", { factor: 0.8 }),
  async setMode(event, target) { await set("tableScaleMode", target.dataset.mode); rerender(this); },
  setup: () => new TableSetupApp().render({ force: true }),
  /** v0.76.0: due schede, «Durante la partita» e «Preparazione» (resta quella scelta) */
  tableTab(event, target) {
    state.prepTab = target.dataset.tab === "prep";
    rerender(this);
  },
  async toggleSetting(event, target) {
    const key = target.dataset.setting;
    if (key !== "tableTracker") return;
    await set(key, !get(key));
    TableSocket.send("hud", {});   // il Tavolo si ridisegna subito (oltre all'onChange dell'impostazione)
    rerender(this);
  },
  pickImage() {
    const caption = q(this, "[name=imageCaption]")?.value?.trim() ?? "";
    const FP = foundry.applications.apps.FilePicker.implementation;
    new FP({ type: "image", current: state.imageShown?.src ?? "",
      callback: path => { sendImage(path, caption); rerender(this); } }).render({ force: true });
  },
  tokenImage() {
    const t = canvas.tokens?.controlled?.[0];
    if (!t) return ui.notifications.warn(L("FVEE.Table.NoTokenSelected"));
    sendImage(t.actor?.img || t.document.texture.src, q(this, "[name=imageCaption]")?.value?.trim() ?? "");
    rerender(this);
  },
  hideImage() {
    TableSocket.send("imageHide");
    state.imageShown = null;
    rerender(this);
  },
  setRadius(event, target) { state.radius = Number(target.dataset.radius) || 4; rerender(this); },
  toggleWalls() { state.walls = !state.walls; rerender(this); },
  async reveal() {
    this.hide(); // lo schermo scende per lasciare libera la mappa
    const p = await Reveal.pickPoint();
    if (p) await Reveal.create({ ...p, squares: state.radius, walls: state.walls });
    this.show();
    rerender(this);
  },
  async removeZone(event, target) { await Reveal.remove(target.dataset.zone); rerender(this); },
  async clearZones() {
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FVEE.Table.ClearTitle" },
      content: `<p>${L("FVEE.Table.ClearText")}</p>`,
      rejectClose: false
    });
    if (!ok) return;
    await Reveal.clearAll({ resetFog: true });
    rerender(this);
  },
  async setWeather(event, target) { await Atmosphere.setWeather(target.dataset.weather ?? ""); rerender(this); },
  async gridMode(event, target) { await setGrid({ mode: target.dataset.mode === "scene" ? "scene" : "strong" }); rerender(this); },
  async gridThick(event, target) { await setGrid({ thickness: Number(target.dataset.thick) || 3 }); rerender(this); },
  async setDarkness() {
    await Atmosphere.setDarkness(Number(q(this, "[name=darkness]")?.value) / 100);
    rerender(this);
  }
};

/** Buio: il numero segue il cursore, la scena si aggiorna quando lo lasci (un solo aggiornamento). */
export function wireTable(app) {
  const ga = q(app, "input[name=gridAlpha]");
  if (ga) {
    const gout = q(app, ".fvee-tb__val[data-for=gridAlpha]");
    ga.addEventListener("input", () => { if (gout) gout.textContent = `${ga.value}%`; });
    ga.addEventListener("change", () => setGrid({ alpha: Number(ga.value) / 100 }));
  }
  const input = q(app, "input[name=darkness]");
  if (!input) return;
  const out = q(app, ".fvee-tb__val[data-for=darkness]");
  input.addEventListener("input", () => { if (out) out.textContent = `${input.value}%`; });
  input.addEventListener("change", () => Atmosphere.setDarkness(Number(input.value) / 100));
}

/** Chiudendo lo schermo, il righello sparisce dal Tavolo. */
export function hideRuler() { TableCalib.hideRuler(); }
