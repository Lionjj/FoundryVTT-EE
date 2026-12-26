/** Parte della scheda (accessible-sheet.js), divisa in v0.88.0: funzioni chiamate con this = finestra della scheda. */
import { levelInfo, classesOf, levelUp, changeLevel } from "../../rules/level-up.js";
import { playerSearchOn, addToActor } from "../../../../fvee-core/scripts/apps/search-shared.js";
import { API, callApi } from "../../../../fvee-core/scripts/api.js";
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../../constants.js";
import { FveeApplication } from "../../../../fvee-core/scripts/apps/base-app.js";
import { ClientProfile } from "../../../../fvee-core/scripts/client-profile.js";
import { ThemeManager } from "../../../../fvee-core/scripts/themes.js";
import { CompactMode } from "../../../../fvee-core/scripts/ui/compact-mode.js";
import {
  isCompatible, getVitals, getAbilities, getSkills, getActionGroups, getResources, getSpells,
  getDetails, getPassives, getTraits, getFeatures, getInventory, getSpellcasting, getUnpreparedSpells,
  getEffects, getBiography, getIdentity, getItemDetail, PHYSICAL_TYPES, getCurrency, getEditableFields
} from "../../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { Economy, getEconomy, combatantOf, blockReason, attackChain } from "../../../../fvee-core/scripts/rules/economy.js";
import { Concentration, getConcentration } from "../../../../fvee-core/scripts/rules/concentration.js";
import { playerTargets, toggleTarget } from "../../../../fvee-core/scripts/rules/targets.js";
import { coverOf, coverChoices, setCover, isCoverEffect } from "../../../../fvee-core/scripts/rules/cover.js";
import { recentRolls } from "../../../../fvee-core/scripts/rules/roll-feed.js";
import { getReady, canRelease, requestReady, holdSpell } from "../../../../fvee-core/scripts/rules/ready-action.js";
import { ADD_KINDS, ActorSheetV2, HandlebarsApplicationMixin, INDEX, INSP_FX, JUMP_MIN, SECTION_CLOSED_BY_DEFAULT, SHAPES, classListIds, inClassList, inspirationFx, itemIndex, norm, scaledWidth, searchItems, sheetHeight } from "./shared.js";
import { addItemData, closeOverlay, onAddCustom, onAddFromCompendium, onCloseDetail, onOpenAddItem, onShowItem, openOverlay, renderResults, sAddQty, selectorFor, wireAddPanel, wireDrop } from "./add-item.js";
import { onEndTurn, onReadyDrop, onReadyNotNow, onReadyPick, onReadyPrepare, onReadyRelease, onUndoMove, readyContext, readyResult } from "./turn.js";
import { onActFilter, onRadialBack, onRadialClose, onRadialDismiss, onRadialEnable, onRadialNoTarget, onRadialOpen, onRadialPick, onRadialTarget, radialContext, radialShow, radialToggle, radialUsePending, wireRadial } from "./radial.js";
import { onAddClassOnly, onAddLevel, onAddQtyStep, onCoinApply, onCoinPreset, onDeleteItem, onEditCoin, onLevelDown, onLevelUp, onOpenEdit, onQtyStep, onSaveEdit, onSpellsOnlyReady, onTogglePrepared } from "./edit.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./actions.js";

/** Cambia scheda (tab) senza ridisegnare; la scelta resta su questo dispositivo. */
export function activateTab(id, { focus = false } = {}) {
  const root = this.element;
  if (!root?.querySelector(`.fvee-tabpanel[data-tab="${id}"]`)) return;
  this._fveeTab = id;
  for (const btn of root.querySelectorAll(".fvee-tab")) {
    const on = btn.dataset.tab === id;
    btn.classList.toggle("is-active", on);
    btn.setAttribute("aria-selected", String(on));
    btn.tabIndex = on ? 0 : -1;
    if (on && focus) btn.focus();
  }
  for (const panel of root.querySelectorAll(".fvee-tabpanel")) panel.hidden = panel.dataset.tab !== id;
  // Riporta in vista l'inizio della scheda: colonna principale (schermo largo) o pagina unica
  const main = root.querySelector(".fvee-sheet__main");
  const layout = root.querySelector(".fvee-sheet__layout");
  if (main && getComputedStyle(main).overflowY === "auto") main.scrollTop = 0;
  else if (layout && main && layout.scrollTop > main.offsetTop) layout.scrollTop = main.offsetTop;
  game.settings.set(MODULE_ID, "sheetTab", id);
}

/** Aperta? Scelta salvata su questo dispositivo, altrimenti quella di partenza. */
export function sectionOpen(key) {
  const state = game.settings.get(MODULE_ID, "sheetSections") ?? {};
  return typeof state[key] === "boolean" ? state[key] : !SECTION_CLOSED_BY_DEFAULT.has(key);
}

/** Salva le scelte (più sezioni in un colpo solo: una sola scrittura). */
export function saveSections(changes) {
  const state = { ...(game.settings.get(MODULE_ID, "sheetSections") ?? {}), ...changes };
  game.settings.set(MODULE_ID, "sheetSections", state);
}

/** Apre/chiude una sezione senza ridisegnare la scheda. */
export function setSection(panel, open, { save = true } = {}) {
  panel.classList.toggle("is-collapsed", !open);
  panel.querySelector(":scope > .fvee-panel__title .fvee-panel__toggle")?.setAttribute("aria-expanded", String(open));
  if (save) saveSections({ [panel.dataset.section]: open });
  refreshJumpAll.call(this, panel.closest(".fvee-tabpanel"));
}

