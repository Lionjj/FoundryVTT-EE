/**
 * v0.79.0 — Menu radiale della pedina (tasto destro), a scelta di ogni giocatore («tokenMenu»: radial | classic).
 * Il Master e il giocatore sulla propria pedina vedono un anello di icone grandi attorno alla pedina invece
 * delle due colonne del menu di Foundry. Il menu di Foundry resta aperto ma nascosto: ogni voce dell'anello
 * preme il SUO pulsante (stesse regole, permessi e aggiornamenti di Foundry). «Menu classico» lo mostra com'è.
 * API verificate (Foundry v14): hook "renderTokenHUD"(hud, element) e "closeTokenHUD"(hud); hud.object (Token),
 * hud.document; pulsanti [data-action] visibility/target/combat/config/sort, condizioni [data-action=effect][data-status-id]
 * (classe "active"), input[name=elevation] con evento "change"; canvas.clientCoordinatesFromCanvas(point); hook "canvasPan".
 * Tastiera: frecce per girare, Invio per scegliere, Esc per tornare indietro o chiudere.
 */
import { MODULE_ID } from "../constants.js";
import { COVERS, coverOf, setCover, isCoverId } from "../../../fvee-core/scripts/rules/cover.js";
import { cellStep, snapElevation } from "../../../fvee-core/scripts/rules/grid-step.js";

const L = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const ROOT_ID = "fvee-token-radial";

/** Stato in memoria: anello aperto e voce con il fuoco, per pedina (sopravvive al ridisegno del menu). */
const state = { tokenId: null, sub: null, focus: 0, classicFor: null };
let panHook = null;

export function radialEnabled() {
  try { return game.settings.get(MODULE_ID, "tokenMenu") !== "classic"; } catch { return true; }
}

/** Voci dell'anello principale. */
function mainItems(hud, el) {
  const token = hud.object, actor = token?.actor, gm = game.user.isGM;
  const has = sel => el.querySelector(sel);
  const press = sel => () => el.querySelector(sel)?.click();
  const items = [];
  if (actor?.testUserPermission?.(game.user, "OBSERVER")) items.push({ id: "sheet", icon: "fa-id-card", label: L("FVEE.TokenRadial.Sheet"), run: () => { actor.sheet?.render(true); close(hud); } });
  if (gm && has('[data-action="visibility"]')) {
    const hidden = !!hud.document?.hidden;
    items.push({ id: "visibility", icon: hidden ? "fa-eye-slash" : "fa-eye", label: L(hidden ? "FVEE.Hud.Hidden" : "FVEE.Hud.Visible"), on: hidden, warn: hidden, run: press('[data-action="visibility"]') });
  }
  if (has('[data-action="target"]')) {
    const on = has('[data-action="target"]').classList.contains("active");
    items.push({ id: "target", icon: "fa-bullseye", label: L(on ? "FVEE.Hud.Targeted" : "FVEE.Hud.Target"), on, run: press('[data-action="target"]') });
  }
  if (has('[data-action="effect"]')) {
    const n = el.querySelectorAll('[data-action="effect"].active').length;
    items.push({ id: "conditions", icon: "fa-person-burst", label: L("FVEE.Hud.Conditions"), badge: n || "", sub: true });
  }
  if (actor?.isOwner) {
    const c = coverOf(actor);
    items.push({ id: "cover", icon: "fa-shield-halved", label: c ? `${L("FVEE.Cover.Title")}: ${c.text}` : L("FVEE.Cover.Title"), on: !!c, badge: c?.short || (c ? "■" : ""), sub: true });
  }
  if (gm && has('input[name="elevation"]')) {
    const v = Number(has('input[name="elevation"]').value) || 0;
    items.push({ id: "elevation", icon: "fa-arrows-up-down", label: `${L("FVEE.Hud.Elevation")}: ${v}`, badge: v || "", sub: true });
  }
  if (gm && has('[data-action="combat"]')) {
    const on = has('[data-action="combat"]').classList.contains("active");
    items.push({ id: "combat", icon: "fa-khanda", label: L(on ? "FVEE.Hud.InCombat" : "FVEE.Hud.Combat"), on, run: press('[data-action="combat"]') });
  }
  if (gm && has(".fvee-hud-physical")) {
    const on = has(".fvee-hud-physical").classList.contains("active");
    items.push({ id: "physical", icon: "fa-chess-pawn", label: L("FVEE.Hud.Mini"), on, run: press(".fvee-hud-physical") });
  }
  if (!gm && actor?.isOwner) items.push({ id: "quick", icon: "fa-dharmachakra", label: L("FVEE.TokenRadial.Quick"), run: () => { openQuick(actor); close(hud); } });
  items.push({ id: "more", icon: "fa-ellipsis", label: L("FVEE.TokenRadial.More"), sub: true });
  return items;
}

