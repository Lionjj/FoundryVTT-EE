/**
 * Pulsante di avvio flottante (in basso a sinistra, trascinabile; posizione salvata solo su questo client).
 * È l'accesso "in un clic" alle funzioni del modulo, pensato per chi usa forte ingrandimento
 * e per il gioco dal vivo. In Fase 7 diventerà un menu radiale.
 * È un elemento del modulo (.fvee-app): non modifica la UI core.
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../client-profile.js";
import { QuickSettingsApp } from "../apps/quick-settings.js";
import { API, callApi } from "../api.js";

const ID = "fvee-launcher";
const MENU_ID = "fvee-launcher-menu";

export const Launcher = {
  render() {
    closeMenu();
    document.getElementById(ID)?.remove();
    if (!game.settings.get(MODULE_ID, "showLauncher")) return;

    const btn = document.createElement("button");
    btn.id = ID;
    btn.type = "button";
    btn.className = "fvee-app fvee-launcher";
    btn.setAttribute("aria-label", game.i18n.localize("FVEE.Launcher.Label"));
    btn.setAttribute("aria-haspopup", "menu");
    btn.setAttribute("aria-expanded", "false");
    btn.dataset.tooltip = game.i18n.localize("FVEE.Launcher.Label");
    btn.innerHTML = `<i class="fa-solid fa-universal-access" inert></i><span class="fvee-launcher__text">EE</span>`;
    ClientProfile.applyToElement(btn);
    const pos = game.settings.get(MODULE_ID, "launcherPosition");
    if (Number.isFinite(pos?.left) && Number.isFinite(pos?.top)) placeAt(btn, pos.left, pos.top);
    enableDrag(btn);
    btn.addEventListener("click", ev => {
      if (btn.dataset.dragged === "1") { btn.dataset.dragged = ""; ev.preventDefault(); return; }
      toggleMenu(btn);
    });
    document.body.append(btn);
    if (pos?.left !== undefined) placeAt(btn, pos.left, pos.top); // ri-clamp dopo l'inserimento
  }
};

/** Menu rapido (precursore del menu radiale della Fase 7): poche voci grandi. */
function toggleMenu(btn) {
  const existing = document.getElementById(MENU_ID);
  if (existing) return closeMenu(btn);
  const menu = document.createElement("div");
  menu.id = MENU_ID;
  menu.className = "fvee-app fvee-launcher-menu";
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", game.i18n.localize("FVEE.Launcher.Menu"));
  const items = [
    ...(API.openSheet ? [{ icon: "fa-solid fa-id-card", label: "FVEE.Launcher.MySheet", run: () => callApi("openSheet") }] : []),
    // v1.1.0: dal modulo Diario, se è attivo (così ci si arriva anche dal telefono, dove la barra laterale è nascosta)
    ...(API.openDiary ? [{ icon: "fa-solid fa-book-open", label: "FVEE.Launcher.Diary", run: () => callApi("openDiary") }] : []),
    ...(API.diaryQuickNote ? [{ icon: "fa-solid fa-feather-pointed", label: "FVEE.Launcher.QuickNote", run: () => callApi("diaryQuickNote") }] : []),
    { icon: "fa-solid fa-universal-access", label: "FVEE.Launcher.Preferences", run: () => QuickSettingsApp.open() }
  ];
  for (const it of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fvee-btn fvee-launcher-menu__item";
    b.setAttribute("role", "menuitem");
    b.innerHTML = `<i class="${it.icon}" inert></i> <span>${game.i18n.localize(it.label)}</span>`;
    b.addEventListener("click", () => { closeMenu(btn); it.run(); });
    menu.append(b);
  }
  menu.addEventListener("keydown", ev => {
    if (ev.key === "Escape") { ev.stopPropagation(); closeMenu(btn); btn.focus(); }
  });
  ClientProfile.applyToElement(menu);
  document.body.append(menu);
  // Posiziona il menu sopra il pulsante, sempre dentro lo schermo
  const r = btn.getBoundingClientRect();
  const m = menu.getBoundingClientRect();
  const top = r.top - m.height - 8 >= 0 ? r.top - m.height - 8 : r.bottom + 8;
  menu.style.left = `${Math.clamp(r.left, 0, window.innerWidth - m.width)}px`;
  menu.style.top = `${Math.clamp(top, 0, window.innerHeight - m.height)}px`;
  btn.setAttribute("aria-expanded", "true");
  menu.querySelector("button")?.focus();
  setTimeout(() => document.addEventListener("pointerdown", outside, { capture: true }), 0);
  function outside(ev) {
    if (menu.contains(ev.target) || btn.contains(ev.target)) return;
    closeMenu(btn);
  }
  menu._outside = outside;
}

function closeMenu(btn) {
  const menu = document.getElementById(MENU_ID);
  if (menu?._outside) document.removeEventListener("pointerdown", menu._outside, { capture: true });
  menu?.remove();
  btn?.setAttribute("aria-expanded", "false");
}

/** Posiziona il pulsante restando sempre dentro lo schermo. */
function placeAt(el, left, top) {
  const w = el.offsetWidth || 48, h = el.offsetHeight || 48;
  el.style.left = `${Math.clamp(left, 0, window.innerWidth - w)}px`;
  el.style.top = `${Math.clamp(top, 0, window.innerHeight - h)}px`;
  el.style.bottom = "auto";
}

/** Trascinamento con mouse/touch; un clic semplice (spostamento < 6px) apre il pannello. */
function enableDrag(el) {
  let start = null;
  el.addEventListener("pointerdown", ev => {
    if (ev.button !== 0) return;
    const r = el.getBoundingClientRect();
    start = { x: ev.clientX, y: ev.clientY, left: r.left, top: r.top, moved: false };
    el.setPointerCapture(ev.pointerId);
  });
  el.addEventListener("pointermove", ev => {
    if (!start) return;
    const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 6) return;
    start.moved = true;
    el.classList.add("is-dragging");
    placeAt(el, start.left + dx, start.top + dy);
  });
  el.addEventListener("pointerup", ev => {
    if (!start) return;
    el.releasePointerCapture(ev.pointerId);
    el.classList.remove("is-dragging");
    if (start.moved) {
      el.dataset.dragged = "1";
      const r = el.getBoundingClientRect();
      game.settings.set(MODULE_ID, "launcherPosition", { left: Math.round(r.left), top: Math.round(r.top) });
    }
    start = null;
  });
}

// Si aggiorna quando cambiano le preferenze (visibilità, scala, contrasto)
Hooks.on(`${MODULE_ID}.profileChanged`, () => Launcher.render());
