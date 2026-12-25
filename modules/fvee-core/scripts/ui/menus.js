/**
 * Fase 1 — Menu ordinati e a scomparsa (solo su QUESTO dispositivo).
 *
 *  barra MAPPA (sinistra)                         barra DOCUMENTI (destra)
 *  chiusa: solo icone                             chiusa: solo icone
 *  aperta: icona + nome + gruppi                  aperta: icona + nome + gruppi
 *                     ▴ Macro  ← barra macro nascosta dietro una linguetta
 *
 * Nessuna API core viene sostituita: si riordinano/etichettano gli elementi dopo il render
 * (hook ufficiali renderSceneControls / renderSidebar) e si usano classi su <body>.
 * Lo stato aperto/chiuso è un'impostazione client nascosta ("menuState").
 * Spegnendo l'opzione "Menu laterali ordinati" Foundry torna identico.
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../client-profile.js";

/** Zoom massimo dei binari dei menu (v0.56.1). */
const RAIL_MAX_SCALE = 1.5;

const L = k => game.i18n.localize(k);

/** Gruppi degli strumenti di scena (nomi dei layer di Foundry v14). */
const CONTROL_GROUPS = [
  { key: "play", label: "FVEE.Menus.GroupPlay", items: ["tokens", "templates", "notes", "drawings"] },
  { key: "prep", label: "FVEE.Menus.GroupPrep", items: ["walls", "lighting", "sounds", "tiles", "regions"] }
];

/** Gruppi delle schede della barra laterale. */
const TAB_GROUPS_GM = [
  { key: "table", label: "FVEE.Menus.GroupTable", items: ["chat", "combat", "actors", "journal", "playlists"] },
  { key: "prep", label: "FVEE.Menus.GroupPrepGM", items: ["scenes", "items", "compendium", "tables", "cards", "macros", "placeables"] }
];
const TAB_GROUPS_PLAYER = [
  { key: "table", label: "FVEE.Menus.GroupTable", items: ["chat", "combat", "actors", "journal", "playlists"] },
  { key: "lookup", label: "FVEE.Menus.GroupLookup", items: ["compendium"] }
];
/** Schede nascoste ai giocatori (non servono durante il gioco dal vivo). */
const HIDDEN_FOR_PLAYERS = new Set(["items", "tables", "cards", "macros", "placeables", "scenes"]);

const enabled = () => game.settings.get(MODULE_ID, "organizedMenus");
const state = () => ({ left: false, right: false, hotbar: false, ...game.settings.get(MODULE_ID, "menuState") });

/** Classi su <body> che guidano il CSS (aperto/chiuso, ingrandimento, alto contrasto). */
function applyBody() {
  const on = enabled();
  const s = state();
  const b = document.body.classList;
  b.toggle("fvee-menus-on", on);
  b.toggle("fvee-menus-left-open", on && s.left);
  b.toggle("fvee-menus-right-open", on && s.right);
  b.toggle("fvee-hotbar-hidden", on && !s.hotbar);
  const profile = ClientProfile.get();
  b.toggle("fvee-menus-hc", on && profile.a11yEnabled && profile.highContrast);
  // v0.56.1: nei binari lo zoom si ferma al 150% (pulsanti da 60 px, sopra i 44 consigliati): al 200% i pulsanti da 80 px
  // facevano uscire le voci dallo schermo
  if (on) document.body.style.setProperty("--fvee-menu-scale", String(Math.min(ClientProfile.scale(profile), RAIL_MAX_SCALE)));
  else document.body.style.removeProperty("--fvee-menu-scale");
  syncToggles();
}

/** Aggiorna aria-expanded, tooltip e testo dei pulsanti di apertura. */
function syncToggles() {
  const s = state();
  for (const btn of document.querySelectorAll("[data-fvee-menu-toggle]")) {
    const side = btn.dataset.fveeMenuToggle;
    const open = !!s[side];
    btn.setAttribute("aria-expanded", String(open));
    const key = side === "hotbar"
      ? (open ? "FVEE.Menus.HideMacros" : "FVEE.Menus.ShowMacros")
      : (open ? "FVEE.Menus.Collapse" : "FVEE.Menus.Expand");
    btn.setAttribute("aria-label", L(key));
    btn.dataset.tooltip = L(key);
    const label = btn.querySelector(".fvee-menu-label");
    if (label) label.textContent = side === "hotbar" ? L("FVEE.Menus.Macros") : L(key);
  }
}

async function toggle(side) {
  const s = state();
  s[side] = !s[side];
  await game.settings.set(MODULE_ID, "menuState", s);
  applyBody();
}

function labelSpan(text) {
  const span = document.createElement("span");
  span.className = "fvee-menu-label";
  span.textContent = text;
  span.setAttribute("aria-hidden", "true"); // il nome è già nell'aria-label del pulsante
  return span;
}

/** Pulsante ☰ in cima a una barra. */
function toggleItem(side) {
  const li = document.createElement("li");
  li.className = "fvee-menu-toggle";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ui-control icon fa-solid fa-bars";
  btn.dataset.fveeMenuToggle = side;
  btn.setAttribute("aria-controls", side === "left" ? "scene-controls" : "sidebar-tabs");
  btn.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); toggle(side); });
  btn.append(labelSpan(""));
  li.append(btn);
  return li;
}