/** Voci dei sotto-anelli. */
function subItems(hud, el, sub) {
  const token = hud.object, actor = token?.actor;
  if (sub === "conditions" || sub === "conditionsMore") {
    // Prima le condizioni del regolamento e quelle già attive; tutte le altre (sanguinante, in volo…) in «Altre»
    const official = id => { const c = CONFIG.DND5E?.conditionTypes?.[id]; return !!c && !c.pseudo; };
    const all = [...el.querySelectorAll('[data-action="effect"][data-status-id]')].filter(b => !isCoverId(b.dataset.statusId));
    const first = b => official(b.dataset.statusId) || b.classList.contains("active");
    const list = all.filter(b => (sub === "conditions") === first(b));
    const out = list.map(b => {
        const id = b.dataset.statusId;
        const img = b.querySelector("img")?.getAttribute("src") ?? b.getAttribute("src");
        const label = b.querySelector("span")?.textContent || b.dataset.tooltipText || b.getAttribute("title") || id;
        return { id: `fx-${id}`, img, label, on: b.classList.contains("active"),
          run: () => el.querySelector(`[data-action="effect"][data-status-id="${CSS.escape(id)}"]`)?.click() };
      });
    if (sub === "conditions" && all.length > list.length) out.push({ id: "conditionsMore", icon: "fa-ellipsis", label: L("FVEE.TokenRadial.MoreConditions"), sub: true });
    return out;
  }
  if (sub === "cover") {
    const cur = coverOf(actor)?.id ?? "";
    return [{ id: "cv-none", icon: "fa-ban", label: L("FVEE.Cover.None"), on: !cur, run: () => setCover(actor, "") },
      ...COVERS.map(c => ({ id: `cv-${c.id}`, text: c.short || "■", label: c.bonus ? `${L(c.label)} (+${c.bonus})` : L(c.label), on: cur === c.id, run: () => setCover(actor, c.id) }))];
  }
  if (sub === "elevation") {
    const input = el.querySelector('input[name="elevation"]');
    const cell = cellStep(hud.document?.parent ?? canvas.scene);
    const set = v => () => { if (!input) return; input.value = String(v()); input.dispatchEvent(new Event("change", { bubbles: true })); };
    return [
      { id: "el-up", icon: "fa-angle-up", label: `${L("FVEE.Hud.ElevUp")} (+${cell.step} ${cell.unit})`, run: set(() => snapElevation(input.value, 1, cell.step)) },
      { id: "el-zero", icon: "fa-arrows-down-to-line", label: L("FVEE.TokenRadial.Ground"), run: set(() => 0) },
      { id: "el-down", icon: "fa-angle-down", label: `${L("FVEE.Hud.ElevDown")} (−${cell.step} ${cell.unit})`, run: set(() => snapElevation(input.value, -1, cell.step)) }
    ];
  }
  if (sub === "movement") {
    return [...el.querySelectorAll('[data-action="movementAction"][data-movement-action]')].map(a => {
      const id = a.dataset.movementAction;
      const cfg = CONFIG.Token?.movement?.actions?.[id];
      const label = cfg?.label ? L(cfg.label) : (a.querySelector("img")?.alt || a.textContent.trim() || id);
      const icon = a.querySelector("i")?.className.split(/\s+/).find(c => c.startsWith("fa-") && c !== "fa-fw" && c !== "fa-solid");
      return { id: `mv-${id}`, icon: icon || "fa-person-walking", img: icon ? null : a.querySelector("img")?.getAttribute("src"), label, on: a.classList.contains("active"),
        run: () => el.querySelector(`[data-action="movementAction"][data-movement-action="${CSS.escape(id)}"]`)?.click() };
    });
  }
  if (sub === "more") {
    const out = [];
    if (el.querySelector('[data-action="movementAction"]')) {
      const id = hud.document?.movementAction;
      const cfg = CONFIG.Token?.movement?.actions?.[id];
      out.push({ id: "movement", icon: "fa-person-walking", label: `${L("FVEE.Hud.Movement")}${cfg?.label ? `: ${L(cfg.label)}` : ""}`, sub: true });
    }
    if (el.querySelector('[data-action="sort"]')) out.push({ id: "sort", icon: "fa-layer-group", label: L("FVEE.Hud.Sort"), run: () => el.querySelector('[data-action="sort"]')?.click() });
    if (el.querySelector('[data-action="config"]')) out.push({ id: "config", icon: "fa-gear", label: L("FVEE.Hud.Config"), run: () => { el.querySelector('[data-action="config"]')?.click(); } });
    out.push({ id: "classic", icon: "fa-table-columns", label: L("FVEE.TokenRadial.Classic"), run: () => showClassic(hud, el) });
    return out;
  }
  return [];
}

