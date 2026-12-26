/**
 * Scheda personaggio accessibile — due modi d'uso, stesso codice e stesso template:
 *
 * 1. AccessibleSheet (FINESTRA SEPARATA): si apre per sé dal pulsante EE, Alt+S o dal menu ⋮.
 *    Non cambia nulla per gli altri utenti.
 * 2. AccessibleActorSheet (SCHEDA REGISTRATA): selezionabile da "Configura scheda" del token/attore
 *    o come scheda predefinita. ATTENZIONE: Foundry salva questa scelta sull'attore
 *    (flags.core.sheetClass), quindi vale per tutti gli utenti che aprono quell'attore.
 *    Le preferenze di accessibilità (scala, contrasto, font, tema) restano comunque per-client.
 *
 * Le modifiche ai dati passano solo dalle normali azioni di gioco di dnd5e (tiri, attività,
 * danni/cure, riposi), esattamente come la scheda standard.
 */
import { levelInfo, classesOf, levelUp, changeLevel } from "../rules/level-up.js";
import { playerSearchOn, addToActor } from "../../../fvee-core/scripts/apps/search-shared.js";
import { API, callApi } from "../../../fvee-core/scripts/api.js";
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "../../../fvee-core/scripts/apps/base-app.js";
import { ClientProfile } from "../../../fvee-core/scripts/client-profile.js";
import { ThemeManager } from "../../../fvee-core/scripts/themes.js";
import { BootTimes } from "../../../fvee-core/scripts/perf/boot-times.js";
import { CompactMode } from "../../../fvee-core/scripts/ui/compact-mode.js";
import {
  isCompatible, getVitals, getAbilities, getSkills, getActionGroups, getResources, getSpells,
  getDetails, getPassives, getTraits, getFeatures, getInventory, getSpellcasting, getUnpreparedSpells,
  getEffects, getBiography, getIdentity, getItemDetail, PHYSICAL_TYPES, getCurrency, getEditableFields
} from "../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { Economy, getEconomy, combatantOf, blockReason, attackChain } from "../../../fvee-core/scripts/rules/economy.js";
import { Concentration, getConcentration } from "../../../fvee-core/scripts/rules/concentration.js";
import { playerTargets, toggleTarget } from "../../../fvee-core/scripts/rules/targets.js";
import { coverOf, coverChoices, setCover, isCoverEffect } from "../../../fvee-core/scripts/rules/cover.js";
import { recentRolls } from "../../../fvee-core/scripts/rules/roll-feed.js";
import { getReady, canRelease, requestReady, holdSpell } from "../../../fvee-core/scripts/rules/ready-action.js";

