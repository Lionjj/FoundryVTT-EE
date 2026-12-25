/**
 * Miniature fisiche (passo 2).
 * - Master: nel menu del token (tasto destro) un interruttore "Miniatura fisica".
 *   Salva solo un flag sul token (flags.dnd-foundryvtt-ee.physical): togliere il modulo lo rende innocuo.
 * - Tavolo: il token con miniatura fisica diventa SOLO una base colorata (sotto la miniatura vera);
 *   gli altri restano immagini. I PG virtuali ricevono comunque un anello del colore del giocatore.
 * - Colore: il colore del giocatore proprietario; per gli altri, la disposizione (ostile, neutrale, amico).
 * API verificate (v14): Hooks renderTokenHUD(app, element) e refreshToken(token), TokenHUD#object,
 * Token#mesh/nameplate/bars/tooltip/w/h, Token#getDispositionColor, User#color (Color).
 */
import { MODULE_ID } from "../constants.js";

const FLAG = "physical";
const L = k => game.i18n.localize(k);

import { isPhysical } from "../../../fvee-core/scripts/minis.js";
export { isPhysical };

/** Colore della base: giocatore proprietario, altrimenti disposizione. */
export function baseColor(token) {
  const actor = token.actor;
  if (actor?.hasPlayerOwner) {
    const OWNER = CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER;
    const tableId = game.settings.get(MODULE_ID, "tableUserId");
    const owner = game.users.find(u => !u.isGM && u.id !== tableId && (actor.ownership?.[u.id] ?? -1) >= OWNER);
    if (owner?.color != null) return Number(owner.color);
  }
  return token.getDispositionColor();
}

/** Lato Master: pulsante nel menu del token. */
export function registerMinisHud() {
  Hooks.on("renderTokenHUD", (hud, element) => {
    if (!game.user.isGM) return;
    const doc = hud.document ?? hud.object?.document;
    const col = element.querySelector(".col.left");
    if (!doc || !col) return;
    const on = isPhysical(doc);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `control-icon fvee-hud-physical${on ? " active" : ""}`;
    btn.dataset.fveeAction = "physical";
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", L("FVEE.Table.Physical"));
    btn.dataset.tooltip = L(on ? "FVEE.Table.PhysicalOn" : "FVEE.Table.PhysicalOff");
    btn.innerHTML = `<i class="fa-solid fa-chess-pawn" inert></i>`;
    btn.addEventListener("click", async ev => {
      ev.preventDefault(); ev.stopPropagation();
      const next = !isPhysical(doc);
      await doc.setFlag(MODULE_ID, FLAG, next);
      btn.classList.toggle("active", next);
      btn.setAttribute("aria-pressed", String(next));
      btn.dataset.tooltip = L(next ? "FVEE.Table.PhysicalOn" : "FVEE.Table.PhysicalOff");
    });
    col.append(btn);
  });
}

/** Lato Tavolo: base colorata / nasconde l'immagine della miniatura fisica. */
export function registerMinisTable() {
  Hooks.on("refreshToken", token => applyToToken(token));
  // Cambio dell'interruttore o del proprietario: ridisegna
  Hooks.on("updateToken", (doc, changes) => {
    if (foundry.utils.hasProperty(changes, `flags.${MODULE_ID}`)) doc.object?.renderFlags.set({ refreshState: true, refreshSize: true });
  });
}

export function applyToToken(token) {
  if (!token?.mesh) return;
  const phys = isPhysical(token.document);
  const pc = !!token.actor?.hasPlayerOwner;
  if (phys) {
    token.mesh.alpha = 0;            // la miniatura vera sta sopra: niente immagine
    if (token.nameplate) token.nameplate.visible = false;
    if (token.bars) token.bars.visible = false;
    if (token.tooltip) token.tooltip.visible = false;
  }
  drawBase(token, phys ? "base" : (pc ? "ring" : null));
}

/** Disegna (o toglie) la base. Ridisegna solo se cambia qualcosa. */
function drawBase(token, mode) {
  let g = token._fveeBase;
  if (!mode) { if (g) g.visible = false; return; }
  if (!g || g.destroyed) {
    g = token._fveeBase = token.addChildAt(new PIXI.Graphics(), 0);
    g.eventMode = "none";
  }
  g.visible = true;
  const color = baseColor(token);
  const key = `${mode}|${token.w}|${token.h}|${color}`;
  if (g._fveeKey === key) return;
  g._fveeKey = key;
  const cx = token.w / 2, cy = token.h / 2;
  const r = Math.min(token.w, token.h) / 2;
  const line = Math.max(4, r * 0.12);
  g.clear();
  if (mode === "base") {
    g.beginFill(color, 0.45).drawCircle(cx, cy, r - line / 2).endFill();
    g.lineStyle({ width: line, color, alpha: 1 }).drawCircle(cx, cy, r - line / 2);
    g.lineStyle({ width: 2, color: 0x000000, alpha: 0.6 }).drawCircle(cx, cy, r);
  } else {
    g.lineStyle({ width: line, color, alpha: 0.95 }).drawCircle(cx, cy, r + line / 2);
  }
}
