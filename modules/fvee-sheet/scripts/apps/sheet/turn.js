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
import { onActFilter, onRadialBack, onRadialClose, onRadialDismiss, onRadialEnable, onRadialNoTarget, onRadialOpen, onRadialPick, onRadialTarget, radialContext, radialShow, radialToggle, radialUsePending, wireRadial } from "./radial.js";
import { onAddClassOnly, onAddLevel, onAddQtyStep, onCoinApply, onCoinPreset, onDeleteItem, onEditCoin, onLevelDown, onLevelUp, onOpenEdit, onQtyStep, onSaveEdit, onSpellsOnlyReady, onTogglePrepared } from "./edit.js";
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sections.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./actions.js";

export async function onEndTurn(event, target) {
  const combat = game.combats?.active;
  const c = combatantOf(this.actor, combat);
  if (!combat?.started || !c || combat.combatant?.id !== c.id) return;
  if (!target.classList.contains("is-confirm")) {
    target.classList.add("is-confirm");
    const label = target.querySelector(".fvee-endturn__label");
    const old = label?.textContent;
    if (label) label.textContent = game.i18n.localize("FVEE.Economy.EndTurnConfirm");
    setTimeout(() => { if (target.isConnected) { target.classList.remove("is-confirm"); if (label) label.textContent = old; } }, 4000);
    return;
  }
  target.disabled = true;
  await combat.nextTurn();
}

/** Annulla l'ultimo spostamento del proprio token (torna indietro e riprende il movimento). */
export async function onUndoMove(event, target) {
  target.disabled = true;
  await Economy.undoMove(combatantOf(this.actor));
}

export function readyContext(actor, actionGroups) {
  const combat = game.combats?.active;
  const c = combat?.started ? combatantOf(actor, combat) : null;
  if (!c || !actor.isOwner) return { ready: null, readyCan: false, readyPicking: false };
  const r = getReady(c);
  const myTurn = combat.combatant?.id === c.id;
  const readyCan = !r && myTurn && !blockReason(actor, "action", combat);
  const readyPicking = readyCan && !!this._fveeReadyPick;
  if (!readyCan) this._fveeReadyPick = false;
  for (const g of actionGroups) for (const e of g.entries) {
    e.canPrepare = readyPicking && g.key === "action";
    e.readyRelease = !!r?.releasing && e.itemId === r.itemId && (!r.activityId || !e.activityId || e.activityId === r.activityId);
  }
  // Scatenata: in cima la sola azione da usare (anche un incantesimo, che non è nella lista delle azioni)
  const releaseEntry = r?.releasing ? { itemId: r.itemId, activityId: r.activityId, name: r.name } : null;
  return { ready: r ? { ...r, canRelease: canRelease(c), myTurn } : null, readyCan, readyPicking, releaseEntry, readyCombatantId: c.id };
}

export function onReadyPick() {
  this._fveeReadyPick = !this._fveeReadyPick;
  this._fveeActFilter = this._fveeReadyPick ? "action" : null;   // si prepara un'Azione: mostro solo quelle
  this.render();
}

/** Esito delle richieste al Master: avviso solo se non è andata. */
export function readyResult(res) {
  if (res?.ok) return;
  const why = game.i18n.localize(`FVEE.Ready.Why.${res?.reason ?? "noReply"}`);
  ui.notifications.warn(game.i18n.format("FVEE.Ready.NotDone", { why }));
}

export async function onReadyPrepare(event, target) {
  const c = combatantOf(this.actor);
  const item = this.actor.items.get(target.dataset.itemId);
  if (!c || !item) return;
  if (!game.users.activeGM) return readyResult({ ok: false, reason: "nogm" });
  target.disabled = true;
  let spell = null;
  if (item.type === "spell") {
    // Incantesimo: lo lancio adesso trattenuto (slot scelto nella finestra di dnd5e, concentrazione)
    const act = item.system.activities?.get(target.dataset.activityId) ?? item.system.activities?.contents?.[0];
    try { spell = await holdSpell(this.actor, item, act); }
    catch (err) { console.error("dnd-foundryvtt-ee | incantesimo trattenuto", err); ui.notifications.error(game.i18n.localize("FVEE.Ready.SpellError")); }
    if (!spell) { target.disabled = false; return; }
  }
  const res = await requestReady("prepare", { combatantId: c.id, itemId: item.id, activityId: target.dataset.activityId || null, spell });
  // Il Master non l'ha segnata: la concentrazione trattenuta non serve più (lo slot è già speso: lo dico)
  if (!res?.ok && spell?.effectId) {
    await this.actor.effects.get(spell.effectId)?.delete();
    if (spell.level) ui.notifications.warn(game.i18n.localize("FVEE.Ready.SlotSpent"));
  }
  this._fveeReadyPick = false;
  if (res?.ok) this._fveeTab = "combat";   // il riquadro «Azione preparata» è lì
  readyResult(res);
  this.render();
}

export async function onReadyRelease(event, target) {
  target.disabled = true;
  readyResult(await requestReady("release", { combatantId: combatantOf(this.actor)?.id }));
  this.render();
}

export async function onReadyNotNow(event, target) {
  target.disabled = true;
  readyResult(await requestReady("notNow", { combatantId: combatantOf(this.actor)?.id }));
  this.render();
}

export async function onReadyDrop(event, target) {
  target.disabled = true;
  readyResult(await requestReady("drop", { combatantId: combatantOf(this.actor)?.id }));
  this.render();
}
