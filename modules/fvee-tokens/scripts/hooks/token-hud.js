/**
 * Menu del token (tasto destro) più chiaro e più grande (L'Illusionista, L'Aasimar Oracolo).
 * Non sostituisce il TokenHUD di Foundry: quando viene disegnato aggiunge a ogni pulsante il suo nome,
 * mostra lo stato (nascosto, bersaglio, in combattimento, tipo di movimento) e trasforma le condizioni
 * in un elenco con icona + nome, le attive in alto.
 * API verificate (Foundry v14, templates/hud/token-hud.hbs e token-hud.mjs):
 *  - hook "renderTokenHUD"(hud, element); pulsanti .control-icon con data-action
 *    (visibility, togglePalette, target, combat, config, sort) e classe "active" per lo stato;
 *  - condizioni: elementi [data-action="effect"][data-status-id] con classe "active";
 *    #onToggleEffect legge target.dataset.statusId e target.classList "active" (tasto destro = overlay).
 * Opzione per dispositivo: clearTokenHud.
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../../../fvee-core/scripts/client-profile.js";
import { cellStep, snapElevation } from "../../../fvee-core/scripts/rules/grid-step.js";

const L = k => game.i18n.localize(k);

function enabled() {
  try { return game.settings.get(MODULE_ID, "clearTokenHud"); } catch (e) { return true; }
}

/** Testo del pulsante, secondo l'azione e lo stato. */
function labelFor(btn, hud) {
  const a = btn.dataset.action;
  const on = btn.classList.contains("active");
  if (btn.classList.contains("fvee-hud-physical")) return L("FVEE.Hud.Mini");
  switch (a) {
    case "visibility": return L(hud.document?.hidden ? "FVEE.Hud.Hidden" : "FVEE.Hud.Visible");
    case "target": return L(on ? "FVEE.Hud.Targeted" : "FVEE.Hud.Target");
    case "combat": return L(on ? "FVEE.Hud.InCombat" : "FVEE.Hud.Combat");
    case "config": return L("FVEE.Hud.Config");
    case "sort": return L("FVEE.Hud.Sort");
    case "togglePalette": {
      const p = btn.dataset.palette;
      if (p === "effects") return L("FVEE.Hud.Conditions");
      if (p === "levels") return L("FVEE.Hud.Level");
      if (p === "movementActions") {
        const id = hud.document?.movementAction;
        const cfg = CONFIG.Token?.movement?.actions?.[id];
        return cfg?.label ? L(cfg.label) : L("FVEE.Hud.Movement");
      }
    }
  }
  const t = btn.dataset.tooltip || btn.getAttribute("aria-label");
  return t ? L(t) : "";
}

function addLabels(hud, element) {
  for (const btn of element.querySelectorAll(".col.left > .control-icon, .col.right > .control-icon")) {
    if (btn.querySelector(".fvee-hud__label")) continue;
    const text = labelFor(btn, hud);
    if (!text) continue;
    const span = document.createElement("span");
    span.className = "fvee-hud__label";
    span.textContent = text;
    btn.append(span);
    if (!btn.getAttribute("aria-label")) btn.setAttribute("aria-label", text);
    if (btn.dataset.action === "visibility" && hud.document?.hidden) btn.classList.add("fvee-hud--warn");
  }
  // Elevazione: con il suo nome, l'unità della scena e le frecce di una casella
  const elev = element.querySelector(".attribute.elevation");
  if (elev && !elev.querySelector(".fvee-hud__label")) {
    const cell = cellStep(hud.document?.parent ?? canvas.scene);
    const s = document.createElement("span");
    s.className = "fvee-hud__label";
    s.textContent = `${L("FVEE.Hud.Elevation")} (${cell.unit})`;
    elev.append(s);
    addElevationSteps(elev, cell);
  }
}

/**
 * «Su» e «giù» di una casella accanto al campo Elevazione. Scrivono il nuovo valore (agganciato alla casella)
 * nel campo di Foundry e lo inviano: passa dallo stesso _onSubmitElevation (TokenDocument#move, muri e livelli compresi).
 */