/** «Azioni rapide»: la scheda del personaggio con il suo menu ad anello, se c'è. */
async function openQuick(actor) {
  const sheet = actor.sheet;
  await sheet?.render(true);
  setTimeout(() => sheet?.element?.querySelector(".fvee-radial__fab[aria-expanded=false]")?.click(), 250);
}

function close(hud) { hud?.close?.(); }

function showClassic(hud, el) {
  state.classicFor = hud.object?.id ?? null;
  removeRadial();
  el.classList.remove("fvee-hud-radial");
}

function removeRadial() { document.getElementById(ROOT_ID)?.remove(); }

function centerOf(hud) {
  const t = hud.object;
  if (!t?.center || !canvas?.ready) return null;
  return canvas.clientCoordinatesFromCanvas({ x: t.center.x, y: t.center.y });
}

function place(root, hud) {
  const p = centerOf(hud);
  if (!p) return;
  root.style.setProperty("--x", `${Math.round(p.x)}px`);
  root.style.setProperty("--y", `${Math.round(p.y)}px`);
}

function itemHtml(it, i, n) {
  const angle = (360 / n) * i - 90;
  const face = it.img ? `<img src="${esc(it.img)}" alt="">` : it.text ? `<b>${esc(it.text)}</b>` : `<i class="fa-solid ${it.icon}" inert></i>`;
  return `<button type="button" role="menuitem" class="fvee-trad__item${it.on ? " is-on" : ""}${it.warn ? " is-warn" : ""}${it.sub ? " has-sub" : ""}"
    style="--a:${angle}deg" data-id="${esc(it.id)}" aria-label="${esc(it.label)}"${it.sub ? ' aria-haspopup="menu"' : ""}${it.on ? ' aria-pressed="true"' : ""}
    data-tooltip="${esc(it.label)}">${face}${it.badge !== undefined && it.badge !== "" ? `<span class="fvee-trad__badge">${esc(it.badge)}</span>` : ""}</button>`;
}