/* v0.81.0 — Animazione dell'ispirazione: una per classe (la classe di livello più alto). */
import { ADD_KINDS, ActorSheetV2, HandlebarsApplicationMixin, INDEX, INSP_FX, JUMP_MIN, SECTION_CLOSED_BY_DEFAULT, SHAPES, classListIds, inClassList, inspirationFx, breatheInspiration, itemIndex, norm, scaledWidth, searchItems, sheetHeight } from "./sheet/shared.js";
import { addItemData, closeOverlay, onAddCustom, onAddFromCompendium, onCloseDetail, onOpenAddItem, onShowItem, openOverlay, renderResults, sAddQty, selectorFor, wireAddPanel, wireDrop } from "./sheet/add-item.js";
import { onEndTurn, onReadyDrop, onReadyNotNow, onReadyPick, onReadyPrepare, onReadyRelease, onUndoMove, readyContext, readyResult } from "./sheet/turn.js";
import { onActFilter, onRadialBack, onRadialClose, onRadialDismiss, onRadialEnable, onRadialNoTarget, onRadialOpen, onRadialPick, onRadialTarget, radialContext, radialShow, radialToggle, radialUsePending, wireRadial } from "./sheet/radial.js";
import { onAddClassOnly, onAddLevel, onAddQtyStep, onCoinApply, onCoinPreset, onDeleteItem, onEditCoin, onLevelDown, onLevelUp, onOpenEdit, onQtyStep, onSaveEdit, onSpellsOnlyReady, onTogglePrepared } from "./sheet/edit.js";
import { syncPhoneBar } from "./sheet/phone-bar.js";
import { activateTab, refreshJumpAll, saveSections, sectionOpen, setSection, setupSections } from "./sheet/sections.js";
import { guardUse, onCoverSet, onDamage, onHeal, onHpStep, onLongRest, onOpenItem, onOpenStandard, onRollAbility, onRollDeath, onRollInit, onRollSave, onRollSkill, onSelectTab, onSetExhaustion, onShortRest, onTempHp, onTempOpen, onToggleAttune, onToggleEffect, onToggleEquip, onToggleInspiration, onUseActivity, onUseItem, requireOwner, sHpAmount, tempBox } from "./sheet/actions.js";
function AccessibleSheetMixin(Base) {
  return class AccessibleSheetBase extends Base {
    static BASE_WIDTH = 880;

    static DEFAULT_OPTIONS = {
      classes: ["fvee-app", "fvee-sheet"],
      window: { icon: "fa-solid fa-id-card", resizable: true },
      position: { height: "auto" },
      actions: {
        rollAbility: onRollAbility,
        rollSave: onRollSave,
        rollSkill: onRollSkill,
        rollInit: onRollInit,
        rollDeath: onRollDeath,
        useActivity: onUseActivity,
        useItem: onUseItem,
        damage: onDamage,
        heal: onHeal,
        tempHp: onTempHp,
        tempOpen: onTempOpen,
        hpStep: onHpStep,
        shortRest: onShortRest,
        longRest: onLongRest,
        openStandard: onOpenStandard,
        toggleEquip: onToggleEquip,
        toggleAttune: onToggleAttune,
        toggleEffect: onToggleEffect,
        toggleInspiration: onToggleInspiration,
        coverSet: onCoverSet,
        setExhaustion: onSetExhaustion,
        selectTab: onSelectTab,
        showItem: onShowItem,
        closeDetail: onCloseDetail,
        qtyStep: onQtyStep,
        openAddItem: onOpenAddItem,
        addFromCompendium: onAddFromCompendium,
        addCustom: onAddCustom,
        addQtyStep: onAddQtyStep,
        editCoin: onEditCoin,
        coinPreset: onCoinPreset,
        coinApply: onCoinApply,
        openEdit: onOpenEdit,
        levelUp: onLevelUp,
        openSearch: function () { callApi("openSearch", this.actor); },   // dal modulo «fvee-search»
        levelDown: onLevelDown,
        saveEdit: onSaveEdit,
        deleteItem: onDeleteItem,
        openItem: onOpenItem,
        togglePrepared: onTogglePrepared,
        actFilter: onActFilter,
        radialOpen: onRadialOpen,
        radialClose: onRadialClose,
        radialBack: onRadialBack,
        radialTarget: onRadialTarget,
        radialNoTarget: onRadialNoTarget,
        radialPick: onRadialPick,
        radialEnable: onRadialEnable,
        radialDismiss: onRadialDismiss,
        spellsOnlyReady: onSpellsOnlyReady,
        readyPick: onReadyPick,
        readyPrepare: onReadyPrepare,
        readyRelease: onReadyRelease,
        readyNotNow: onReadyNotNow,
        readyDrop: onReadyDrop,
        endTurn: onEndTurn,
        ecoUndoMove: onUndoMove,
        pickTarget: function (event, target) { this._fveeTgtOpen = false; toggleTarget(target.dataset.tokenId); },
        targetList: function () { this._fveeTgtOpen = !this._fveeTgtOpen; this.render(); },
        concRoll: function () { return Concentration.roll(this.actor); },
        concEnd: function () { return Concentration.end(this.actor); },
        concKeep: function () { return Concentration.dismiss(this.actor); },
        addLevel: onAddLevel,
        addClassOnly: onAddClassOnly,
        openPrefs: () => game.modules.get(MODULE_ID).api.openPreferences()
      }
    };

    static PARTS = {
      sheet: {
        template: `${TEMPLATE_PATH}/accessible-sheet.hbs`,
        templates: [`${TEMPLATE_PATH}/partials/action-row.hbs`, `${TEMPLATE_PATH}/partials/item-row.hbs`,
          `${TEMPLATE_PATH}/partials/item-detail.hbs`, `${TEMPLATE_PATH}/partials/add-item.hbs`,
          `${TEMPLATE_PATH}/partials/coin-edit.hbs`, `${TEMPLATE_PATH}/partials/edit-values.hbs`,
          `${CORE_TEMPLATE_PATH}/partials/economy.hbs`, `${CORE_TEMPLATE_PATH}/partials/concentration.hbs`, `${CORE_TEMPLATE_PATH}/partials/eco-tag.hbs`],
        // Foundry conserva lo scorrimento di questi contenitori tra un ridisegno e l'altro (filtri, gettoni, turni)
        scrollable: [".fvee-sheet__layout", ".fvee-sheet__side", ".fvee-sheet__main"]
      }
    };

    /** True se questa è la scheda registrata (scelta da "Configura scheda"). */
    get isRegistered() {
      return false;
    }

    /** True se questa scheda è mostrata a tutto schermo (modalità telefono). */
    get isFullscreen() {
      return CompactMode.isSheetFullscreen(this);
    }

    /** @override — a tutto schermo la scheda non si riduce a icona. */
    async minimize() {
      if (this.isFullscreen) return;
      return super.minimize();
    }

    /** @override — a tutto schermo la scheda è l'unica vista: Esc o "chiudi" non la fanno sparire. */
    async close(options = {}) {
      if (this.isFullscreen && !options.fveeForce) return this;
      return super.close(options);
    }

    /** Applica/rimuove la vista a tutto schermo senza ridisegnare. */
    syncFullscreen() {
      if (!this.element) return;
      const fs = this.isFullscreen;
      this.element.classList.toggle("fvee-fullscreen", fs);
      syncPhoneBar.call(this);
      if (!fs) {
        const view = this.element.ownerDocument?.defaultView ?? window;
        this.setPosition({ width: scaledWidth(this.constructor.BASE_WIDTH, view), height: sheetHeight(view) });
      }
    }

    /** Mostra in alto il risultato dell'ultimo tiro (utile sul telefono, dove la chat è nascosta). */
    showRoll({ title, total, detail }) {
      const banner = this.element?.querySelector(".fvee-rollbanner");
      if (!banner) return;
      banner.replaceChildren();
      const t = document.createElement("span"); t.className = "fvee-rollbanner__title"; t.textContent = title;
      const n = document.createElement("strong"); n.className = "fvee-rollbanner__total"; n.textContent = total;
      banner.append(t, n);
      if (detail) { const d = document.createElement("span"); d.className = "fvee-rollbanner__detail"; d.textContent = detail; banner.append(d); }
      banner.hidden = false;
      clearTimeout(this._fveeRollTimer);
      this._fveeRollTimer = setTimeout(() => { banner.hidden = true; }, 12000);
    }

    /* ======================================================================
       Riquadro sovrapposto (unico): "Cosa fa?", Aggiungi oggetto, Monete, Modifica valori.
       Resta aperto anche se la scheda si aggiorna (es. dopo aver usato o aggiunto un oggetto).
       ====================================================================== */

    /* ---------------- Passo 2: aggiungere oggetti ---------------- */

    /**
     * Termina il turno: primo tocco = «Tocca di nuovo per confermare» (4 s), secondo = Combat#nextTurn.
     * Così un tocco per sbaglio sul telefono non passa il turno.
     */

    /**
     * Azioni preparate: «Preparare» (mio turno, Azione libera) → le azioni si possono preparare;
     * se ne ho una: «Scatena» (usa la Reazione) / «Annulla»; scatenata: «Usa» sulla riga conta come Reazione.
     */

    /** Filtra «Cosa posso fare» per tipo d'azione; stesso tipo di nuovo (o «Mostra tutto») = tutta la lista. */
    /* ---------------- Fase 7, passo 2: menu rapido ad anello (preferenza del giocatore) ---------------- */

    /**
     * Anello 1: Azione, Bonus, Reazione, Movimento, Incantesimi con il loro stato. Solo in combattimento.
     * Anello 2 (passo 3): per Azione / Bonus / Reazione / Incantesimi le azioni vere del personaggio, le stesse dei
     * pulsanti «Usa» della lista (stesse regole: spente se ora non si può), più «Tutte nella lista».
     */

    /**
     * Passo 2: uno spicchio porta alla lista giusta (Azione/Bonus/Reazione = lista filtrata; Movimento = barra del
     * movimento; Incantesimi = scheda Incantesimi). Nel passo 3 lo sostituirà l'anello 2 con le opzioni concrete.
     */

    /* ---------------- Passo 3: monete ---------------- */

    /* ---------------- Passo 4: modifica valori ---------------- */

    /* ---------------- v0.65.0: livelli ---------------- */

    /* ---------------- Passo 1: quantità e rimozione ---------------- */

    /** @override */
    async _prepareContext(options) {
      BootTimes.step("data");
      const actor = this.actor;
      const groups = getActionGroups(actor);
      const actionGroups = [
        { key: "action", label: "FVEE.Economy.Action", hint: "FVEE.Economy.ActionHint" },
        { key: "bonus", label: "FVEE.Economy.Bonus", hint: "FVEE.Economy.BonusHint" },
        { key: "reaction", label: "FVEE.Economy.Reaction", hint: "FVEE.Economy.ReactionHint" },
        { key: "other", label: "FVEE.Economy.Other", hint: "" }
      ].map(g => ({ ...g, shape: SHAPES[g.key], entries: groups[g.key] })).filter(g => g.entries.length);
      // Dentro ogni gruppo: divisori per tipo (solo se ce n'è più d'uno); ogni gruppo è una tendina ricordata sul dispositivo
      const KINDS = ["attack", "spell", "feature", "item"];
      for (const g of actionGroups) {
        const parts = KINDS.map(k => ({ kind: k, label: `FVEE.Sheet.Kind.${k}`, entries: g.entries.filter(e => (e.kind ?? "item") === k) })).filter(p => p.entries.length);
        g.parts = parts;
        g.divided = parts.length > 1 && g.entries.length >= 6;   // v0.80.0: con poche voci i divisori sono solo rumore
        g.open = sectionOpen(`combat.grp.${g.key}`);
      }
      // Filtro della lista: clic su Azione / Azione bonus / Reazione (di nuovo = tutto)
      // Vale anche se quel tipo non ha voci: la scheda lo dice invece di ignorare il tocco
      const actFilter = ["action", "bonus", "reaction", "other"].includes(this._fveeActFilter) ? this._fveeActFilter : null;
      const actFilterEmpty = !!actFilter && !actionGroups.some(g => g.key === actFilter);
      for (const g of actionGroups) g.shown = !actFilter || g.key === actFilter;
      const filterChips = actionGroups.map(g => ({ key: g.key, label: g.label, shape: g.shape, count: g.entries.length, on: g.key === actFilter }));

      // Livello di semplificazione di QUESTO client: le parti pesanti si calcolano solo se servono
      const profile = ClientProfile.get();
      const level = profile.simplificationLevel;
      const showEssential = level !== "minimal";
      const full = level === "full";

      const d = getDetails(actor);
      // Chi possiede il personaggio vede sempre «Incantesimi» e «Privilegi», anche vuoti: così può aggiungerne
      const ownsPc = actor.isOwner && actor.type === "character";
      const spells = getSpells(actor, { force: ownsPc && showEssential });
      // «Solo pronti ora» (Il Mind Flayer): via quelli senza slot/usi e, in combattimento, quelli il cui tempo di lancio è già speso
      const onlyReady = !!game.settings.get(MODULE_ID, "spellsOnlyReady");
      if (spells) {
        const block = combatEconomy(actor).ecoBlock ?? {};
        const total = spells.levels.reduce((n, l) => n + l.spells.length, 0);
        // I livelli con slot restano (gli slot si vedono sempre); spariscono solo quelli rimasti vuoti e senza slot
        if (onlyReady) spells.levels = spells.levels.map(l => ({ ...l, spells: l.spells.filter(x => x.ready && !block[x.activation]) })).filter(l => l.spells.length || l.slot || l.pact);
        for (const l of spells.levels) l.open = sectionOpen(`spells.lvl${l.level}`);
        spells.unpreparedOpen = sectionOpen("spells.unprepared");
        const shown = spells.levels.reduce((n, l) => n + l.spells.length, 0);
        Object.assign(spells, { onlyReady, total, hiddenCount: total - shown, noneReady: onlyReady && total > 0 && shown === 0 });
      }
      // Le descrizioni si caricano solo nel riquadro "Cosa fa?" (scheda più veloce)
      const features = showEssential ? await getFeatures(actor, false) : [];
      const inventory = showEssential ? await getInventory(actor, false) : null;

      // Schede (tab) disponibili a questo livello di semplificazione
      const tabs = [
        { id: "combat", label: "FVEE.Sheet.TabCombat", icon: "fa-solid fa-hand-fist" },
        spells && { id: "spells", label: "FVEE.Sheet.TabSpells", icon: "fa-solid fa-wand-sparkles" },
        showEssential && { id: "abilities", label: "FVEE.Sheet.TabAbilities", icon: "fa-solid fa-dice-d20" },
        inventory && { id: "inventory", label: "FVEE.Sheet.TabInventory", icon: "fa-solid fa-sack" },
        (features.length || (ownsPc && showEssential)) && { id: "features", label: "FVEE.Sheet.TabFeatures", icon: "fa-solid fa-medal" },
        full && { id: "profile", label: "FVEE.Sheet.TabProfile", icon: "fa-solid fa-feather" },
        { id: "settings", label: "FVEE.Sheet.TabSettings", icon: "fa-solid fa-gear" }   // v0.80.2: Modifica, Preferenze, Cambia scheda
      ].filter(Boolean);
      const wanted = this._fveeTab ?? game.settings.get(MODULE_ID, "sheetTab");
      const tab = tabs.some(t => t.id === wanted) ? wanted : "combat";
      this._fveeTab = tab;

      // v0.81.0: animazione dell'ispirazione per classe (stella fissa sul ritratto; animazione a scelta del giocatore)
      const inspOn = !!actor.system?.attributes?.inspiration && actor.type === "character";
      const inspMode = game.settings.get(MODULE_ID, "inspirationAnim");
      const inspNew = inspOn && this._fveeInspWas === false;
      this._fveeInspWas = inspOn;
      const inspFx = inspOn && inspMode !== "off" && (inspMode === "loop" || inspNew) ? inspirationFx(actor, inspMode) : null;

      const bio = full ? await getBiography(actor) : null;
      BootTimes.step("dataEnd");
      return {
        appId: this.id,
        inspFx,
        tabs,
        tab,
        showEssential,
        fullscreen: this.isFullscreen,
        identity: full ? getIdentity(actor, d) : [],
        actor,
        isCharacter: actor.type === "character",
        canEdit: actor.isOwner,
        lvl: actor.type === "character" && actor.isOwner ? levelInfo(actor) : null,
        searchOn: actor.isOwner && !!API.openSearch && playerSearchOn(),
        isRegistered: this.isRegistered,
        profile,
        level,
        full,
        v: getVitals(actor),
        d,
        passives: getPassives(actor),
        traits: full ? getTraits(actor) : [],
        features,
        inventory,
        spellcasting: getSpellcasting(actor),
        unprepared: showEssential ? getUnpreparedSpells(actor) : [],
        effects: showEssential ? getEffects(actor).filter(e => e.temporary) : [],   // v0.80.0: in Combattimento solo gli effetti a tempo (i fissi dei privilegi sono in Privilegi)
        bio,
        abilities: getAbilities(actor),
        skills: getSkills(actor),
        actionGroups,
        cover: actor.isOwner ? coverChoices(actor) : null,
        coverNow: coverOf(actor),
        ...(eco => {
          if (eco.eco && eco.ecoNotTurn) {
            actionGroups.sort((a, b) => (b.key === "reaction") - (a.key === "reaction"));
            // N5: fuori turno Azione e Azione bonus partono chiuse; se le apri a mano restano aperte fino al tuo turno
            this._fveeNotNowOpen ??= {};
            for (const g of actionGroups) {
              g.notNow = g.key === "action" || g.key === "bonus";
              if (g.notNow) g.open = !!this._fveeNotNowOpen[g.key];
            }
          } else this._fveeNotNowOpen = {};   // tocca a te (o niente combattimento): tornano le aperture salvate
          // Attacco extra: gli attacchi con arma restano usabili finché ne restano nella stessa Azione
          for (const g of actionGroups) for (const e of g.entries) e.free = g.key === "action" && !!eco.ecoFreeAttack && !!e.attackAction;
          eco.radial = radialContext.call(this, eco, spells, actionGroups);
          return eco;
        })(combatEconomy(actor)),
        ...readyContext.call(this, actor, actionGroups),
        targetListOpen: !!this._fveeTgtOpen,
        ...myRolls(actor),
        conc: getConcentration(actor),
        actFilter, filterChips, isGM: game.user.isGM,
        ecoNames: { action: "Action", bonus: "Bonus", reaction: "Reaction", other: "Other" },
        actFilterLabel: actFilter ? `FVEE.Economy.${{ action: "Action", bonus: "Bonus", reaction: "Reaction", other: "Other" }[actFilter]}` : null,
        actFilterEmpty, actFilterEmptyText: actFilterEmpty ? `FVEE.Economy.NoneOf.${actFilter}` : null,
        resources: getResources(actor),
        spells,
        emblem: ThemeManager.emblem(),
      };
    }

    /**
     * v0.69.0 — Si può trascinare sulla scheda un oggetto, incantesimo o privilegio (dalla ricerca, dai compendi
     * o dalla barra laterale): viene aggiunto come con «Aggiungi alla scheda». Solo chi possiede il personaggio.
     */

    /** @override */
    async _onRender(context, options) {
      await super._onRender(context, options);
      breatheInspiration(this);
      // v0.80.3: Esc chiude la box dei PF temporanei; Invio nel numero conferma «Proteggi»
      this.element.querySelector(".fvee-hp")?.addEventListener("keydown", ev => {
        if (!ev.currentTarget.classList.contains("is-temp")) return;
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); tempBox.call(this, false); }
        else if (ev.key === "Enter" && ev.target.matches('[name="hpAmount"]')) { ev.preventDefault(); ev.currentTarget.querySelector(".fvee-hp__heal")?.click(); }
      });
      ClientProfile.applyToElement(this.element);
      this.element.classList.toggle("fvee-fullscreen", this.isFullscreen);
      syncPhoneBar.call(this);
      wireRadial.call(this);
      if (options.isFirstRender) wireDrop.call(this);
      if (options.isFirstRender && !this.isFullscreen) {
        const view = this.element.ownerDocument?.defaultView ?? window;
        this.setPosition({ height: sheetHeight(view) });
      }
      // Se il riquadro "Cosa fa?" era aperto, lo ripristina dopo l'aggiornamento
      if (this._fveeOverlay) openOverlay.call(this, this._fveeOverlay.kind, this._fveeOverlay.arg, { restore: true });
      // Tastiera nelle tab: frecce, Home, Fine (schema ARIA "tabs")
      this.element.querySelector(".fvee-tabs")?.addEventListener("keydown", ev => {
        const tabs = [...this.element.querySelectorAll(".fvee-tab")];
        const i = tabs.indexOf(document.activeElement);
        if (i < 0) return;
        let next = null;
        if (ev.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
        else if (ev.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (ev.key === "Home") next = tabs[0];
        else if (ev.key === "End") next = tabs.at(-1);
        if (!next) return;
        ev.preventDefault();
        activateTab.call(this, next.dataset.tab, { focus: true });
      });
      setupSections.call(this);
      // Livelli degli incantesimi e «non preparati»: tendine ricordate su questo dispositivo
      for (const d of this.element.querySelectorAll("details[data-fold]")) {
        // (il browser manda «toggle» anche all'apertura iniziale: si scrive solo se cambia davvero)
        d.addEventListener("toggle", () => {
          // Fuori turno: aprire Azione/Bonus vale solo fino al tuo turno (non cambia la scelta salvata)
          if (d.dataset.notnow) { (this._fveeNotNowOpen ??= {})[d.dataset.notnow] = d.open; return; }
          if (d.open !== sectionOpen(d.dataset.fold)) saveSections({ [d.dataset.fold]: d.open });
        });
      }
      // «Ultimo tiro» compatto: resta aperto/chiuso finché la scheda è aperta (anche quando arriva un tiro nuovo)
      const mini = this.element.querySelector(".fvee-lastmini");
      if (mini) { mini.open = !!this._fveeLastOpen; mini.addEventListener("toggle", () => { this._fveeLastOpen = mini.open; }); }
      BootTimes.step("built");
    }

    /* ---------------- Sezioni a tendina + indice «Vai a» (solo su questo client) ---------------- */

    /** Chiamato da ClientProfile.apply() quando cambia una preferenza di questo client. */
    onProfileChanged(profile) {
      if (!this.rendered) return;
      ClientProfile.applyToElement(this.element, profile);
      const view = this.element.ownerDocument?.defaultView ?? window;
      if (!this.isFullscreen) this.setPosition({ width: scaledWidth(this.constructor.BASE_WIDTH, view), height: sheetHeight(view) });
      this.render(); // aggiorna emblema, tab e contenuti dipendenti dal livello
    }

    /* ---------------- Azioni (tutte tramite le API ufficiali dnd5e) ---------------- */

    /**
     * v0.66.0: azione già spesa (o non è il turno) → il giocatore è fermato (anche dall'aggancio di dnd5e);
     * il Master non più in silenzio: gli si chiede se forzare. Attacco extra e azione preparata passano.
     */

  };
}