function addElevationSteps(elev, { step: dist, unit: u }) {
  const input = elev.querySelector('input[name="elevation"]');
  if (!input || elev.querySelector(".fvee-hud-elev__btn")) return;
  const unit = ` ${u}`;
  const made = {};
  for (const [sign, icon, key] of [[1, "fa-angle-up", "FVEE.Hud.ElevUp"], [-1, "fa-angle-down", "FVEE.Hud.ElevDown"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fvee-hud-elev__btn";
    b.disabled = input.disabled;
    const text = `${L(key)} (${sign > 0 ? "+" : "−"}${dist}${unit})`;
    b.setAttribute("aria-label", text);
    b.dataset.tooltip = text;
    b.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
    b.addEventListener("click", ev => {
      ev.preventDefault(); ev.stopPropagation();
      input.value = String(snapElevation(input.value, sign, dist));   // valore pieno, già agganciato alla casella
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    made[sign] = b;
  }
  // Il contenitore di Foundry è in row-reverse: «giù» dopo il campo e «su» prima → a schermo: ▼ numero ▲
  input.after(made[-1]);
  input.before(made[1]);
}

/** Condizioni: pulsanti con icona e nome, le attive in alto, conteggio sul pulsante. */
function rebuildEffects(element) {
  const palette = element.querySelector('.palette[data-palette="effects"]');
  if (!palette || palette.dataset.fvee) return;
  palette.dataset.fvee = "1";
  palette.classList.add("fvee-hud-fx");
  const items = [...palette.querySelectorAll('[data-action="effect"]')];
  const rows = items.map(img => {
    const b = document.createElement("button");
    b.type = "button";
    // Stesse proprietà che legge Foundry: data-action, data-status-id, classe "active"
    b.className = `${img.className} fvee-hud-fx__item`;
    b.dataset.action = "effect";
    b.dataset.statusId = img.dataset.statusId;
    const name = img.dataset.tooltipText || img.getAttribute("title") || img.dataset.statusId;
    b.setAttribute("aria-pressed", String(img.classList.contains("active")));
    b.innerHTML = `<img src="${img.getAttribute("src")}" alt=""><span></span>`;
    b.querySelector("span").textContent = name;
    return b;
  });
  rows.sort((a, b) => Number(b.classList.contains("active")) - Number(a.classList.contains("active")));
  const hint = document.createElement("p");
  hint.className = "fvee-hud-fx__hint";
  hint.textContent = L("FVEE.Hud.PaletteHint");
  palette.replaceChildren(hint, ...rows);
  const count = rows.filter(r => r.classList.contains("active")).length;
  const btn = element.querySelector('[data-action="togglePalette"][data-palette="effects"]');
  if (btn && count) {
    const n = document.createElement("span");
    n.className = "fvee-hud__count";
    n.textContent = String(count);
    n.setAttribute("aria-label", `${count} ${L("FVEE.Hud.ActiveCount")}`);
    btn.append(n);
  }
}

/**
 * Il #hud di Foundry segue lo zoom della mappa: da lontano il menu diventa minuscolo.
 * Compensiamo solo le colonne dei pulsanti, così restano della stessa misura sullo schermo
 * (con l'ingrandimento del giocatore se attivo). Si aggiorna solo quando la mappa si sposta e il menu è aperto.
 */
function fitToScreen(element) {
  const stage = canvas?.stage?.scale?.x || 1;
  const k = Math.clamp(ClientProfile.scale() / stage, 0.5, 3);
  element.style.setProperty("--fvee-hud-k", String(Math.round(k * 100) / 100));
}

let panHook = null;

function onRender(hud, element) {
  if (!enabled() || !element) return;
  element.classList.add("fvee-hud");
  fitToScreen(element);
  panHook ??= Hooks.on("canvasPan", () => {
    const el = canvas.hud?.token?.element;
    if (canvas.hud?.token?.rendered && el?.classList.contains("fvee-hud")) fitToScreen(el);
  });
  addLabels(hud, element);
  rebuildEffects(element);
}

export function registerTokenHudHooks() {
  // Dopo gli altri hook (es. il pulsante «Miniatura»), così anche quello riceve il nome
  Hooks.on("renderTokenHUD", (hud, element) => queueMicrotask(() => onRender(hud, element)));
}
