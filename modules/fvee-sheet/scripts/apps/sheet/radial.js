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
import { onAddClassOnly, onAddLevel, onAddQtyStep, onCoinApply, onCoinPreset, onDeleteItem, onEditCoin, onLevelDown, onLevelUp, onOpenEdit, onQtyStep, onSaveEdit, onSpellsOnlyReady, onTogglePrepared } from "./edit.js";
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sections.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./actions.js";

export function radialContext(eco, spells, actionGroups = []) {
  if (!eco?.eco || !this.actor.isOwner) return null;
  if (!game.settings.get(MODULE_ID, "radialMenu")) return { on: false, invite: !game.settings.get(MODULE_ID, "radialInviteDismissed") };
  const L = k => game.i18n.localize(k);
  const sectors = eco.eco.slots.map(sl => {
    const why = eco.ecoBlock?.[sl.key];
    // Attacco extra: l'Azione è spesa ma restano attacchi con arma
    if (sl.key === "action" && eco.ecoFreeAttack) return { key: sl.key, label: L(sl.label), shape: sl.shape,
      state: game.i18n.format("FVEE.Radial.AttacksLeft", { n: eco.eco.attacks?.left ?? 1 }), off: false };
    const state = sl.used ? L("FVEE.Radial.Used") : why ? why : (sl.multi ? `${sl.left}/${sl.max}` : L("FVEE.Radial.Ready"));
    return { key: sl.key, label: L(sl.label), shape: sl.shape, state, off: sl.used || !!why };
  });
  // v0.60.0: Bersaglio (dopo la Reazione, in basso). Con la mappa spenta Foundry non ha segnalini da mirare.
  const mapOn = !!canvas?.ready && !!canvas.tokens;
  const tRows = (eco.targets ?? []).flatMap(g => g.rows.map(r => ({ ...r, group: g.key })));
  sectors.push({ key: "target", label: L("FVEE.Target.Title"), icon: "fa-solid fa-crosshairs",
    state: !mapOn ? L("FVEE.Radial.NeedMap") : (eco.targetName ?? L("FVEE.Target.None")),
    off: !mapOn || !tRows.length, on: !!eco.targetName });
  const mv = eco.eco.move;
  sectors.push({ key: "move", label: L("FVEE.Radial.Move"), icon: "fa-solid fa-person-running",
    state: `${mv.left} / ${Math.round(Number(mv.max) || 0)} ${mv.unit}`, off: !eco.ecoMyTurn || !mv.pct });
  if (spells && !spells.empty) {
    const free = (spells.slots ?? []).reduce((n, x) => n + (Number(x.value) || 0), 0);
    sectors.push({ key: "spells", label: L("FVEE.Radial.Spells"), icon: "fa-solid fa-wand-magic-sparkles",
      state: spells.slots?.length ? game.i18n.format("FVEE.Radial.SlotsFree", { n: free }) : L("FVEE.Radial.CantripsOnly"), off: false });
  }
  const around = list => list.forEach((x, i) => { x.span = +(360 / list.length).toFixed(3); x.angle = +(-90 + i * x.span).toFixed(3); });
  around(sectors);
  // Anello 2: al massimo 7 azioni + «Tutte nella lista» (oltre 8 spicchi non stanno bene su un telefono)
  // a zoom alto (dal 150%) meno fette, così le scritte restano più grandi
  const MAX = ClientProfile.scale() >= 1.5 ? 5 : 7, isGM = game.user.isGM;
  const opt = (e, gkey) => {
    const why = e.free ? null : eco.ecoBlock?.[gkey];
    const uses = e.uses ? `${e.uses.value}/${e.uses.max}` : "";
    return { name: e.name, img: e.img, itemId: e.itemId, activityId: e.activityId ?? "",
      act: e.activityId ? "useActivity" : "useItem",
      // nello spicchio c'è poco spazio: il motivo lungo resta nella lista, qui «usata» o «non ora»
      state: why && !e.readyRelease ? L(eco.eco.slots.find(x => x.key === gkey)?.used ? "FVEE.Radial.Used" : "FVEE.Radial.NotNow")
        : (e.spellTag || uses || e.damage || e.toHit || ""),
      rank: ["attack", "spell", "feature", "item"].indexOf(e.kind ?? "item"),
      // attacchi e incantesimi con tiro per colpire o tiro salvezza: senza bersaglio la ruota lo chiede prima
      needsTarget: e.kind === "attack" || (e.kind === "spell" && !!(e.toHit || e.save)),
      disabled: !!why && !isGM && !e.readyRelease,
      // il Master può forzare (con conferma): lo spicchio resta toccabile ma si vede «usata»
      forced: !!why && isGM && !e.readyRelease };
  };
  const rings = [];
  for (const sec of sectors) {
    let opts = [];
    if (["action", "bonus", "reaction"].includes(sec.key)) opts = (actionGroups.find(g => g.key === sec.key)?.entries ?? []).map(e => opt(e, sec.key));
    else if (sec.key === "spells") opts = actionGroups.flatMap(g => g.entries.filter(e => e.kind === "spell").map(e => opt(e, g.key)));
    else continue;
    if (!opts.length) continue;   // niente da mettere nell'anello 2: lo spicchio porta alla lista come prima
    // Prima attacchi e incantesimi, poi privilegi, poi oggetti (Razioni e Corda in fondo); quelle usabili ora davanti
    opts.sort((x, y) => (x.disabled - y.disabled) || (x.rank - y.rank));
    const shown = opts.slice(0, MAX);
    const more = opts.length - shown.length;
    const list = [...shown, { all: true, key: sec.key, name: more ? game.i18n.format("FVEE.Radial.More", { n: more }) : L(sec.key === "spells" ? "FVEE.Radial.AllSpells" : "FVEE.Radial.AllList") }];
    around(list);
    sec.sub = true;
    rings.push({ key: sec.key, label: sec.label, opts: list, many: list.length > 5 });
  }
  // Anello del Bersaglio: i più vicini che vedi, poi gli altri; «Nessuno» (toglie / continua senza) e la lista completa
  if (mapOn && tRows.length) {
    const MAXT = MAX - 1;
    const opts = tRows.slice(0, MAXT).map(r => ({ target: true, tokenId: r.tokenId, name: r.name, img: r.img, on: r.on,
      disabled: !r.canTarget, state: [r.distText, r.seen ? "" : L("FVEE.Radial.Unseen"), r.group === "others" ? L("FVEE.Radial.Ally") : ""].filter(Boolean).join(" · ") }));
    opts.push({ none: true, name: L("FVEE.Radial.NoTarget") });
    opts.push({ all: true, key: "target", name: tRows.length > MAXT ? game.i18n.format("FVEE.Radial.More", { n: tRows.length - MAXT }) : L("FVEE.Radial.AllList") });
    around(opts);
    sectors.find(x => x.key === "target").sub = true;
    rings.push({ key: "target", label: L("FVEE.Target.Title"), opts, many: opts.length > 5 });
  }
  return { on: true, sectors, rings, open: !!this._fveeRadialOpen };
}