/* ==========================================================================
   1. Finestra separata (solo per chi la apre)
   ========================================================================== */
export class AccessibleSheet extends AccessibleSheetMixin(FveeApplication) {
  /** ID finestra univoco per attore (funziona anche con token non collegati). */
  static idFor(actor) {
    return `fvee-sheet-${actor.uuid.replace(/[^A-Za-z0-9_-]/g, "-")}`;
  }

  /** Apre (o porta in primo piano) la scheda accessibile di un attore. */
  static async open(actor) {
    if (!actor) return ui.notifications.warn(game.i18n.localize("FVEE.Sheet.NoActor"));
    if (!isCompatible()) return ui.notifications.warn(game.i18n.localize("FVEE.Compat.WrongSystem"));
    if (!actor.testUserPermission(game.user, "OBSERVER")) {
      return ui.notifications.warn(game.i18n.localize("FVEE.Sheet.NoPermission"));
    }
    // Se l'attore usa già la scheda accessibile registrata, apriamo quella
    if (actor.sheet instanceof AccessibleActorSheet) return actor.sheet.render({ force: true });
    const existing = foundry.applications.instances.get(this.idFor(actor));
    if (existing) {
      await existing.render({ force: true });
      existing.bringToFront?.();
      return existing;
    }
    return new this({ id: this.idFor(actor), actor }).render({ force: true });
  }