/** Disegna (o ridisegna) l'anello per questo menu. */
function draw(hud, el) {
  const token = hud.object;
  if (!token) return;
  if (state.tokenId !== token.id) { state.tokenId = token.id; state.sub = null; state.focus = 0; }
  const items = state.sub ? subItems(hud, el, state.sub) : mainItems(hud, el);
  if (state.sub && !items.length) { state.sub = null; return draw(hud, el); }
  const n = items.length;
  // Raggio: abbastanza perché le icone non si tocchino (3.4rem a voce), mai meno di 5.5rem
  const radius = Math.max(5.5, (n * 3.4) / (2 * Math.PI));
  const title = state.sub === "conditionsMore" ? L("FVEE.TokenRadial.MoreConditions")
    : state.sub === "movement" ? L("FVEE.Hud.Movement")
    : state.sub ? (mainItems(hud, el).find(i => i.id === state.sub)?.label ?? "") : (token.document?.name ?? token.name ?? "");
  let root = document.getElementById(ROOT_ID);
  const hadFocus = root?.contains(document.activeElement);
  if (!root) {
    root = document.createElement("div");
    root.id = ROOT_ID;
    root.className = "fvee-trad";
    document.body.append(root);
  }
  root.style.setProperty("--r", `${radius}rem`);
  root.innerHTML = `<div class="fvee-trad__ring" role="menu" aria-label="${esc(title)}">
    ${items.map((it, i) => itemHtml(it, i, n)).join("")}
    <button type="button" class="fvee-trad__center" data-id="__center" aria-label="${esc(L(state.sub ? "FVEE.TokenRadial.Back" : "FVEE.TokenRadial.Close"))}"
      data-tooltip="${esc(L(state.sub ? "FVEE.TokenRadial.Back" : "FVEE.TokenRadial.Close"))}">
      <i class="fa-solid ${state.sub ? "fa-arrow-left" : "fa-xmark"}" inert></i><span class="fvee-trad__title">${esc(title)}</span></button>
  </div>`;
  place(root, hud);
  const buttons = [...root.querySelectorAll(".fvee-trad__item")];
  const titleEl = root.querySelector(".fvee-trad__title");
  const show = t => { titleEl.textContent = t; };
  buttons.forEach((b, i) => {
    const it = items[i];
    b.addEventListener("pointerenter", () => show(it.label));
    b.addEventListener("focus", () => { state.focus = i; if (state.quiet) state.quiet = false; else show(it.label); });
    b.addEventListener("pointerleave", () => show(title));
    b.addEventListener("click", ev => {
      ev.preventDefault(); ev.stopPropagation();
      state.focus = i;
      if (it.sub) { state.sub = it.id; state.focus = 0; draw(hud, el); focusItem(0); return; }
      it.run?.();
    });
  });
  root.querySelector(".fvee-trad__center").addEventListener("click", ev => {
    ev.preventDefault(); ev.stopPropagation();
    back(hud, el);
  });
  root.onkeydown = ev => {
    const i = buttons.indexOf(document.activeElement);
    if (["ArrowRight", "ArrowDown"].includes(ev.key)) { ev.preventDefault(); ev.stopPropagation(); focusItem(((i < 0 ? -1 : i) + 1) % n); }
    else if (["ArrowLeft", "ArrowUp"].includes(ev.key)) { ev.preventDefault(); ev.stopPropagation(); focusItem((i <= 0 ? n : i) - 1); }
    else if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); back(hud, el); }
  };
  if (hadFocus) focusItem(Math.min(state.focus, n - 1));
}

function focusItem(i) {
  document.querySelectorAll(`#${ROOT_ID} .fvee-trad__item`)[i]?.focus();
}

function back(hud, el) {
  if (state.sub) {
    const from = state.sub;
    state.sub = from === "conditionsMore" ? "conditions" : from === "movement" ? "more" : null;
    draw(hud, el);
    const idx = [...document.querySelectorAll(`#${ROOT_ID} .fvee-trad__item`)].findIndex(b => b.dataset.id === from);
    focusItem(Math.max(0, idx));
  } else close(hud);
}

function onRender(hud, element) {
  if (!element || !radialEnabled()) { element?.classList.remove("fvee-hud-radial"); removeRadial(); return; }
  const token = hud.object;
  if (!token) return;
  if (state.classicFor === token.id) { element.classList.remove("fvee-hud-radial"); return; }
  if (state.classicFor) state.classicFor = null;
  element.classList.add("fvee-hud-radial");
  const fresh = !document.getElementById(ROOT_ID) || state.tokenId !== token.id;
  draw(hud, element);
  if (fresh) { state.quiet = true; focusItem(0); }
  panHook ??= Hooks.on("canvasPan", () => {
    const root = document.getElementById(ROOT_ID);
    const h = canvas.hud?.token;
    if (root && h?.rendered) place(root, h);
  });
}

export function registerTokenRadialHooks() {
  // Dopo gli altri hook (nomi dei pulsanti, condizioni in elenco, «Miniatura»)
  Hooks.on("renderTokenHUD", (hud, element) => queueMicrotask(() => queueMicrotask(() => onRender(hud, element))));
  Hooks.on("closeTokenHUD", () => { removeRadial(); state.tokenId = null; state.sub = null; state.classicFor = null; });
}
