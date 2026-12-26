/**
 * Schermo del Master → «Generale» (v0.51.0): Regole con sezioni a tendina, indice e recenti;
 * Ricerca con ricerche recenti e mostri della scena; storico dei tiri segreti.
 * Solo DOM e preferenze del dispositivo: provabile senza la classe dello schermo.
 */
import { getPrefs, patchPrefs, pushRecent } from "./gm-prefs.js";

const L = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
export const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Regole: sezioni a tendina (aperte/chiuse ricordate su questo dispositivo), indice «Vai a», voci recenti
 * (riga di altezza fissa: aggiungere una voce non sposta il testo che si sta leggendo) e filtro.
 */
const MAX_RECENT = 3;   // tante quante ne stanno in una riga della colonna: le più vecchie escono da sole
export function wireRules(col) {
  if (!col) return;

  const input = col?.querySelector(".fvee-gm-rules-q");
  if (!input) return;
  const body = col.querySelector(".fvee-gm-col__body");
  const jump = col.querySelector(".fvee-gm-rules-jump");
  const recentBox = col.querySelector(".fvee-gm-rules-recent");
  const recentList = recentBox.querySelector(".fvee-gm-rules-recent__list");
  const filtering = () => input.value.trim().length > 0;

  const renderRecent = () => {
    const chips = (getPrefs().recentRules ?? []).slice(0, MAX_RECENT).map(key => {
      const d = col.querySelector(`.fvee-gm-rule[data-rule="${CSS.escape(key)}"]`);
      if (!d) return null;
      const b = document.createElement("button");
      b.type = "button"; b.className = "fvee-gm-chip"; b.dataset.rulesOpen = key; b.textContent = d.dataset.title; b.dataset.tooltip = d.dataset.title;
      return b;
    }).filter(Boolean);
    // v0.77.0: la riga compare solo quando c'è qualcosa (niente segnaposto che occupa spazio)
    recentBox.hidden = !chips.length;
    recentList.replaceChildren(...chips);
  };
  renderRecent();

  const show = (el, focusSel) => {
    el.scrollIntoView({ block: "start" });
    el.querySelector(focusSel)?.focus({ preventScroll: true });
  };
  col.addEventListener("click", ev => {
    if (ev.target.closest("[data-rules-clear]")) {
      patchPrefs(p => { p.recentRules = []; }).then(() => { renderRecent(); input.focus({ preventScroll: true }); });
      return;
    }
    const j = ev.target.closest("[data-rules-jump]");
    if (j) {
      const sec = col.querySelector(`.fvee-gm-rules[data-section="${CSS.escape(j.dataset.rulesJump)}"]`);
      if (sec) { sec.open = true; show(sec, ":scope > summary"); }
      return;
    }
    const r = ev.target.closest("[data-rules-open]");
    if (r) {
      const d = col.querySelector(`.fvee-gm-rule[data-rule="${CSS.escape(r.dataset.rulesOpen)}"]`);
      if (!d) return;
      d.closest(".fvee-gm-rules").open = true;
      d.open = true;
      show(d, ":scope > summary");
    }
  });
  // toggle non risale: si ascolta in cattura. Durante il filtro non si salva niente.
  col.addEventListener("toggle", ev => {
    const d = ev.target;
    if (filtering()) return;
    if (d.matches?.(".fvee-gm-rules")) patchPrefs(p => { (p.rulesOpen ??= {})[d.dataset.section] = d.open; });
    else if (d.matches?.(".fvee-gm-rule") && d.open) patchPrefs(p => { p.recentRules = pushRecent(p.recentRules, d.dataset.rule, MAX_RECENT); }).then(renderRecent);
  }, true);

  const apply = () => {
    const words = norm(input.value).split(/\s+/).filter(Boolean);
    const open = getPrefs().rulesOpen ?? {};
    let any = false;
    for (const sec of col.querySelectorAll(".fvee-gm-rules")) {
      let secAny = false;
      for (const d of sec.querySelectorAll(".fvee-gm-rule")) {
        const hit = words.every(w => d.dataset.search.includes(w));
        d.hidden = !hit;
        d.open = words.length > 0 && hit;
        secAny ||= hit;
      }
      sec.hidden = !secAny;
      sec.open = words.length ? secAny : !!open[sec.dataset.section];
      any ||= secAny;
    }
    jump.hidden = words.length > 0;
    recentBox.hidden = words.length > 0 || !recentList.children.length;
    col.querySelector(".fvee-gm-rules-none").hidden = any;
    if (!words.length) body.scrollTop = 0;
  };
  input.addEventListener("input", foundry.utils.debounce(apply, 120));
}

/** Ricerca senza parole: ricerche recenti (chip) e mostri della scena (stessi pulsanti dei risultati). */
export function renderSearchStart(start) {
  if (!start) return;

    const recent = getPrefs().recentSearch ?? [];
    const rBox = start.querySelector(".fvee-gm-search-start__recent");
    rBox.querySelector(".fvee-gm-search-start__chips").replaceChildren(...recent.map(q => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "fvee-gm-chip"; b.dataset.searchQ = q; b.textContent = q;
      return b;
    }));
    rBox.hidden = !recent.length;
    // Mostri della scena: uno per nome (i token dello stesso mostro non si ripetono)
    const seen = new Set(), rows = [];
    for (const t of canvas.scene?.tokens ?? []) {
      const a = t.actor;
      if (!a || a.type !== "npc" || seen.has(t.name)) continue;
      seen.add(t.name);
      rows.push({ uuid: a.uuid, name: t.name, img: a.img, meta: game.i18n.format("FVEE.Sheet.CR", { cr: a.system?.details?.cr ?? "?" }) });
      if (rows.length >= 12) break;
    }
    const sBox = start.querySelector(".fvee-gm-search-start__scene");
    sBox.querySelector("ul").replaceChildren(...rows.map(r => {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button"; b.className = "fvee-gm-result is-monster"; b.dataset.uuid = r.uuid;
      const img = document.createElement("img"); img.src = r.img; img.alt = ""; img.width = 28; img.height = 28; img.loading = "lazy";
      const txt = document.createElement("span"); txt.className = "fvee-gm-result__txt";
      const n = document.createElement("strong"); n.textContent = r.name;
      const m = document.createElement("small"); m.textContent = r.meta;
      txt.append(n, m); b.append(img, txt); li.append(b);
      return li;
    }));
    sBox.hidden = !rows.length;
}

/** Tiri segreti precedenti (al massimo 5, escluso quello mostrato sopra). */
export function renderSecretHistory(box, history, shownKey) {
  if (!box) return;

    const list = history.filter(h => h.key !== shownKey).slice(0, 5);
    box.hidden = !list.length;
    box.querySelector(".fvee-gm-rollhist__n").textContent = list.length ? `(${list.length})` : "";
    box.querySelector(".fvee-gm-rollhist__list").innerHTML = list.map(h => `<li><span class="fvee-gm-rollhist__what"><b>${esc(h.what)}</b>${Number.isFinite(h.dc) ? ` · ${esc(L("FVEE.GM.DC"))} ${h.dc}` : ""} <small>${esc(h.time)}</small></span>
      <span class="fvee-gm-rollhist__rows">${h.rows.map(r => `<span class="${r.pass === false ? "is-fail" : r.pass ? "is-pass" : ""}">${esc(r.name)} <b>${r.total}</b>${r.pass === null ? "" : (r.pass ? " ✓" : " ✗")}</span>`).join("")}</span></li>`).join("");
}
