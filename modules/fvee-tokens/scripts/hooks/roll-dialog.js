/**
 * Finestra del tiro di dnd5e più grande e più semplice (L'Illusionista, L'Aasimar Oracolo).
 * Non sostituisce la finestra di dnd5e e non cambia le regole: la sistema quando viene disegnata.
 *  - ingrandita in blocco (setPosition({scale}), API di ApplicationV2): niente impaginazione rifatta;
 *  - le opzioni rare (modalità del tiro, caratteristica, munizioni…) dentro «Altre opzioni», chiuso di base;
 *  - Svantaggio / Normale / Vantaggio come tre pulsanti grandi e colorati.
 * Hook verificati: "renderRollConfigurationDialog" (scatta anche per D20 e Attack, parentClassHooks) e
 * "renderActivityUsageDialog" (dnd5e 5.3.3). Opzione per dispositivo: simpleRollDialog.
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../../../fvee-core/scripts/client-profile.js";

const L = k => game.i18n.localize(k);

function enabled() {
  try { return game.settings.get(MODULE_ID, "simpleRollDialog"); } catch (e) { return true; }
}

/**
 * Ingrandimento "in blocco" con lo zoom nativo di ApplicationV2 (setPosition({scale})): il contenuto di dnd5e
 * resta impaginato come l'originale (400 px), quindi non può schiacciarsi; è solo più grande.
 * Almeno 1,3×, di più se il giocatore ha l'ingrandimento attivo; mai oltre lo schermo.
 */
function scaleFor(app, element) {
  const view = element.ownerDocument?.defaultView ?? window;
  const current = app.position.scale || 1;
  const rect = element.getBoundingClientRect();
  const baseW = (rect.width || 400) / current;
  const baseH = (rect.height || 420) / current;
  const desired = Math.max(1.3, ClientProfile.scale());
  const fit = Math.min((view.innerWidth * 0.94) / baseW, (view.innerHeight * 0.9) / baseH);
  return Math.round(Math.max(1, Math.min(desired, fit)) * 100) / 100;
}

function enlarge(app, element) {
  element.classList.add("fvee-roll");
  const scale = scaleFor(app, element);
  // top/left non indicati: Foundry ricentra e tiene la finestra ingrandita dentro lo schermo
  if ((app.position.scale || 1) !== scale) app.setPosition({ scale, height: "auto", top: undefined, left: undefined });
}

/** Le opzioni di configurazione dentro un riquadro richiudibile (lo stato resta tra un ridisegno e l'altro). */
function foldOptions(app, element) {
  const fieldset = element.querySelector('[data-application-part="configuration"] fieldset, .window-content > fieldset');
  if (!fieldset || fieldset.closest(".fvee-roll__more")) return;
  if (!fieldset.querySelector(".form-group")) return;
  const details = document.createElement("details");
  details.className = "fvee-roll__more";
  details.open = !!app._fveeMoreOpen;
  details.addEventListener("toggle", () => { app._fveeMoreOpen = details.open; });
  const summary = document.createElement("summary");
  summary.textContent = L("FVEE.Roll.MoreOptions");
  fieldset.before(details);
  details.append(summary, fieldset);
}

/** Pulsanti: classe per tipo (colore) e testo d'aiuto. */
function styleButtons(element) {
  const nav = element.querySelector(".dialog-buttons");
  if (!nav) return;
  nav.classList.add("fvee-roll__buttons");
  for (const b of nav.querySelectorAll("button[data-action]")) {
    const a = b.dataset.action;
    b.classList.add(`fvee-roll__btn`, `is-${a}`);
    const hint = { advantage: "FVEE.Roll.AdvHint", disadvantage: "FVEE.Roll.DisHint", normal: "FVEE.Roll.NormalHint" }[a];
    if (hint && !b.dataset.tooltip) b.dataset.tooltip = L(hint);
  }
  // Ordine fisso e intuitivo: Svantaggio · Normale · Vantaggio
  const order = ["disadvantage", "normal", "advantage"];
  const btns = [...nav.querySelectorAll("button[data-action]")];
  if (btns.length === 3 && btns.every(b => order.includes(b.dataset.action))) {
    btns.sort((a, b) => order.indexOf(a.dataset.action) - order.indexOf(b.dataset.action)).forEach(b => nav.append(b));
  }
}

/**
 * Rete di sicurezza per Safari: se dopo il disegno il contenuto è più alto della finestra
 * (finestra «schiacciata»), si fissa l'altezza giusta e si riporta il contenuto in cima.
 * Gira anche con la finestra semplice spenta: è una correzione, non uno stile.
 */
function unsquash(app, element) {
  const fix = () => {
    const content = element.querySelector(".window-content");
    if (!content) return;
    content.scrollTop = 0;
    const squashed = (content.scrollHeight - content.clientHeight > 2) || (element.scrollHeight - element.clientHeight > 2);
    if (!squashed) return;
    // Altezza che manca = quanto il contenuto supera lo spazio visibile (titolo e bordi restano come sono)
    for (let i = 0; i < 2; i++) {
      const missing = Math.max(content.scrollHeight - content.clientHeight, element.scrollHeight - element.clientHeight);
      if (missing <= 2) break;
      app.setPosition({ height: element.offsetHeight + missing + 2 });
    }
    content.scrollTop = 0;
  };
  requestAnimationFrame(fix);
  // le immagini dei dadi possono arrivare dopo: un secondo controllo quando sono caricate
  for (const img of element.querySelectorAll("img")) if (!img.complete) img.addEventListener("load", fix, { once: true });
}

function onRollDialog(app, element) {
  if (element) unsquash(app, element);
  if (!enabled() || !element) return;
  foldOptions(app, element);   // prima si accorcia, poi si misura e si ingrandisce
  styleButtons(element);
  enlarge(app, element);
  const bonus = element.querySelector('input[name$=".situational"]');
  if (bonus && !bonus.dataset.fveeLabelled) {
    bonus.dataset.fveeLabelled = "1";
    bonus.setAttribute("aria-label", L("FVEE.Roll.Bonus"));
    bonus.inputMode = "text";
  }
}

function onUsageDialog(app, element) {
  if (element) unsquash(app, element);
  if (!enabled() || !element) return;
  enlarge(app, element);
}

export function registerRollDialogHooks() {
  Hooks.on("renderRollConfigurationDialog", onRollDialog);
  Hooks.on("renderActivityUsageDialog", onUsageDialog);
}
