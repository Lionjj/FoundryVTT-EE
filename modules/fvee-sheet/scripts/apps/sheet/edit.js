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
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sections.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./actions.js";

/** «Solo pronti ora»: preferenza di questo dispositivo, vale per tutte le schede. */
export async function onSpellsOnlyReady() {
  await game.settings.set(MODULE_ID, "spellsOnlyReady", !game.settings.get(MODULE_ID, "spellsOnlyReady"));
  await this.render();
  this.element?.querySelector('[data-action="spellsOnlyReady"]')?.focus({ preventScroll: true });   // la tastiera resta sul pulsante
}

/** Prepara / togli dalla preparazione (dnd5e: system.prepared 1/0; «sempre preparati» non si toccano). */
export async function onTogglePrepared(event, target) {
  if (!requireOwner.call(this)) return;
  const item = this.actor.items.get(target.dataset.itemId);
  if (item?.type !== "spell" || Number(item.system.prepared) === 2) return;
  const fromDetail = !!target.closest(".fvee-detail");
  await item.update({ "system.prepared": Number(item.system.prepared) === 1 ? 0 : 1 });
  if (fromDetail) closeOverlay.call(this);   // tolto da «Cosa fa?»: si torna alla lista, dove ora è tra i non preparati
}

/** Filtri del pannello «Aggiungi incantesimo»: livello e lista della classe. */
export function onAddLevel(event, target) {
  const v = target.dataset.level;
  this._fveeAddLevel = v === "" ? null : Number(v);
  const box = this.element?.querySelector(".fvee-detail");
  box?.querySelectorAll('[data-action="addLevel"]').forEach(b => {
    const on = b === target; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on));
  });
  if (box) renderResults.call(this, box, box.querySelector('input[name="addQuery"]')?.value ?? "");
}

export function onAddClassOnly(event, target) {
  this._fveeClassOnly = this._fveeClassOnly === false;
  target.classList.toggle("is-on", this._fveeClassOnly);
  target.setAttribute("aria-pressed", String(this._fveeClassOnly));
  const box = this.element?.querySelector(".fvee-detail");
  if (box) renderResults.call(this, box, box.querySelector('input[name="addQuery"]')?.value ?? "");
}

export function onAddQtyStep(event, target) {
  const input = this.element?.querySelector('input[name="addQty"]');
  if (!input) return;
  input.value = String(Math.max(1, (Math.floor(Number(input.value)) || 1) + Number(target.dataset.step)));
  this._fveeAddQty = Number(input.value);
}

export function onEditCoin(event, target) {
  if (!requireOwner.call(this)) return;
  openOverlay.call(this, "coin", target.dataset.coin, { trigger: target });
}

export function onCoinPreset(event, target) {
  const input = this.element?.querySelector('input[name="coinAmount"]');
  if (!input) return;
  input.value = target.dataset.value;
  input.focus();
}

export async function onCoinApply(event, target) {
  if (!requireOwner.call(this)) return;
  const key = target.dataset.coin;
  const amount = Math.floor(Number(this.element?.querySelector('input[name="coinAmount"]')?.value));
  if (!Number.isFinite(amount) || amount <= 0) return ui.notifications.warn(game.i18n.localize("FVEE.Edit.CoinInvalid"));
  const current = Number(this.actor.system.currency?.[key]) || 0;
  const sign = Number(target.dataset.sign);
  const label = game.i18n.localize(CONFIG.DND5E.currencies?.[key]?.abbreviation ?? key);
  if (sign < 0 && amount > current) {
    return ui.notifications.warn(game.i18n.format("FVEE.Edit.CoinNotEnough", { have: current, coin: label }));
  }
  await this.actor.update({ [`system.currency.${key}`]: current + sign * amount });
  ui.notifications.info(game.i18n.format(sign > 0 ? "FVEE.Edit.CoinAdded" : "FVEE.Edit.CoinSpent", { amount, coin: label }));
  closeOverlay.call(this);
}

export function onOpenEdit(event, target) {
  if (!requireOwner.call(this)) return;
  this._fveeEditDraft = {};
  openOverlay.call(this, "edit", null, { trigger: target });
}

/** «Sali di livello»: con più classi chiede quale; poi la finestra degli avanzamenti di dnd5e. */
export async function onLevelUp(event, target) {
  if (!requireOwner.call(this)) return;
  target.disabled = true;
  try { await levelUp(this.actor); } finally { target.disabled = false; }
}

/** «Togli un livello» (solo in Modifica): conferma di dnd5e su cosa annullare. */
export async function onLevelDown(event, target) {
  if (!requireOwner.call(this)) return;
  const id = target.dataset.classId;
  closeOverlay.call(this);
  await changeLevel(this.actor, id, -1);
}

export async function onSaveEdit() {
  if (!requireOwner.call(this)) return;
  const update = {};
  for (const input of this.element.querySelectorAll(".fvee-detail [data-path]")) {
    const raw = input.value.trim();
    if (raw === "") {
      if (input.dataset.nullable) update[input.dataset.path] = null;
      continue; // campo vuoto non annullabile: si lascia com'era
    }
    let n = Math.floor(Number(raw));
    if (!Number.isFinite(n)) continue;
    if (input.min !== "") n = Math.max(Number(input.min), n);
    if (input.max !== "") n = Math.min(Number(input.max), n);
    update[input.dataset.path] = n;
  }
  // Scrive solo ciò che è cambiato davvero
  const changed = Object.fromEntries(Object.entries(update)
    .filter(([path, v]) => foundry.utils.getProperty(this.actor._source, path) !== v));
  closeOverlay.call(this);
  if (!Object.keys(changed).length) return;
  await this.actor.update(changed);
  ui.notifications.info(game.i18n.localize("FVEE.Edit.Saved"));
}

export async function onQtyStep(event, target) {
  if (!requireOwner.call(this)) return;
  const item = this.actor.items.get(target.dataset.itemId);
  if (!item) return;
  const next = Math.max(0, (Number(item.system.quantity) || 0) + Number(target.dataset.step));
  await item.update({ "system.quantity": next });
}

export async function onDeleteItem(event, target) {
  if (!requireOwner.call(this)) return;
  const item = this.actor.items.get(target.dataset.itemId);
  if (!item) return;
  const ok = await foundry.applications.api.DialogV2.confirm({
    window: { title: game.i18n.localize("FVEE.Edit.RemoveTitle"), icon: "fa-solid fa-trash" },
    content: `<p class="fvee-confirm">${game.i18n.format("FVEE.Edit.RemoveConfirm", { name: foundry.utils.escapeHTML(item.name) })}</p>`,
    yes: { label: game.i18n.localize("FVEE.Edit.RemoveYes"), icon: "fa-solid fa-trash" },
    no: { label: game.i18n.localize("FVEE.Edit.Cancel"), default: true },
    classes: ["fvee-dialog"]
  });
  if (!ok) return;
  closeOverlay.call(this);
  await item.delete();
  ui.notifications.info(game.i18n.format("FVEE.Edit.Removed", { name: item.name }));
}