function header(text, cls) {
  const li = document.createElement("li");
  li.className = `fvee-menu-head ${cls}`;
  li.setAttribute("role", "presentation");
  const span = document.createElement("span");
  span.textContent = text;
  li.append(span);
  return li;
}

/** Riordina gli <li> di un <menu> secondo i gruppi e inserisce le intestazioni. */
function organize(menu, groups, keyOf, { hide = new Set(), tail = [] } = {}) {
  const items = [...menu.children].filter(li => li.tagName === "LI"
    && !li.classList.contains("fvee-menu-head") && !li.classList.contains("fvee-menu-toggle"));
  menu.querySelectorAll(":scope > .fvee-menu-head, :scope > .fvee-menu-toggle").forEach(h => h.remove());
  const byKey = new Map(items.map(li => [keyOf(li), li]));
  const used = new Set();
  const frag = document.createDocumentFragment();
  for (const g of groups) {
    const present = g.items.filter(k => byKey.has(k) && !hide.has(k));
    if (!present.length) continue;
    frag.append(header(L(g.label), `fvee-menu-head--${g.key}`));
    for (const k of present) { frag.append(byKey.get(k)); used.add(k); }
  }
  // Elementi aggiunti da altri moduli: sotto "Altro", così non spariscono
  const others = items.filter(li => {
    const k = keyOf(li);
    return k && !used.has(k) && !tail.includes(k) && !hide.has(k);
  });
  if (others.length) {
    frag.append(header(L("FVEE.Menus.GroupOther"), "fvee-menu-head--other"));
    others.forEach(li => frag.append(li));
  }
  for (const k of tail) if (byKey.has(k)) {
    byKey.get(k).classList.add("fvee-menu-tail");
    frag.append(byKey.get(k));
  }
  // Nascosti: restano nel DOM per non rompere la logica delle schede di Foundry
  for (const li of items) {
    const k = keyOf(li);
    li.classList.toggle("fvee-menu-hidden", hide.has(k));
    if (hide.has(k)) frag.append(li);
  }
  items.filter(li => !keyOf(li)).forEach(li => frag.append(li));
  menu.append(frag);
}

function addLabels(root, selector) {
  for (const btn of root.querySelectorAll(selector)) {
    if (!btn.querySelector(".fvee-menu-label")) btn.append(labelSpan(btn.getAttribute("aria-label") ?? ""));
  }
}

/** Barra MAPPA (sinistra). */
function onRenderSceneControls(app) {
  const root = app.element;
  if (!root) return;
  root.classList.toggle("fvee-menus", enabled());
  if (!enabled()) return;
  const layers = root.querySelector("#scene-controls-layers");
  if (layers) {
    organize(layers, CONTROL_GROUPS, li => li.querySelector("[data-control]")?.dataset.control);
    layers.prepend(toggleItem("left"));
  }
  addLabels(root, "button.control[aria-label]");
  syncToggles();
}

/** Barra DOCUMENTI (destra). */
function onRenderSidebar(app) {
  const root = app.element;
  if (!root) return;
  root.classList.toggle("fvee-menus", enabled());
  if (!enabled()) return;
  const menu = root.querySelector("#sidebar-tabs > menu");
  if (!menu) return;
  const isGM = game.user.isGM;
  organize(menu, isGM ? TAB_GROUPS_GM : TAB_GROUPS_PLAYER,
    li => li.querySelector('[data-action="tab"]')?.dataset.tab,
    { hide: isGM ? new Set() : HIDDEN_FOR_PLAYERS, tail: ["settings"] });
  menu.prepend(toggleItem("right"));
  addLabels(menu, 'button[data-action="tab"][aria-label]');
  syncToggles();
}

/** Linguetta "Macro" sopra la barra delle macro (vive in #ui-bottom, che Foundry non ridisegna). */
function ensureHotbarHandle() {
  const bottom = document.getElementById("ui-bottom");
  let btn = document.getElementById("fvee-hotbar-handle");
  if (!enabled()) { btn?.remove(); return; }
  if (!bottom || btn) return;
  btn = document.createElement("button");
  btn.type = "button";
  btn.id = "fvee-hotbar-handle";
  btn.className = "fvee-hotbar-handle";
  btn.dataset.fveeMenuToggle = "hotbar";
  btn.setAttribute("aria-controls", "hotbar");
  btn.innerHTML = `<i class="fa-solid fa-chevron-up" inert></i>`;
  btn.append(labelSpan(""));
  btn.addEventListener("click", () => toggle("hotbar"));
  bottom.append(btn);
  syncToggles();
}

export const Menus = {
  register() {
    Hooks.on("renderSceneControls", onRenderSceneControls);
    Hooks.on("renderSidebar", onRenderSidebar);
    Hooks.once("ready", () => { applyBody(); ensureHotbarHandle(); });
    // Ingrandimento / alto contrasto cambiati nelle preferenze → aggiorna senza ridisegnare
    Hooks.on(`${MODULE_ID}.profileChanged`, () => applyBody());
  },
  /** Al cambio dell'opzione: ridisegna i due menu (il template di Foundry rigenera l'ordine originale). */
  refresh() {
    applyBody();
    ensureHotbarHandle();
    ui.controls?.render();
    ui.sidebar?.render();
  }
};
