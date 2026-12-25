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
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sections.js";

export function requireOwner() {
  if (this.actor.isOwner) return true;
  ui.notifications.warn(game.i18n.localize("FVEE.Sheet.NoPermission"));
  return false;
}

export function sHpAmount() {
  const input = this.element.querySelector('[name="hpAmount"]');
  const n = Math.floor(Number(input?.value));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function onRollAbility(event, target) {
  this.actor.rollAbilityCheck({ ability: target.dataset.ability, event });
}

export function onRollSave(event, target) {
  this.actor.rollSavingThrow({ ability: target.dataset.ability, event });
}

export function onRollSkill(event, target) {
  this.actor.rollSkill({ skill: target.dataset.skill, event });
}

export function onRollInit() {
  this.actor.rollInitiativeDialog();
}

export function onRollDeath(event) {
  this.actor.rollDeathSave({ event });
}

export async function onUseActivity(event, target) {
  const item = this.actor.items.get(target.dataset.itemId);
  const activity = item?.system.activities?.get(target.dataset.activityId);
  if (!(await guardUse.call(this, item, activity))) return;
  if (activity) activity.use({ event });
  else item?.use({ event });
}

export async function onUseItem(event, target) {
  const item = this.actor.items.get(target.dataset.itemId);
  if (!(await guardUse.call(this, item, item?.system?.activities?.contents?.[0] ?? null))) return;
  item?.use({ event });
}

export async function guardUse(item, activity) {
  const type = activity?.activation?.type;
  if (!item || !type || !["action", "bonus", "reaction"].includes(type)) return true;
  if (Economy.releaseAllowed?.(activity)) return true;
  const why = blockReason(this.actor, type, undefined, activity);
  if (!why) return true;
  if (!game.user.isGM) { ui.notifications.warn(game.i18n.localize(why)); return false; }
  return !!(await foundry.applications.api.DialogV2.confirm({
    window: { title: "FVEE.Economy.GmForceTitle", icon: "fa-solid fa-ban" },
    position: { width: Math.min(460, (window.visualViewport?.width ?? window.innerWidth) - 16) },
    classes: ["fvee-mapask"],
    content: `<p><b>${foundry.utils.escapeHTML(item.name)}</b>: ${game.i18n.localize(why)}</p><p>${game.i18n.localize("FVEE.Economy.GmForceText")}</p>`,
    yes: { label: "FVEE.Economy.GmForceYes", icon: "fa-solid fa-dice-d20" },
    no: { label: "FVEE.Edit.Cancel", default: true },
    rejectClose: false
  }));
}

export async function onDamage() {
  if (!requireOwner.call(this)) return;
  const n = sHpAmount.call(this);
  if (n) await this.actor.applyDamage(n);
}

/** v0.80.1: punti ferita temporanei (non si sommano: dnd5e tiene il valore più alto) */
export async function onTempHp() {
  if (!requireOwner.call(this)) return;
  const n = sHpAmount.call(this);
  if (!n) return;
  if (typeof this.actor.applyTempHP === "function") await this.actor.applyTempHP(n);
  else await this.actor.update({ "system.attributes.hp.temp": Math.max(n, Number(this.actor.system.attributes?.hp?.temp) || 0) });
}

/** v0.80.3: lo scudo apre (o chiude) la «box» dei PF temporanei: il numero al centro e il pulsante Cura (che diventa «Proteggi») */
export function onTempOpen() { tempBox.call(this); }

export function tempBox(force) {
  const hp = this.element?.querySelector(".fvee-hp");
  if (!hp) return;
  const open = force ?? !hp.classList.contains("is-temp");
  hp.classList.toggle("is-temp", open);
  hp.querySelector(".fvee-hp__shield")?.setAttribute("aria-expanded", open ? "true" : "false");
  const input = hp.querySelector('[name="hpAmount"]');
  if (input) {
    if (open) { input.setAttribute("aria-describedby", `${this.id}-tempask`); input.focus(); input.select?.(); }
    else input.removeAttribute("aria-describedby");
  }
  if (!open) hp.querySelector(".fvee-hp__shield")?.focus();
}

export async function onHeal() {
  if (!requireOwner.call(this)) return;
  if (this.element?.querySelector(".fvee-hp.is-temp")) {     // box dei temporanei aperta: «Proteggi»
    const n = sHpAmount.call(this);
    if (!n) return;
    tempBox.call(this, false);
    if (typeof this.actor.applyTempHP === "function") await this.actor.applyTempHP(n);
    else await this.actor.update({ "system.attributes.hp.temp": Math.max(n, Number(this.actor.system.attributes?.hp?.temp) || 0) });
    return;
  }
  const n = sHpAmount.call(this);
  if (n) await this.actor.applyDamage(-n);
}

export function onHpStep(event, target) {
  const input = this.element.querySelector('[name="hpAmount"]');
  if (!input) return;
  input.value = String(Math.max(1, (Math.floor(Number(input.value)) || 0) + Number(target.dataset.step)));
}

export function onShortRest() {
  if (requireOwner.call(this)) this.actor.shortRest();
}

export function onLongRest() {
  if (requireOwner.call(this)) this.actor.longRest();
}

export async function onToggleEquip(event, target) {
  if (!requireOwner.call(this)) return;
  const item = this.actor.items.get(target.dataset.itemId);
  if (item) await item.update({ "system.equipped": !item.system.equipped });
}

export async function onToggleAttune(event, target) {
  if (!requireOwner.call(this)) return;
  const item = this.actor.items.get(target.dataset.itemId);
  if (item) await item.update({ "system.attuned": !item.system.attuned });
}

export async function onToggleEffect(event, target) {
  if (!requireOwner.call(this)) return;
  const effect = fromUuidSync(target.dataset.uuid);
  if (effect) await effect.update({ disabled: !effect.disabled });
}

/** Copertura sul proprio personaggio (il Master la vede negli Avvisi; si toglie quando il token si muove). */
export async function onCoverSet(event, target) {
  if (!requireOwner.call(this)) return;
  await setCover(this.actor, target.dataset.cover || "");
}

export async function onToggleInspiration() {
  if (!requireOwner.call(this)) return;
  await this.actor.update({ "system.attributes.inspiration": !this.actor.system.attributes.inspiration });
}

export async function onSetExhaustion(event, target) {
  if (!requireOwner.call(this)) return;
  const level = Number(target.dataset.level);
  const current = Number(this.actor.system.attributes.exhaustion) || 0;
  // Clic sul livello attuale = scendi di uno (così si può tornare a 0)
  const next = level === current ? level - 1 : level;
  await this.actor.update({ "system.attributes.exhaustion": Math.max(0, next) });
}

export function onSelectTab(event, target) {
  activateTab.call(this, target.dataset.tab);
}

export function onOpenItem(event, target) {
  this.actor.items.get(target.dataset.itemId)?.sheet?.render({ force: true });
}

export function onOpenStandard() {
  const sheet = this.actor.sheet;
  sheet._fveeBypass = true; // evita la riapertura automatica della vista accessibile
  sheet.render({ force: true });
}
