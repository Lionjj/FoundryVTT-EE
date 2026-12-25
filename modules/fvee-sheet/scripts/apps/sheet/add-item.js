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
import { onEndTurn, onReadyDrop, onReadyNotNow, onReadyPick, onReadyPrepare, onReadyRelease, onUndoMove, readyContext, readyResult } from "./turn.js";
import { onActFilter, onRadialBack, onRadialClose, onRadialDismiss, onRadialEnable, onRadialNoTarget, onRadialOpen, onRadialPick, onRadialTarget, radialContext, radialShow, radialToggle, radialUsePending, wireRadial } from "./radial.js";
import { onAddClassOnly, onAddLevel, onAddQtyStep, onCoinApply, onCoinPreset, onDeleteItem, onEditCoin, onLevelDown, onLevelUp, onOpenEdit, onQtyStep, onSaveEdit, onSpellsOnlyReady, onTogglePrepared } from "./edit.js";
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sections.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./actions.js";

export async function openOverlay(kind, arg = null, { trigger = null, restore = false } = {}) {
  const box = this.element?.querySelector(".fvee-detail");
  if (!box) return;
  const base = { appId: this.id, canEdit: this.actor.isOwner, full: ClientProfile.get().simplificationLevel === "full" };
  let template, ctx;
  if (kind === "item") {
    const d = await getItemDetail(this.actor, arg);
    if (!d) return closeOverlay.call(this);
    template = "item-detail"; ctx = { ...base, d };
  } else if (kind === "add") {
    const kind = this._fveeAddKind ?? "item";
    const hasClass = Object.keys(this.actor.spellcastingClasses ?? {}).length > 0;
    template = "add-item"; ctx = { ...base, query: this._fveeAddQuery ?? "", qty: this._fveeAddQty ?? 1,
      kind, isItem: kind === "item", isSpell: kind === "spell",
      title: `FVEE.Edit.AddTitle${kind === "item" ? "" : kind === "spell" ? "Spell" : "Feat"}`,
      icon: { item: "fa-sack", spell: "fa-wand-sparkles", feat: "fa-medal" }[kind],
      placeholder: `FVEE.Edit.SearchPlaceholder${kind === "item" ? "" : kind === "spell" ? "Spell" : "Feat"}`,
      hasClass, classOnly: hasClass && this._fveeClassOnly !== false,
      levels: [{ value: "", label: "FVEE.Edit.AllLevels", on: this._fveeAddLevel == null },
        ...Array.from({ length: 10 }, (_, l) => ({ value: String(l), label: l === 0 ? "FVEE.Sheet.Cantrips" : `${l}°`, on: this._fveeAddLevel === l }))] };
  } else if (kind === "coin") {
    const coin = getCurrency(this.actor).find(c => c.key === arg);
    if (!coin) return closeOverlay.call(this);
    template = "coin-edit"; ctx = { ...base, coin, presets: [1, 5, 10, 50, 100] };
  } else if (kind === "edit") {
    const draft = this._fveeEditDraft ?? {};
    const groups = getEditableFields(this.actor).map(g => ({
      ...g, fields: g.fields.map(f => ({ ...f, value: (f.path in draft) ? draft[f.path] : f.value }))
    }));
    template = "edit-values"; ctx = { ...base, groups, levelClasses: this.actor.type === "character" ? classesOf(this.actor) : [] };
  } else return;

  box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/partials/${template}.hbs`, ctx);
  box.hidden = false;
  box.dataset.kind = kind;
  this.element.classList.add("fvee-detail-open");
  this._fveeOverlay = { kind, arg };
  if (trigger) this._fveeOverlayReturn = selectorFor(trigger);
  box.onkeydown = ev => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation(); // Esc chiude il riquadro, non la scheda
    closeOverlay.call(this);
  };
  if (kind === "add") wireAddPanel.call(this, box, restore);
  if (kind === "edit") {
    box.addEventListener("input", ev => {
      const path = ev.target.dataset?.path;
      if (!path) return;
      this._fveeEditDraft ??= {};
      this._fveeEditDraft[path] = ev.target.value;
    });
  }
  if (!restore) (box.querySelector("[data-autofocus]") ?? box.querySelector(".fvee-detail__back"))?.focus();
}

export function closeOverlay() {
  const box = this.element?.querySelector(".fvee-detail");
  if (box) { box.hidden = true; box.replaceChildren(); delete box.dataset.kind; }
  this.element?.classList.remove("fvee-detail-open");
  const back = this._fveeOverlayReturn;
  this._fveeOverlay = null;
  this._fveeOverlayReturn = null;
  this._fveeEditDraft = null;
  this._fveeAddQuery = null;
  // Il focus torna dove era il giocatore
  if (back) this.element?.querySelector(back)?.focus();
}

/** Selettore stabile per ritrovare il pulsante di partenza dopo un nuovo render. */
export function selectorFor(el) {
  const a = el.dataset.action;
  if (el.dataset.itemId) return `[data-action="${a}"][data-item-id="${el.dataset.itemId}"]`;
  if (el.dataset.coin) return `[data-action="${a}"][data-coin="${el.dataset.coin}"]`;
  return `[data-action="${a}"]`;
}

export function onShowItem(event, target) {
  openOverlay.call(this, "item", target.dataset.itemId, { trigger: target });
}

export function onCloseDetail() {
  closeOverlay.call(this);
}

/** Collega la ricerca del pannello "Aggiungi oggetto". */
export function wireAddPanel(box, restore) {
  const input = box.querySelector('input[name="addQuery"]');
  const qty = box.querySelector('input[name="addQty"]');
  let timer = null;
  const run = () => renderResults.call(this, box, input.value);
  input?.addEventListener("input", () => {
    this._fveeAddQuery = input.value;
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });
  // Invio = aggiungi il primo risultato
  input?.addEventListener("keydown", ev => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    box.querySelector(".fvee-result")?.click();
  });
  qty?.addEventListener("input", () => { this._fveeAddQty = Math.max(1, Math.floor(Number(qty.value)) || 1); });
  if (restore && input) {
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
  run();
}

export async function renderResults(box, query) {
  const list = box.querySelector(".fvee-results");
  const custom = box.querySelector('[data-action="addCustom"]');
  if (!list) return;
  const q = query.trim();
  if (custom) {
    custom.hidden = !q;
    const label = custom.querySelector(".fvee-addcustom__name");
    if (label) label.textContent = q;
  }
  const kind = this._fveeAddKind ?? "item";
  const filtered = kind === "spell" && (this._fveeAddLevel != null);
  if (q.length < 2 && !filtered) {
    list.replaceChildren();
    const hint = document.createElement("li");
    hint.className = "fvee-empty";
    hint.textContent = game.i18n.localize("FVEE.Edit.SearchHint");
    list.append(hint);
    return;
  }
  const results = await searchItems(q, { kind, actor: this.actor,
    level: kind === "spell" ? (this._fveeAddLevel ?? null) : null,
    classOnly: kind === "spell" && Object.keys(this.actor.spellcastingClasses ?? {}).length > 0 && this._fveeClassOnly !== false });
  if ((box.querySelector('input[name="addQuery"]')?.value ?? "").trim() !== q) return; // risposta superata
  list.replaceChildren();
  if (!results.length) {
    const none = document.createElement("li");
    none.className = "fvee-empty";
    none.textContent = game.i18n.localize("FVEE.Edit.NoResults");
    list.append(none);
    return;
  }
  for (const r of results) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fvee-result";
    btn.dataset.action = "addFromCompendium";
    btn.dataset.uuid = r.uuid;
    const img = document.createElement("img"); img.src = r.img; img.alt = ""; img.loading = "lazy";
    const text = document.createElement("span"); text.className = "fvee-result__text";
    const name = document.createElement("span"); name.className = "fvee-result__name"; name.textContent = r.name;
    const meta = document.createElement("span"); meta.className = "fvee-result__meta";
    meta.textContent = r.type === "spell"
      ? [r.level ? game.i18n.format("FVEE.Sheet.SpellLevel", { level: r.level }) : game.i18n.localize("FVEE.Sheet.Cantrips"), r.school ? game.i18n.localize(r.school) : "", r.source].filter(Boolean).join(" · ")
      : `${r.typeLabel} · ${r.source}`;
    if (r.mine) {
      const tag = document.createElement("span"); tag.className = "fvee-result__mine";
      tag.textContent = game.i18n.localize("FVEE.Edit.YourClass");
      name.append(" ", tag);
    }
    const owned = this.actor.items.some(i => i.type === r.type && i.name === r.name && r.type !== "consumable" && r.type !== "loot");
    if (owned) { btn.classList.add("is-owned"); meta.textContent += ` · ${game.i18n.localize("FVEE.Edit.AlreadyHave")}`; }
    text.append(name, meta);
    const plus = document.createElement("i"); plus.className = "fa-solid fa-plus fvee-result__add"; plus.inert = true;
    btn.append(img, text, plus);
    li.append(btn);
    list.append(li);
  }
}

/** Aggiunge (o somma alla pila esistente) e lo annuncia nel pannello. */
export async function addItemData(data, qty) {
  // Incantesimi e privilegi: niente quantità; dnd5e assegna da solo classe e preparazione (_preCreate)
  if (["spell", "feat"].includes(data.type)) {
    if (this.actor.items.some(i => i.type === data.type && i.name === data.name)) {
      const msg = game.i18n.format("FVEE.Edit.AlreadyHas", { name: data.name });
      ui.notifications.info(msg);
      const st = this.element?.querySelector(".fvee-addstatus"); if (st) st.textContent = msg;
      return;
    }
    await this.actor.createEmbeddedDocuments("Item", [data]);
    const msg = game.i18n.format("FVEE.Edit.AddedOne", { name: data.name });
    ui.notifications.info(msg);
    const st = this.element?.querySelector(".fvee-addstatus"); if (st) st.textContent = msg;
    return;
  }
  const stackable = ["consumable", "loot"].includes(data.type);
  const existing = stackable && this.actor.items.find(i => i.type === data.type && i.name === data.name);
  if (existing) await existing.update({ "system.quantity": (Number(existing.system.quantity) || 0) + qty });
  else {
    data.system ??= {};
    data.system.quantity = qty;
    if (data.system.equipped !== undefined) data.system.equipped = false;
    await this.actor.createEmbeddedDocuments("Item", [data]);
  }
  const msg = game.i18n.format("FVEE.Edit.Added", { name: data.name, qty });
  ui.notifications.info(msg);
  const status = this.element?.querySelector(".fvee-addstatus");
  if (status) status.textContent = msg;
}

export function sAddQty() {
  const v = Math.floor(Number(this.element?.querySelector('input[name="addQty"]')?.value));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

export function onOpenAddItem(event, target) {
  if (!requireOwner.call(this)) return;
  this._fveeAddQuery = "";
  this._fveeAddQty = 1;
  this._fveeAddKind = target.dataset.kind ?? "item";
  this._fveeAddLevel = null;
  openOverlay.call(this, "add", null, { trigger: target });
}

export async function onAddFromCompendium(event, target) {
  if (!requireOwner.call(this)) return;
  const doc = await fromUuid(target.dataset.uuid);
  if (!doc) return;
  const data = doc.toObject();
  delete data._id;
  data._stats ??= {};
  data._stats.compendiumSource = doc.uuid;
  await addItemData.call(this, data, sAddQty.call(this));
}

export async function onAddCustom() {
  if (!requireOwner.call(this)) return;
  const name = (this.element?.querySelector('input[name="addQuery"]')?.value ?? "").trim();
  if (!name) return;
  await addItemData.call(this, { name, type: "loot", system: {} }, sAddQty.call(this));
}

export function wireDrop() {
  const el = this.element;
  const editable = t => t?.closest?.("input, textarea, [contenteditable='true'], prose-mirror");
  el.addEventListener("dragover", ev => {
    if (!this.actor?.isOwner || editable(ev.target)) return;
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
    el.classList.add("fvee-drop-over");
  });
  el.addEventListener("dragleave", ev => { if (!el.contains(ev.relatedTarget)) el.classList.remove("fvee-drop-over"); });
  el.addEventListener("drop", async ev => {
    el.classList.remove("fvee-drop-over");
    if (!this.actor?.isOwner || editable(ev.target)) return;
    let data = null;
    try { data = JSON.parse(ev.dataTransfer?.getData("text/plain") || "null"); } catch { data = null; }
    if (data?.type !== "Item" || !data.uuid) return;
    ev.preventDefault();
    const doc = await fromUuid(data.uuid);
    if (!doc || doc.parent === this.actor) return;
    await addToActor(this.actor, doc);
  });
}