export function radialToggle(open, { focus = true } = {}) {
  const root = this.element;
  const ring = root?.querySelector(".fvee-radial__ring"), fab = root?.querySelector(".fvee-radial__fab");
  if (!ring) return;
  this._fveeRadialOpen = open;
  ring.hidden = !open;
  fab?.setAttribute("aria-expanded", String(open));
  if (open) radialShow.call(this, "1", { focus });
  else if (focus) fab?.focus();
}

/** Mostra l'anello 1 o l'anello 2 di uno spicchio (senza ridisegnare la scheda). */
export function radialShow(which, { focus = true, from = null } = {}) {
  const ring = this.element?.querySelector(".fvee-radial__ring");
  if (!ring) return;
  this._fveeRadialRing = which;
  if (which !== "target") this._fveeRadialPending = null;   // si lascia l'anello del bersaglio: niente azione in sospeso
  for (const w of ring.querySelectorAll(".fvee-radial__wheel")) w.hidden = w.dataset.ring !== which;
  const wheel = ring.querySelector(`.fvee-radial__wheel[data-ring="${which}"]`);
  // Al centro il nome dell'anello; se un attacco aspetta il bersaglio: «Bersaglio per Dardo»
  const cap = wheel?.querySelector(".fvee-radial__center small");
  const pend = which === "target" ? this._fveeRadialPending : null;
  if (cap) cap.textContent = pend ? game.i18n.format("FVEE.Radial.TargetFor", { name: pend.name }) : (wheel.dataset.label ?? "");
  ring.setAttribute("aria-label", cap?.textContent || wheel?.dataset.label || "");
  if (!focus) return;
  const back = from && wheel?.querySelector(`.fvee-radial__item[data-key="${from}"]`);
  (back ?? wheel?.querySelector(".fvee-radial__item:not(.is-off):not(:disabled)") ?? wheel?.querySelector(".fvee-radial__item:not(:disabled)"))?.focus();
}

