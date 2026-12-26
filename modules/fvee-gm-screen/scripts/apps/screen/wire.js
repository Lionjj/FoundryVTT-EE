/** Parte di gm-screen.js, divisa in v0.88.0: funzioni chiamate con this = finestra della scheda. */
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../../constants.js";
import { ClientProfile } from "../../../../fvee-core/scripts/client-profile.js";
import { API } from "../../../../fvee-core/scripts/api.js";
import { COMBAT_ACTIONS, combatContext, isCombatActor, combatState, noticesFor } from "../gm-combat.js";
import { getPartyActors, getPartyMember } from "../../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { partySummary } from "../gm-party.js";
import { getPrefs, patchPrefs, pushRecent } from "../gm-prefs.js";
import { wireRules, renderSearchStart, renderSecretHistory } from "../gm-general.js";
import { RULES_IT } from "../../../../fvee-core/scripts/data/rules-it.js";
import { SEARCH_KINDS, search, describe, sendToChat, searchIndex, openFull } from "../../../../fvee-core/scripts/apps/gm-search.js";
import { DC_TABLE, NAME_STYLES, TREASURE_TIERS, rollChoices, secretGroupRoll, randomNames, rollTreasure } from "../gm-tools.js";
import { ALL_SIDES, ApplicationV2, COLUMNS, HandlebarsApplicationMixin, L, MODES, RULES, TP, hideRuler, modesNow, norm, secretHistory, sidesNow } from "./shared.js";
import { onCombatTable, onHide, onOpenActor, onPartyExh, onPartyInsp, onPartyMore, onPartyRest, onScreenMode, onSelectCol, onSideCol, onToggleHeight } from "./actions.js";
import { makeDraggable } from "../gm-screen.js";

export function sWireRules() {
  wireRules(this.element.querySelector('.fvee-gm-col[data-col="rules"]'));
}