/** «Chiudi tutto» se almeno una è aperta, altrimenti «Apri tutto». */
export function refreshJumpAll(tabpanel) {
  const btn = tabpanel?.querySelector(".fvee-jump__all");
  if (!btn) return;
  const anyOpen = [...tabpanel.querySelectorAll(".fvee-panel[data-section]")].some(p => !p.classList.contains("is-collapsed"));
  btn.dataset.open = anyOpen ? "1" : "";
  btn.querySelector("span").textContent = game.i18n.localize(anyOpen ? "FVEE.Sections.CloseAll" : "FVEE.Sections.OpenAll");
  btn.querySelector("i").className = `fa-solid ${anyOpen ? "fa-angles-up" : "fa-angles-down"}`;
}

export function setupSections() {
  const root = this.element;
  const doc = root.ownerDocument;
  const mk = (tag, cls) => { const el = doc.createElement(tag); if (cls) el.className = cls; return el; };
  for (const panel of root.querySelectorAll(".fvee-panel[data-section]")) {
    const title = panel.querySelector(":scope > .fvee-panel__title");
    if (!title || title.querySelector(".fvee-panel__toggle")) continue;
    const key = panel.dataset.section;
    panel.id ||= `${this.id}-sec-${key.replace(/[^a-z0-9]+/gi, "-")}`;
    const open = panel.hasAttribute("data-force-open") || sectionOpen(key);
    // Il titolo diventa un pulsante (tastiera, lettori di schermo): icona + testo + conteggio + anteprima + freccia
    const btn = mk("button", "fvee-panel__toggle");
    btn.type = "button";
    btn.setAttribute("aria-controls", panel.id);
    btn.append(...title.childNodes);
    // il testo del titolo in un elemento suo: va a capo nella riga invece di spostarsi tutto sotto l'icona (titoli lunghi, telefono, 250%)
    for (const n of [...btn.childNodes]) if (n.nodeType === 3 && n.textContent.trim()) { const s = mk("span", "fvee-panel__label"); n.replaceWith(s); s.append(n); }
    const peek = (panel.dataset.peek ?? "").replace(/\s+/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").trim();
    if (peek) { const p = mk("span", "fvee-panel__peek"); p.textContent = peek; btn.append(p); }
    const chev = mk("i", "fa-solid fa-chevron-down fvee-panel__chev"); chev.setAttribute("inert", ""); btn.append(chev);
    title.append(btn);
    btn.addEventListener("click", () => setSection.call(this, panel, panel.classList.contains("is-collapsed")));
    panel.classList.toggle("is-collapsed", !open);
    btn.setAttribute("aria-expanded", String(open));
  }
  // Indice «Vai a» in cima a ogni scheda con abbastanza sezioni
  for (const tabpanel of root.querySelectorAll(".fvee-tabpanel")) {
    const panels = [...tabpanel.querySelectorAll(".fvee-panel[data-section]")];
    if (panels.length < JUMP_MIN || tabpanel.querySelector(":scope > .fvee-jump")) continue;
    const nav = mk("nav", "fvee-jump");
    nav.setAttribute("aria-label", game.i18n.localize("FVEE.Sections.JumpTo"));
    // v0.78.0: «Vai a» è un menu a scelta compatto (prima una fila di voci sotto le schede: due navigazioni una sopra l'altra)
    const select = mk("select", "fvee-jump__select");
    select.setAttribute("aria-label", game.i18n.localize("FVEE.Sections.JumpTo"));
    const first = mk("option"); first.value = ""; first.textContent = `${game.i18n.localize("FVEE.Sections.JumpTo")}…`; select.append(first);
    const jump = (panel) => {
      const btn = panel.querySelector(".fvee-panel__toggle");
      if (panel.classList.contains("is-collapsed")) setSection.call(this, panel, true);
      panel.scrollIntoView({ block: "start", behavior: "instant" });
      // La barra delle schede, se resta ferma in alto, non deve coprire il titolo raggiunto: misuro e correggo
      const bar = root.querySelector(".fvee-tabs");
      if (bar) {
        let sc = panel.parentElement;
        while (sc && sc !== root && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        const br = bar.getBoundingClientRect(), pr = panel.getBoundingClientRect(), sr = sc?.getBoundingClientRect();
        const overlap = br.bottom - pr.top + 8;
        if (sc && sc !== root && br.top < sr.top + sr.height / 2 && overlap > 8) sc.scrollTop -= overlap;
      }
      btn?.focus({ preventScroll: true });
    };
    for (const panel of panels) {
      const btn = panel.querySelector(".fvee-panel__toggle");
      const text = [...btn.childNodes].filter(n => n.nodeType === 3 || !n.matches?.(".fvee-count, .fvee-panel__peek, .fvee-panel__chev")).map(n => n.textContent).join(" ").replace(/\s+/g, " ").trim();
      const opt = mk("option"); opt.value = panel.dataset.section; opt.textContent = text; select.append(opt);
    }
    select.addEventListener("change", () => {
      const panel = panels.find(p => p.dataset.section === select.value);
      select.value = "";
      if (panel) jump(panel);
    });
    nav.append(select);
    const all = mk("button", "fvee-jump__all");
    all.type = "button"; all.append(mk("i"), mk("span"));
    all.addEventListener("click", () => {
      const open = !all.dataset.open;
      const changes = {};
      for (const p of panels) { setSection.call(this, p, open, { save: false }); changes[p.dataset.section] = open; }
      saveSections(changes);
    });
    nav.append(all);
    tabpanel.prepend(nav);
    refreshJumpAll.call(this, tabpanel);
  }
}