  /** Attore "giusto" per l'utente: token controllato, altrimenti il personaggio assegnato. */
  static defaultActor() {
    return canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
  }

  constructor(options = {}) {
    // Il Documento NON passa nelle opzioni (verrebbero clonate in profondità): lo teniamo a parte.
    const { actor, ...rest } = options;
    super(rest);
    this.actor = actor;
  }

  /** @override */
  get title() {
    return this.actor?.name ?? game.i18n.localize("FVEE.Sheet.Title");
  }
}

/* ==========================================================================
   2. Scheda registrata (selezionabile da "Configura scheda")
   ========================================================================== */
export class AccessibleActorSheet extends AccessibleSheetMixin(HandlebarsApplicationMixin(ActorSheetV2)) {
  /** Il Core la riconosce così (niente lente, niente rimando), senza importare questo modulo. */
  static fveeAccessible = true;
  static DEFAULT_OPTIONS = {
    classes: ["fvee-registered"],
    // La scheda non modifica l'attore via form: niente invio accidentale premendo Invio
    form: { handler: async () => {}, submitOnChange: false, closeOnSubmit: false },
    actions: {
      // Nella scheda registrata "Scheda standard" apre "Configura scheda" per tornare indietro
      openStandard: AccessibleActorSheet.#onChangeSheet
    }
  };