/** Ricerca: risultati mentre si scrive, riassunto al clic, invio in chat, apertura scheda. */
export function wireSearch() {
  const col = this.element.querySelector('.fvee-gm-col[data-col="search"]');
  const input = col?.querySelector(".fvee-gm-search-q");
  if (!input) return;
  const status = col.querySelector(".fvee-gm-search-status");
  const list = col.querySelector(".fvee-gm-col__body > .fvee-gm-results");   // non quello (nascosto) dei mostri della scena, che viene prima
  const detail = col.querySelector(".fvee-gm-detail");
  const start = col.querySelector(".fvee-gm-search-start");
  let lastTrigger = null;

  const renderStart = () => renderSearchStart(start);
  renderStart();

  let waiting = false;
  const run = async () => {
    const q = input.value.trim();
    detail.hidden = true;
    list.hidden = false;
    list.replaceChildren();
    start.hidden = !!q;
    if (!q) { status.textContent = ""; renderStart(); return; }   // v0.77.0: il segnaposto del campo lo dice già
    status.textContent = L("FVEE.GM.Searching");
    const results = await search(q, this.searchKind, 40, { quick: true });   // alla prima ricerca bastano i nomi: il resto arriva da solo
    if (input.value.trim() !== q) return; // nel frattempo l'utente ha scritto altro
    status.textContent = results.length ? game.i18n.format("FVEE.GM.Found", { n: results.length }) : L("FVEE.GM.NoMatch");
    if (results.partial) {
      status.textContent += ` ${L("FVEE.PSearch.Partial")}`;
      if (!waiting) {
        waiting = true;
        Hooks.once("fveeSearchReady", async () => {
          waiting = false;
          if (!input.isConnected || !detail.hidden) return;   // sta leggendo una voce: non si tocca nulla
          const at = list.contains(document.activeElement) ? document.activeElement.dataset.uuid : null;
          await run();
          if (at) list.querySelector(`[data-uuid="${CSS.escape(at)}"]`)?.focus();
        });
      }
    }
    list.replaceChildren();
    for (const r of results) {
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = `fvee-gm-result is-${r.kind}`;
      b.dataset.uuid = r.uuid;
      if (r.img) {
        const img = document.createElement("img");
        img.src = r.img; img.alt = ""; img.width = 28; img.height = 28; img.loading = "lazy";
        b.append(img);
      }
      const txt = document.createElement("span");
      txt.className = "fvee-gm-result__txt";
      const name = document.createElement("strong");
      name.textContent = r.name;
      const meta = document.createElement("small");
      meta.textContent = [r.meta, r.source].filter(Boolean).join(" · ");
      txt.append(name, meta);
      b.append(txt);
      makeDraggable(b, r, this);
      li.append(b);
      list.append(li);
    }
  };
  const debounced = foundry.utils.debounce(run, 200);
  input.addEventListener("input", debounced);
  input.addEventListener("keydown", ev => {
    if (ev.key === "Enter") { ev.preventDefault(); list.querySelector("button")?.click(); }
  });
  input.addEventListener("focus", () => searchIndex(), { once: true }); // prepara l'indice in anticipo

  col.querySelector(".fvee-gm-kinds").addEventListener("click", ev => {
    const b = ev.target.closest("[data-kind]");
    if (!b) return;
    this.searchKind = b.dataset.kind;
    for (const k of col.querySelectorAll("[data-kind]")) k.setAttribute("aria-checked", String(k === b));
    run();
  });

  col.addEventListener("click", async ev => {
    const chip = ev.target.closest("[data-search-q]");
    if (chip) { input.value = chip.dataset.searchQ; input.focus(); run(); return; }
    const res = ev.target.closest(".fvee-gm-result");
    if (res) {
      lastTrigger = res.dataset.uuid;
      const q = input.value.trim();
      if (q) patchPrefs(p => { p.recentSearch = pushRecent(p.recentSearch, q, 6); });
      status.textContent = L("FVEE.GM.Loading");
      const data = await describe(res.dataset.uuid);
      if (!data) { status.textContent = L("FVEE.GM.NoMatch"); return; }
      detail.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/gm-screen/search-detail.hbs`, data);
      list.hidden = true;
      start.hidden = true;
      detail.hidden = false;
      status.textContent = data.name;
      col.querySelector(".fvee-gm-col__body").scrollTop = 0;
      detail.querySelector(".fvee-gm-detail__name")?.focus();
      return;
    }
    const act = ev.target.closest("[data-gm-search]");
    if (!act) return;
    const what = act.dataset.gmSearch;
    if (what === "back") {
      detail.hidden = true;
      list.hidden = false;
      status.textContent = "";
      if (!input.value.trim()) { start.hidden = false; renderStart(); }
      const sel = `[data-uuid="${CSS.escape(lastTrigger ?? "")}"]`;
      (list.querySelector(sel) ?? start.querySelector(sel))?.focus();
    } else if (what === "chat") {
      act.disabled = true;
      await sendToChat(act.dataset.uuid);
      act.disabled = false;
      ui.notifications.info(L("FVEE.GM.Sent"));
    } else if (what === "open") {
      await openFull(act.dataset.uuid);
    }
  });
}

/** Strumenti: tutto resta nello schermo (nessun messaggio in chat). */
export function wireTools() {
  const col = this.element.querySelector('.fvee-gm-col[data-col="tools"]');
  if (!col) return;
  const esc = foundry.utils.escapeHTML;
  const dcInput = col.querySelector(".fvee-gm-roll-dc");
  // Storico dei tiri segreti: gli ultimi 5 sotto il risultato (dopo un ridisegno anche l'ultimo va qui)
  let shownKey = null;
  const renderHistory = () => renderSecretHistory(col.querySelector(".fvee-gm-rollhist"), secretHistory, shownKey);
  renderHistory();
  col.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-gm-tool]");
    if (!b) return;
    const tool = b.dataset.gmTool;
    if (tool === "dc") {
      dcInput.value = b.dataset.dc;
      dcInput.focus();
    } else if (tool === "roll") {
      const sel = col.querySelector(".fvee-gm-roll-what");
      const dc = dcInput.value ? Number(dcInput.value) : NaN;
      b.disabled = true;
      const rows = await secretGroupRoll(sel.value, dc);
      b.disabled = false;
      const out = col.querySelector(".fvee-gm-rollout");
      if (!rows.length) { out.innerHTML = `<li class="fvee-gm-empty">${esc(L("FVEE.GM.NoParty"))}</li>`; return; }
      const what = sel.selectedOptions[0]?.textContent ?? "";
      out.innerHTML = rows.map(r => {
        const verdict = r.pass === null ? "" : (r.pass ? `<span class="is-pass">✓ ${esc(L("FVEE.GM.Pass"))}</span>` : `<span class="is-fail">✗ ${esc(L("FVEE.GM.Fail"))}</span>`);
        const nat = r.crit ? `<em class="is-crit">20!</em>` : (r.fumble ? `<em class="is-fumble">1!</em>` : "");
        const passive = r.passive !== null ? `<small>${esc(L("FVEE.GM.Passive"))} ${r.passive}</small>` : "";
        return `<li class="${r.pass === false ? "is-failed" : ""}"><img src="${esc(r.img)}" alt="" width="24" height="24">
          <span class="fvee-gm-rollout__name">${esc(r.name)}</span>${passive}
          <b title="d20 ${r.nat} ${esc(r.mod)}">${r.total}</b>${nat}${verdict}</li>`;
      }).join("");
      out.setAttribute("aria-label", `${what}${Number.isFinite(dc) ? ` · ${L("FVEE.GM.DC")} ${dc}` : ""}`);
      shownKey = Date.now();
      secretHistory.unshift({ key: shownKey, what, dc, time: new Date().toLocaleTimeString(game.i18n.lang, { hour: "2-digit", minute: "2-digit" }),
        rows: rows.map(r => ({ name: r.name, total: r.total, pass: r.pass })) });
      secretHistory.length = Math.min(secretHistory.length, 6);
      renderHistory();
    } else if (tool === "names") {
      const style = col.querySelector(".fvee-gm-name-style").value;
      col.querySelector(".fvee-gm-names").innerHTML = randomNames(style).map(n => `<li>${esc(n)}</li>`).join("");
    } else if (tool === "loot") {
      const tier = col.querySelector(".fvee-gm-loot-tier").value;
      b.disabled = true;
      const r = await rollTreasure(tier, b.dataset.mode);
      b.disabled = false;
      const items = r.items?.length
        ? `<ul>${r.items.map(i => `<li><button type="button" data-gm-tool="openItem" data-uuid="${esc(i.uuid)}"><img src="${esc(i.img)}" alt="" width="22" height="22"> ${esc(i.name)} <small>${esc(i.rarityLabel)}</small></button></li>`).join("")}</ul>`
        : (b.dataset.mode === "hoard" ? `<p class="fvee-gm-hint">${esc(L("FVEE.GM.NoMagic"))}</p>` : "");
      col.querySelector(".fvee-gm-lootout").innerHTML =
        `<p class="fvee-gm-coins"><i class="fa-solid fa-coins" inert></i> <b>${esc(r.coins)}</b> <small>(${esc(r.formula)})</small></p>${items}`;
    } else if (tool === "openItem") {
      (await fromUuid(b.dataset.uuid))?.sheet?.render(true);
    }
  });
}

export function wireTurnStrip() {
  const list = this.element.querySelector(".fvee-gm-combat__list");
  if (!list) return;
  const edge = () => {
    const strip = list.scrollWidth > list.clientWidth + 2;
    list.classList.toggle("has-more", strip && list.scrollLeft + list.clientWidth < list.scrollWidth - 2);
  };
  list.addEventListener("scroll", edge, { passive: true });
  this._stripRO?.disconnect();
  this._stripRO = new ResizeObserver(() => {
    edge();
    const cur = list.querySelector(".fvee-gm-turn.is-current");
    if (cur && list.scrollWidth > list.clientWidth + 2) {
      const l = cur.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft, r = l + cur.offsetWidth;
      if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollLeft = Math.max(0, l - 8);
    }
  });
  this._stripRO.observe(list);
}

export function watchNarrow() {
  const el = this.element;
  let probe = el.querySelector(":scope > .fvee-gm-head__probe");
  if (!probe) { probe = document.createElement("div"); probe.className = "fvee-gm-head__probe"; probe.setAttribute("aria-hidden", "true"); el.append(probe); }
  const check = () => {
    const need = probe.offsetWidth; if (!need) return;
    const narrow = window.innerWidth < need;
    el.classList.toggle("is-narrow", narrow);
    if (narrow !== !!this._narrow) {
      this._narrow = narrow;
      if (!this.modeCols.includes(this.col)) this.col = this.modeCols[0];
      // testata: schede della modalità e menu a tendina (stretto) o schede delle modalità (largo)
      this.render({ parts: ["head"] }).then(() => applyLayout.call(this));
    }
  };
  if (!this._narrowRO) {
    this._narrowRO = new ResizeObserver(check);
    window.addEventListener("resize", check, { passive: true });
  }
  this._narrowRO.disconnect(); this._narrowRO.observe(probe);
  check();
}

export function applyLayout() {
  const el = this.element;
  el.dataset.mode = this.mode;
  el.toggleAttribute("data-side", this.mode === "combat" && !!this.side);
  for (const c of el.querySelectorAll(".fvee-gm-col")) {
    c.classList.toggle("is-active", c.dataset.col === this.col);
    c.classList.toggle("is-side", this.mode === "combat" && c.dataset.col === this.side);
  }
}