/** Tastiera nell'anello: frecce per girare, Esc per chiudere (il fuoco torna al pulsante). */
export function wireRadial() {
  const ring = this.element?.querySelector(".fvee-radial__ring");
  if (!ring) return;
  if (this._fveeRadialOpen) {
    radialToggle.call(this, true, { focus: false });
    if (this._fveeRadialRing && this._fveeRadialRing !== "1") radialShow.call(this, this._fveeRadialRing, { focus: false });
  }
  ring.addEventListener("keydown", ev => {
    const items = [...ring.querySelectorAll(".fvee-radial__wheel:not([hidden]) .fvee-radial__item:not(:disabled)")];
    const i = items.indexOf(document.activeElement);
    if (ev.key === "Escape") {
      ev.preventDefault(); ev.stopPropagation();
      // Esc nell'anello 2 torna all'anello 1; nell'anello 1 chiude
      if (this._fveeRadialRing && this._fveeRadialRing !== "1") radialShow.call(this, "1", { from: this._fveeRadialRing });
      else radialToggle.call(this, false);
      return;
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
    if (step && items.length) { ev.preventDefault(); items[(Math.max(i, 0) + step + items.length) % items.length].focus(); }
  });
  // Tocco sul fondo scuro (fuori dagli spicchi): si chiude
  ring.addEventListener("pointerdown", ev => { if (ev.target === ring) radialToggle.call(this, false); });
  // Un'azione vera dell'anello 2 (stesso «Usa» della lista): l'anello si chiude, poi parte l'azione
  ring.addEventListener("click", ev => {
    const use = ev.target.closest(".fvee-radial__opt[data-action^='use']");
    if (!use || use.disabled) return;
    // v0.60.0: attacco o incantesimo senza bersaglio → prima l'anello dei nemici, poi l'azione
    if (use.dataset.needsTarget && !game.user.targets?.size && ring.querySelector('.fvee-radial__wheel[data-ring="target"]')) {
      ev.stopPropagation(); ev.preventDefault();
      const from = this._fveeRadialRing;
      radialShow.call(this, "target", { focus: false });
      this._fveeRadialPending = { itemId: use.dataset.itemId, activityId: use.dataset.activityId, name: use.dataset.name, from };
      radialShow.call(this, "target");
      return;
    }
    radialToggle.call(this, false, { focus: false });
  });
}

export function onRadialOpen() { radialToggle.call(this, !this._fveeRadialOpen); }

export function onRadialClose() { radialToggle.call(this, false); }

export function onRadialBack() {
  // Dall'anello del bersaglio chiesto da un attacco si torna all'anello di quell'attacco
  const p = this._fveeRadialPending;
  if (p?.from && p.from !== "1") radialShow.call(this, p.from);
  else radialShow.call(this, "1", { from: this._fveeRadialRing });
}

/** Usa l'azione rimasta in sospeso in attesa del bersaglio (stesso flusso di «Usa»). */
export function radialUsePending() {
  const p = this._fveeRadialPending;
  this._fveeRadialPending = null;
  radialToggle.call(this, false, { focus: false });
  if (!p) return;
  const item = this.actor.items.get(p.itemId);
  const activity = item?.system.activities?.get(p.activityId);
  guardUse.call(this, item, activity ?? item?.system?.activities?.contents?.[0] ?? null).then(ok => {
    if (!ok) return;
    if (activity) activity.use();
    else item?.use();
  });
}

/** Fetta di un nemico: lo sceglie come bersaglio (uno alla volta, come T su Foundry). */
export function onRadialTarget(event, target) {
  const id = target.dataset.tokenId;
  if (this._fveeRadialPending) {
    canvas.tokens?.setTargets([id], { mode: "replace" });
    radialUsePending.call(this);
    return;
  }
  this._fveeRadialRing = "1";   // dopo il ridisegno si torna all'anello 1, con il nome del bersaglio nella fetta
  radialShow.call(this, "1", { from: "target" });
  toggleTarget(id);
}

/** «Nessuno»: toglie il bersaglio, oppure fa partire l'attacco in sospeso senza bersaglio. */
export function onRadialNoTarget() {
  if (this._fveeRadialPending) { radialUsePending.call(this); return; }
  canvas.tokens?.setTargets([], { mode: "replace" });
  radialShow.call(this, "1", { from: "target" });
}

export async function onRadialPick(event, target) {
  const k = target.dataset.key;
  // Passo 3: se lo spicchio ha azioni vere, si apre l'anello 2 (salvo «Tutte nella lista», che porta alla lista)
  if (!target.dataset.all && this.element.querySelector(`.fvee-radial__wheel[data-ring="${k}"]`)) { radialShow.call(this, k); return; }
  radialToggle.call(this, false, { focus: false });
  if (k === "spells") { activateTab.call(this, "spells", { focus: true }); return; }
  activateTab.call(this, "combat");
  if (k === "target") {
    this._fveeTgtOpen = true;
    await this.render();
    const list = this.element.querySelector(".fvee-tgt");
    list?.scrollIntoView({ block: "start", behavior: "instant" });
    list?.querySelector(".fvee-tgt__row:not(:disabled)")?.focus({ preventScroll: true });
    return;
  }
  const root = this.element;
  if (k === "move") {
    const sec = root.querySelector('section[data-section="combat.turn"]');
    if (sec?.classList.contains("is-collapsed")) setSection.call(this, sec, true);
    const bar = sec?.querySelector(".fvee-eco__move") ?? sec;
    bar?.scrollIntoView({ block: "center", behavior: "instant" });
    bar?.querySelector("button, [tabindex]")?.focus({ preventScroll: true });
    return;
  }
  this._fveeActFilter = k;
  await this.render();
  const grp = this.element.querySelector(`details.fvee-group--${k}`);
  if (grp && !grp.open) grp.open = true;
  // Nessuna azione di quel tipo: si vede «Nessuna … per ora» e il fuoco va su «Mostra tutto»
  const where = grp?.querySelector("summary") ?? this.element.querySelector('[data-action="actFilter"][data-key=""]');
  (grp ?? where)?.scrollIntoView({ block: grp ? "start" : "center", behavior: "instant" });
  where?.focus({ preventScroll: true });
}

export async function onRadialEnable() {
  await game.settings.set(MODULE_ID, "radialMenu", true);
  await this.render();
  this.element?.querySelector(".fvee-radial__fab")?.focus();
}

export async function onRadialDismiss() {
  await game.settings.set(MODULE_ID, "radialInviteDismissed", true);
  await this.render();
}

export function onActFilter(event, target) {
  const k = target.dataset.key || null;
  this._fveeActFilter = (k && this._fveeActFilter !== k) ? k : null;
  this.render();
}