  /** @override */
  get isRegistered() {
    return true;
  }

  /** @override — nel titolo solo il nome (senza «Personaggio giocante:»): si legge intero anche sul telefono. */
  get title() {
    return this.document?.name ?? super.title;
  }

  /** @override — larghezza iniziale in base all'ingrandimento di questo client. */
  _initializeApplicationOptions(options) {
    const opts = super._initializeApplicationOptions(options);
    opts.position.width = scaledWidth(this.constructor.BASE_WIDTH);
    opts.position.height = sheetHeight();
    return opts;
  }

  static #onChangeSheet(event, target) {
    // Riusa l'azione nativa di DocumentSheetV2
    this.options.actions.configureSheet?.call(this, event, target);
  }
}

/** Registra la scheda in "Configura scheda" (non diventa predefinita da sola). */
export function registerAccessibleActorSheet() {
  foundry.applications.apps.DocumentSheetConfig.registerSheet(CONFIG.Actor.documentClass, MODULE_ID, AccessibleActorSheet, {
    types: ["character", "npc"],
    makeDefault: false,
    label: "FVEE.Sheet.RegisteredLabel",
    themes: null
  });
}

/* ---------------- Aggiornamento automatico della finestra separata ---------------- */

const pending = new Map();
function refresh(actor) {
  if (!actor) return;
  // Tutte le nostre schede aperte su questo attore: la finestra separata (AccessibleSheet) e la scheda
  // registrata in «Configura scheda» (AccessibleActorSheet, quella che si apre di solito sul telefono)
  for (const app of foundry.applications.instances.values()) {
    if (!app?.rendered) continue;
    if (!(app instanceof AccessibleSheet || app instanceof AccessibleActorSheet)) continue;
    const a = app.actor ?? app.document;
    if (!a || (a !== actor && a.uuid !== actor.uuid)) continue;
    clearTimeout(pending.get(app.id));
    pending.set(app.id, setTimeout(() => { pending.delete(app.id); app.render(); }, 80));
  }
}
const actorOf = doc => (doc?.documentName === "Actor" ? doc : doc?.parent?.documentName === "Actor" ? doc.parent : doc?.parent?.parent);

