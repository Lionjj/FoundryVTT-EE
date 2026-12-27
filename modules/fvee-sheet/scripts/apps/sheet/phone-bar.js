/**
 * v0.90.0 — «Diario» e «Nota veloce» in alto nella scheda a tutto schermo: lì la barra laterale di Foundry è nascosta.
 * Stanno nella testata della finestra (che non si ridisegna): posizione fissa in ogni scheda. Solo se il modulo Diario è attivo.
 */
import { API, callApi } from "../../../../fvee-core/scripts/api.js";

const BUTTONS = [
  { api: "openDiary", label: "FVEE.Launcher.Diary", icon: "fa-solid fa-book-open" },
  { api: "diaryQuickNote", label: "FVEE.Launcher.QuickNote", icon: "fa-solid fa-feather-pointed" }
];

/** Mette o toglie i pulsanti secondo la vista (chiamata a ogni disegno: non crea doppioni). */
export function syncPhoneBar() {
  const header = this.element?.querySelector(".window-header");
  if (!header) return;
  const old = header.querySelector(":scope > .fvee-phonebar");
  const list = this.isFullscreen ? BUTTONS.filter(b => typeof API[b.api] === "function") : [];
  if (!list.length) return old?.remove();
  if (old) return;
  const bar = header.ownerDocument.createElement("div");
  bar.className = "fvee-phonebar";
  for (const b of list) {
    const btn = header.ownerDocument.createElement("button");
    btn.type = "button";
    btn.className = "fvee-phonebar__btn";
    const icon = header.ownerDocument.createElement("i"); icon.className = b.icon; icon.setAttribute("inert", "");
    const text = header.ownerDocument.createElement("span"); text.textContent = game.i18n.localize(b.label);
    btn.append(icon, text);
    // la testata serve anche a trascinare la finestra: il tocco sui pulsanti non deve arrivarci
    btn.addEventListener("pointerdown", ev => ev.stopPropagation());
    btn.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); callApi(b.api); });
    bar.append(btn);
  }
  const menu = header.querySelector('[data-action="toggleControls"]');
  if (menu) menu.before(bar); else header.append(bar);
}