/** Ultimi tiri di questo personaggio: sul telefono la chat non si vede, il risultato sì. */
function myRolls(actor) {
  // Dal fondo, si ferma presto: niente giro su tutta la chat a ogni ridisegno (Il Golem di Ferro)
  const all = game.messages?.contents ?? [], mine = [];
  for (let i = all.length - 1; i >= 0 && mine.length < 12 && all.length - i <= 200; i--) {
    if (all[i].speaker?.actor === actor.id) mine.unshift(all[i]);
  }
  const [lastRoll, ...olderRolls] = recentRolls(3, mine);
  return { lastRoll: lastRoll ?? null, olderRolls };
}

/** Azioni del turno del personaggio, se è in un combattimento in corso (sola lettura per il giocatore). */
function combatEconomy(actor) {
  const combat = game.combats?.active;
  if (!combat?.started) return { eco: null, ecoBlock: {}, ecoBlockNote: {} };
  const c = combatantOf(actor, combat);
  if (!c) return { eco: null, ecoBlock: {}, ecoBlockNote: {} };
  // Motivo del blocco per tipo (Azione/Bonus/Reazione): il pulsante «Usa» si spegne e lo dice
  const ecoBlock = {};
  // Scritta sulla riga solo se dice qualcosa di diverso da «Non è il tuo turno» (quello si dice una volta, in cima)
  const ecoBlockNote = {};
  for (const k of ["action", "bonus", "reaction"]) {
    const why = blockReason(actor, k, combat);
    if (why) ecoBlock[k] = game.i18n.localize(why);
    if (why && why !== "FVEE.Economy.BlockNotTurn") ecoBlockNote[k] = game.i18n.localize(why);
  }
  // v0.66.0 Attacco extra: Azione già usata ma restano attacchi con arma nella stessa Azione di Attacco
  const chain = attackChain(actor, combat);
  const ecoFreeAttack = !!(chain?.left > 0 && combat.combatant?.id === c.id);
  const ecoAttackNote = ecoFreeAttack ? game.i18n.format(chain.left === 1 ? "FVEE.Economy.AttacksLeftOne" : "FVEE.Economy.AttacksLeft", { n: chain.left, per: chain.per }) : null;
  if (ecoFreeAttack) delete ecoBlockNote.action;
  const ecoMyTurn = combat.combatant?.id === c.id;
  // Banner del turno: round e di chi è (nome nascosto se il Master ha nascosto il combattente)
  const now = combat.combatant;
  const ecoTurn = { round: combat.round, mine: ecoMyTurn, roundLabel: game.i18n.format("FVEE.Turn.Round", { n: combat.round }),
    who: now ? (now.hidden && !game.user.isGM ? game.i18n.localize("FVEE.Turn.Someone") : (now.token?.name ?? now.name)) : "" };
  // Come il tracker di Foundry: chi controlla il combattente di turno può finirlo (Combat#_canChangeTurn)
  const ecoCanEndTurn = ecoMyTurn && (game.user.isGM || !!c.players?.includes(game.user) || !!c.isOwner);
  // Bersagli: solo chi controlla il personaggio (non l'utente Tavolo in sola lettura)
  const targets = actor.isOwner ? playerTargets(c, combat) : [];
  const tgtOn = targets.flatMap(g => g.rows).find(r => r.on);
  const tgtActor = tgtOn ? combat.combatants.get(tgtOn.id)?.actor : null;
  return { eco: getEconomy(c), ecoMyTurn, ecoTurn, ecoBlockNote, ecoFreeAttack, ecoAttackNote, ecoNotTurn: !ecoMyTurn, ecoCanEndTurn, ecoCanUndo: ecoMyTurn && !!c.token?.isOwner, ecoCanEdit: game.user.isGM, ecoBlock,
    targets, targetName: targets.flatMap(g => g.rows).find(r => r.on)?.name ?? null,
    targetDist: targets.flatMap(g => g.rows).find(r => r.on)?.distText ?? null,
    targetAlly: targets.some(g => g.key === "others" && g.rows.some(r => r.on)),
    targetCover: coverOf(tgtActor)?.text ?? null, targetCoverTotal: !!tgtActor?.statuses?.has("coverTotal") };
}

export function registerSheetHooks() {
  // Azioni del turno: si aggiornano quando il Master le segna o cambia il turno
  Hooks.on("updateCombatant", c => refresh(c.actor));
  Hooks.on("updateCombat", combat => { for (const c of combat.combatants) refresh(c.actor); });
  Hooks.on("deleteCombat", combat => { for (const c of combat.combatants) refresh(c.actor); });
  Hooks.on("updateActor", actor => refresh(actor));
  // Un tiro nuovo (o cancellato da «Annulla»): la scheda di chi ha tirato si aggiorna
  for (const evt of ["createChatMessage", "deleteChatMessage"]) {
    Hooks.on(evt, m => { if (m.rolls?.length && m.speaker?.actor) refresh(game.actors?.get(m.speaker.actor)); });
  }
  Hooks.on("targetToken", user => { if (user.isSelf) for (const c of game.combats?.active?.combatants ?? []) refresh(c.actor); });
  for (const evt of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(evt, doc => refresh(actorOf(doc)));
  }
  // Copertura di un altro combattente: cambia la riga del bersaglio nelle schede di tutti
  for (const evt of ["createActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(evt, effect => { if (isCoverEffect(effect)) for (const c of game.combats?.active?.combatants ?? []) refresh(c.actor); });
  }
  Hooks.on("deleteActor", actor => foundry.applications.instances.get(AccessibleSheet.idFor(actor))?.close({ fveeForce: true }));
}

/* Solo per le prove offline (dev-tests): ricerca del pannello «Aggiungi». */
export const _test = { searchItems };
