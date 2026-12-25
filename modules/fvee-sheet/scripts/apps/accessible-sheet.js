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
const INSP_FX = {
  monk: { anim: "ki", icons: [] },
  wizard: { anim: "orbit", icons: ["fa-solid fa-star", "fa-solid fa-star", "fa-solid fa-star"] },
  sorcerer: { anim: "rise", icons: ["fa-solid fa-fire", "fa-solid fa-fire", "fa-solid fa-fire"] },
  cleric: { anim: "ray", icons: [] }, paladin: { anim: "ray", icons: [] },
  fighter: { anim: "slash", icons: [] }, barbarian: { anim: "slash", icons: [] },
  rogue: { anim: "wink", icons: ["fa-solid fa-star"] },
  druid: { anim: "orbit", icons: ["fa-solid fa-leaf", "fa-solid fa-leaf", "fa-solid fa-leaf"] },
  ranger: { anim: "orbit", icons: ["fa-solid fa-leaf", "fa-solid fa-leaf", "fa-solid fa-leaf"] },
  bard: { anim: "rise", icons: ["fa-solid fa-music", "fa-solid fa-music", "fa-solid fa-music"] },
  warlock: { anim: "eye", icons: ["fa-solid fa-eye"] },
  artificer: { anim: "spin", icons: ["fa-solid fa-gear"] }
};
function inspirationFx(actor, mode) {
  const classes = Object.values(actor?.classes ?? {});
  const top = classes.sort((a, b) => (b.system?.levels ?? 0) - (a.system?.levels ?? 0))[0];
  const id = top?.identifier ?? top?.system?.identifier ?? "";
  const fx = INSP_FX[id] ?? { anim: "wink", icons: ["fa-solid fa-star"] };
  return { anim: fx.anim, icons: fx.icons, loop: mode === "loop" };
}

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

/** Sezioni richiudibili e stato iniziale. */
/**
 * Sezioni della scheda a tendina (chiave «scheda.sezione»). Di partenza tutto aperto, tranne in Combattimento
 * dove «Risorse» parte chiusa (con l'anteprima degli usi). «Il tuo turno» ed «Effetti attivi» aperti (scelta dell'utente).
 */
const SECTION_CLOSED_BY_DEFAULT = new Set(["combat.resources", "spells.unprepared"]);
/** Indice «Vai a» solo se la scheda ha almeno tante sezioni. */
const JUMP_MIN = 3;

/** Forme dell'economia d'azione: cerchio = Azione, triangolo = Bonus, rombo = Reazione. */
const SHAPES = {
  action: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z",
  bonus: "M12 3l10 18H2z",
  reaction: "M12 2l10 10-10 10L2 12z",
  other: "M12 2l2.9 6.9L22 9.3l-5.5 4.8L18.2 22L12 18.3L5.8 22l1.7-7.9L2 9.3l7.1-.4z"
};

/** Larghezza scalata in base alla preferenza di ingrandimento, mai oltre lo schermo. */
function scaledWidth(base, view = window) {
  return Math.min(Math.round(base * ClientProfile.scale()), Math.max(320, view.innerWidth - 32));
}

/** Altezza fissa (le schede scorrono all'interno): niente finestra che "salta" cambiando tab. */
function sheetHeight(view = window) {
  return Math.max(420, Math.min(view.innerHeight - 48, Math.round(860 * ClientProfile.scale())));
}

/* ---------------- Ricerca oggetti (compendi + oggetti del mondo) ---------------- */

/**
 * Indici leggeri (nome, icona, tipo…) per il pannello «Aggiungi», uno per genere; creati una volta.
 *  - item: oggetti fisici · spell: incantesimi (livello, scuola) · feat: privilegi e talenti
 */
const ADD_KINDS = {
  item: { types: PHYSICAL_TYPES, fields: ["type"] },
  spell: { types: new Set(["spell"]), fields: ["type", "system.level", "system.school"] },
  feat: { types: new Set(["feat"]), fields: ["type", "system.type.value"] }
};
const INDEX = new Map();
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function itemIndex(kind = "item") {
  if (INDEX.has(kind)) return INDEX.get(kind);
  const { types, fields } = ADD_KINDS[kind] ?? ADD_KINDS.item;
  const out = [];
  const typeLabel = t => game.i18n.localize(CONFIG.Item.typeLabels?.[t] ?? t);
  const extra = e => kind === "spell" ? { level: Number(foundry.utils.getProperty(e, "system.level")) || 0,
    school: CONFIG.DND5E.spellSchools?.[foundry.utils.getProperty(e, "system.school")]?.label ?? "" } : {};
  for (const item of game.items ?? []) {
    if (!types.has(item.type) || !item.visible) continue;
    out.push({ uuid: item.uuid, name: item.name, img: item.img, type: item.type, typeLabel: typeLabel(item.type),
      source: game.i18n.localize("FVEE.Edit.WorldItems"), rank: 0, key: norm(item.name), ...extra(item) });
  }
  let modern = true;
  try { modern = game.settings.get("dnd5e", "rulesVersion") !== "legacy"; } catch { /* moderno */ }
  for (const pack of game.packs) {
    if (pack.documentName !== "Item" || !pack.visible) continue;
    const index = await pack.getIndex({ fields });
    const is2024 = /24$/.test(pack.metadata.name);
    for (const e of index) {
      if (!types.has(e.type)) continue;
      out.push({ uuid: e.uuid, name: e.name, img: e.img, type: e.type, typeLabel: typeLabel(e.type),
        source: pack.metadata.label, rank: (is2024 === modern) ? 1 : 2, key: norm(e.name), ...extra(e) });
    }
  }
  INDEX.set(kind, out);
  return out;
}
Hooks.on("createItem", item => { if (!item.parent) INDEX.clear(); });

/** Liste di incantesimi delle classi (e sottoclassi) dell'attore, come le usa dnd5e (registry.spellLists). */
function classListIds(actor) {
  const ids = new Set();
  for (const [id, cls] of Object.entries(actor?.spellcastingClasses ?? {})) {
    ids.add(`class:${id}`);
    const sub = cls.subclass?.identifier;
    if (sub) ids.add(`subclass:${sub}`);
  }
  return ids;
}
function inClassList(uuid, ids) {
  if (!ids.size) return false;
  for (const l of globalThis.dnd5e?.registry?.spellLists?.forSpell?.(uuid) ?? []) {
    const m = l.metadata ?? {};
    if (ids.has(`${m.type}:${m.identifier}`)) return true;
  }
  return false;
}

/**
 * Cerca per parole (ordine libero, senza accenti): prima chi inizia con la ricerca, poi le regole del mondo.
 * Incantesimi: filtro per livello e «solo la lista della mia classe»; con un filtro attivo basta anche nessuna parola.
 */
async function searchItems(query, { kind = "item", level = null, classOnly = false, actor = null, limit = 40 } = {}) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  const all = await itemIndex(kind);
  const first = words[0] ?? "";
  const ids = kind === "spell" ? classListIds(actor) : new Set();
  return all.filter(e => words.every(w => e.key.includes(w))
      && (level === null || e.level === level)
      && (!classOnly || inClassList(e.uuid, ids)))
    .map(e => (kind === "spell" ? { ...e, mine: inClassList(e.uuid, ids) } : e))
    .sort((a, b) => (Number(!!b.mine) - Number(!!a.mine))
      || (Number(!a.key.startsWith(first)) - Number(!b.key.startsWith(first)))
      || (a.rank - b.rank) || a.name.localeCompare(b.name, game.i18n.lang))
    .slice(0, limit);
}

/* ==========================================================================
   Logica condivisa
   ========================================================================== */
function AccessibleSheetMixin(Base) {
  return class AccessibleSheetBase extends Base {
    static BASE_WIDTH = 880;

    static DEFAULT_OPTIONS = {
      classes: ["fvee-app", "fvee-sheet"],
      window: { icon: "fa-solid fa-id-card", resizable: true },
      position: { height: "auto" },
      actions: {
        rollAbility: AccessibleSheetBase.#onRollAbility,
        rollSave: AccessibleSheetBase.#onRollSave,
        rollSkill: AccessibleSheetBase.#onRollSkill,
        rollInit: AccessibleSheetBase.#onRollInit,
        rollDeath: AccessibleSheetBase.#onRollDeath,
        useActivity: AccessibleSheetBase.#onUseActivity,
        useItem: AccessibleSheetBase.#onUseItem,
        damage: AccessibleSheetBase.#onDamage,
        heal: AccessibleSheetBase.#onHeal,
        tempHp: AccessibleSheetBase.#onTempHp,
        tempOpen: AccessibleSheetBase.#onTempOpen,
        hpStep: AccessibleSheetBase.#onHpStep,
        shortRest: AccessibleSheetBase.#onShortRest,
        longRest: AccessibleSheetBase.#onLongRest,
        openStandard: AccessibleSheetBase.#onOpenStandard,
        toggleEquip: AccessibleSheetBase.#onToggleEquip,
        toggleAttune: AccessibleSheetBase.#onToggleAttune,
        toggleEffect: AccessibleSheetBase.#onToggleEffect,
        toggleInspiration: AccessibleSheetBase.#onToggleInspiration,
        coverSet: AccessibleSheetBase.#onCoverSet,
        setExhaustion: AccessibleSheetBase.#onSetExhaustion,
        selectTab: AccessibleSheetBase.#onSelectTab,
        showItem: AccessibleSheetBase.#onShowItem,
        closeDetail: AccessibleSheetBase.#onCloseDetail,
        qtyStep: AccessibleSheetBase.#onQtyStep,
        openAddItem: AccessibleSheetBase.#onOpenAddItem,
        addFromCompendium: AccessibleSheetBase.#onAddFromCompendium,
        addCustom: AccessibleSheetBase.#onAddCustom,
        addQtyStep: AccessibleSheetBase.#onAddQtyStep,
        editCoin: AccessibleSheetBase.#onEditCoin,
        coinPreset: AccessibleSheetBase.#onCoinPreset,
        coinApply: AccessibleSheetBase.#onCoinApply,
        openEdit: AccessibleSheetBase.#onOpenEdit,
        levelUp: AccessibleSheetBase.#onLevelUp,
        openSearch: function () { callApi("openSearch", this.actor); },   // dal modulo «fvee-search»
        levelDown: AccessibleSheetBase.#onLevelDown,
        saveEdit: AccessibleSheetBase.#onSaveEdit,
        deleteItem: AccessibleSheetBase.#onDeleteItem,
        openItem: AccessibleSheetBase.#onOpenItem,
        togglePrepared: AccessibleSheetBase.#onTogglePrepared,
        actFilter: AccessibleSheetBase.#onActFilter,
        radialOpen: AccessibleSheetBase.#onRadialOpen,
        radialClose: AccessibleSheetBase.#onRadialClose,
        radialBack: AccessibleSheetBase.#onRadialBack,
        radialTarget: AccessibleSheetBase.#onRadialTarget,
        radialNoTarget: AccessibleSheetBase.#onRadialNoTarget,
        radialPick: AccessibleSheetBase.#onRadialPick,
        radialEnable: AccessibleSheetBase.#onRadialEnable,
        radialDismiss: AccessibleSheetBase.#onRadialDismiss,
        spellsOnlyReady: AccessibleSheetBase.#onSpellsOnlyReady,
        readyPick: AccessibleSheetBase.#onReadyPick,
        readyPrepare: AccessibleSheetBase.#onReadyPrepare,
        readyRelease: AccessibleSheetBase.#onReadyRelease,
        readyNotNow: AccessibleSheetBase.#onReadyNotNow,
        readyDrop: AccessibleSheetBase.#onReadyDrop,
        endTurn: AccessibleSheetBase.#onEndTurn,
        ecoUndoMove: AccessibleSheetBase.#onUndoMove,
        pickTarget: function (event, target) { this._fveeTgtOpen = false; toggleTarget(target.dataset.tokenId); },
        targetList: function () { this._fveeTgtOpen = !this._fveeTgtOpen; this.render(); },
        concRoll: function () { return Concentration.roll(this.actor); },
        concEnd: function () { return Concentration.end(this.actor); },
        concKeep: function () { return Concentration.dismiss(this.actor); },
        addLevel: AccessibleSheetBase.#onAddLevel,
        addClassOnly: AccessibleSheetBase.#onAddClassOnly,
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

    async #openOverlay(kind, arg = null, { trigger = null, restore = false } = {}) {
      const box = this.element?.querySelector(".fvee-detail");
      if (!box) return;
      const base = { appId: this.id, canEdit: this.actor.isOwner, full: ClientProfile.get().simplificationLevel === "full" };
      let template, ctx;
      if (kind === "item") {
        const d = await getItemDetail(this.actor, arg);
        if (!d) return this.#closeOverlay();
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
        if (!coin) return this.#closeOverlay();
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
      if (trigger) this._fveeOverlayReturn = AccessibleSheetBase.#selectorFor(trigger);
      box.onkeydown = ev => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        ev.stopPropagation(); // Esc chiude il riquadro, non la scheda
        this.#closeOverlay();
      };
      if (kind === "add") this.#wireAddPanel(box, restore);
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

    #closeOverlay() {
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
    static #selectorFor(el) {
      const a = el.dataset.action;
      if (el.dataset.itemId) return `[data-action="${a}"][data-item-id="${el.dataset.itemId}"]`;
      if (el.dataset.coin) return `[data-action="${a}"][data-coin="${el.dataset.coin}"]`;
      return `[data-action="${a}"]`;
    }

    static #onShowItem(event, target) {
      this.#openOverlay("item", target.dataset.itemId, { trigger: target });
    }

    static #onCloseDetail() {
      this.#closeOverlay();
    }

    /* ---------------- Passo 2: aggiungere oggetti ---------------- */

    /** Collega la ricerca del pannello "Aggiungi oggetto". */
    #wireAddPanel(box, restore) {
      const input = box.querySelector('input[name="addQuery"]');
      const qty = box.querySelector('input[name="addQty"]');
      let timer = null;
      const run = () => this.#renderResults(box, input.value);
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

    async #renderResults(box, query) {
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
    async #addItemData(data, qty) {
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

    #addQty() {
      const v = Math.floor(Number(this.element?.querySelector('input[name="addQty"]')?.value));
      return Number.isFinite(v) && v > 0 ? v : 1;
    }

    static #onOpenAddItem(event, target) {
      if (!this.#requireOwner()) return;
      this._fveeAddQuery = "";
      this._fveeAddQty = 1;
      this._fveeAddKind = target.dataset.kind ?? "item";
      this._fveeAddLevel = null;
      this.#openOverlay("add", null, { trigger: target });
    }

    static async #onAddFromCompendium(event, target) {
      if (!this.#requireOwner()) return;
      const doc = await fromUuid(target.dataset.uuid);
      if (!doc) return;
      const data = doc.toObject();
      delete data._id;
      data._stats ??= {};
      data._stats.compendiumSource = doc.uuid;
      await this.#addItemData(data, this.#addQty());
    }

    static async #onAddCustom() {
      if (!this.#requireOwner()) return;
      const name = (this.element?.querySelector('input[name="addQuery"]')?.value ?? "").trim();
      if (!name) return;
      await this.#addItemData({ name, type: "loot", system: {} }, this.#addQty());
    }

    /**
     * Termina il turno: primo tocco = «Tocca di nuovo per confermare» (4 s), secondo = Combat#nextTurn.
     * Così un tocco per sbaglio sul telefono non passa il turno.
     */
    static async #onEndTurn(event, target) {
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
    static async #onUndoMove(event, target) {
      target.disabled = true;
      await Economy.undoMove(combatantOf(this.actor));
    }

    /**
     * Azioni preparate: «Preparare» (mio turno, Azione libera) → le azioni si possono preparare;
     * se ne ho una: «Scatena» (usa la Reazione) / «Annulla»; scatenata: «Usa» sulla riga conta come Reazione.
     */
    #readyContext(actor, actionGroups) {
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

    static #onReadyPick() {
      this._fveeReadyPick = !this._fveeReadyPick;
      this._fveeActFilter = this._fveeReadyPick ? "action" : null;   // si prepara un'Azione: mostro solo quelle
      this.render();
    }

    /** Esito delle richieste al Master: avviso solo se non è andata. */
    static #readyResult(res) {
      if (res?.ok) return;
      const why = game.i18n.localize(`FVEE.Ready.Why.${res?.reason ?? "noReply"}`);
      ui.notifications.warn(game.i18n.format("FVEE.Ready.NotDone", { why }));
    }
    static async #onReadyPrepare(event, target) {
      const c = combatantOf(this.actor);
      const item = this.actor.items.get(target.dataset.itemId);
      if (!c || !item) return;
      if (!game.users.activeGM) return AccessibleSheetBase.#readyResult({ ok: false, reason: "nogm" });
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
      AccessibleSheetBase.#readyResult(res);
      this.render();
    }
    static async #onReadyRelease(event, target) {
      target.disabled = true;
      AccessibleSheetBase.#readyResult(await requestReady("release", { combatantId: combatantOf(this.actor)?.id }));
      this.render();
    }
    static async #onReadyNotNow(event, target) {
      target.disabled = true;
      AccessibleSheetBase.#readyResult(await requestReady("notNow", { combatantId: combatantOf(this.actor)?.id }));
      this.render();
    }
    static async #onReadyDrop(event, target) {
      target.disabled = true;
      AccessibleSheetBase.#readyResult(await requestReady("drop", { combatantId: combatantOf(this.actor)?.id }));
      this.render();
    }

    /** Filtra «Cosa posso fare» per tipo d'azione; stesso tipo di nuovo (o «Mostra tutto») = tutta la lista. */
    /* ---------------- Fase 7, passo 2: menu rapido ad anello (preferenza del giocatore) ---------------- */

    /**
     * Anello 1: Azione, Bonus, Reazione, Movimento, Incantesimi con il loro stato. Solo in combattimento.
     * Anello 2 (passo 3): per Azione / Bonus / Reazione / Incantesimi le azioni vere del personaggio, le stesse dei
     * pulsanti «Usa» della lista (stesse regole: spente se ora non si può), più «Tutte nella lista».
     */
    #radialContext(eco, spells, actionGroups = []) {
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

    #radialToggle(open, { focus = true } = {}) {
      const root = this.element;
      const ring = root?.querySelector(".fvee-radial__ring"), fab = root?.querySelector(".fvee-radial__fab");
      if (!ring) return;
      this._fveeRadialOpen = open;
      ring.hidden = !open;
      fab?.setAttribute("aria-expanded", String(open));
      if (open) this.#radialShow("1", { focus });
      else if (focus) fab?.focus();
    }

    /** Mostra l'anello 1 o l'anello 2 di uno spicchio (senza ridisegnare la scheda). */
    #radialShow(which, { focus = true, from = null } = {}) {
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
    #wireRadial() {
      const ring = this.element?.querySelector(".fvee-radial__ring");
      if (!ring) return;
      if (this._fveeRadialOpen) {
        this.#radialToggle(true, { focus: false });
        if (this._fveeRadialRing && this._fveeRadialRing !== "1") this.#radialShow(this._fveeRadialRing, { focus: false });
      }
      ring.addEventListener("keydown", ev => {
        const items = [...ring.querySelectorAll(".fvee-radial__wheel:not([hidden]) .fvee-radial__item:not(:disabled)")];
        const i = items.indexOf(document.activeElement);
        if (ev.key === "Escape") {
          ev.preventDefault(); ev.stopPropagation();
          // Esc nell'anello 2 torna all'anello 1; nell'anello 1 chiude
          if (this._fveeRadialRing && this._fveeRadialRing !== "1") this.#radialShow("1", { from: this._fveeRadialRing });
          else this.#radialToggle(false);
          return;
        }
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key];
        if (step && items.length) { ev.preventDefault(); items[(Math.max(i, 0) + step + items.length) % items.length].focus(); }
      });
      // Tocco sul fondo scuro (fuori dagli spicchi): si chiude
      ring.addEventListener("pointerdown", ev => { if (ev.target === ring) this.#radialToggle(false); });
      // Un'azione vera dell'anello 2 (stesso «Usa» della lista): l'anello si chiude, poi parte l'azione
      ring.addEventListener("click", ev => {
        const use = ev.target.closest(".fvee-radial__opt[data-action^='use']");
        if (!use || use.disabled) return;
        // v0.60.0: attacco o incantesimo senza bersaglio → prima l'anello dei nemici, poi l'azione
        if (use.dataset.needsTarget && !game.user.targets?.size && ring.querySelector('.fvee-radial__wheel[data-ring="target"]')) {
          ev.stopPropagation(); ev.preventDefault();
          const from = this._fveeRadialRing;
          this.#radialShow("target", { focus: false });
          this._fveeRadialPending = { itemId: use.dataset.itemId, activityId: use.dataset.activityId, name: use.dataset.name, from };
          this.#radialShow("target");
          return;
        }
        this.#radialToggle(false, { focus: false });
      });
    }

    static #onRadialOpen() { this.#radialToggle(!this._fveeRadialOpen); }
    static #onRadialClose() { this.#radialToggle(false); }
    static #onRadialBack() {
      // Dall'anello del bersaglio chiesto da un attacco si torna all'anello di quell'attacco
      const p = this._fveeRadialPending;
      if (p?.from && p.from !== "1") this.#radialShow(p.from);
      else this.#radialShow("1", { from: this._fveeRadialRing });
    }

    /** Usa l'azione rimasta in sospeso in attesa del bersaglio (stesso flusso di «Usa»). */
    #radialUsePending() {
      const p = this._fveeRadialPending;
      this._fveeRadialPending = null;
      this.#radialToggle(false, { focus: false });
      if (!p) return;
      const item = this.actor.items.get(p.itemId);
      const activity = item?.system.activities?.get(p.activityId);
      this.#guardUse(item, activity ?? item?.system?.activities?.contents?.[0] ?? null).then(ok => {
        if (!ok) return;
        if (activity) activity.use();
        else item?.use();
      });
    }

    /** Fetta di un nemico: lo sceglie come bersaglio (uno alla volta, come T su Foundry). */
    static #onRadialTarget(event, target) {
      const id = target.dataset.tokenId;
      if (this._fveeRadialPending) {
        canvas.tokens?.setTargets([id], { mode: "replace" });
        this.#radialUsePending();
        return;
      }
      this._fveeRadialRing = "1";   // dopo il ridisegno si torna all'anello 1, con il nome del bersaglio nella fetta
      this.#radialShow("1", { from: "target" });
      toggleTarget(id);
    }

    /** «Nessuno»: toglie il bersaglio, oppure fa partire l'attacco in sospeso senza bersaglio. */
    static #onRadialNoTarget() {
      if (this._fveeRadialPending) { this.#radialUsePending(); return; }
      canvas.tokens?.setTargets([], { mode: "replace" });
      this.#radialShow("1", { from: "target" });
    }

    /**
     * Passo 2: uno spicchio porta alla lista giusta (Azione/Bonus/Reazione = lista filtrata; Movimento = barra del
     * movimento; Incantesimi = scheda Incantesimi). Nel passo 3 lo sostituirà l'anello 2 con le opzioni concrete.
     */
    static async #onRadialPick(event, target) {
      const k = target.dataset.key;
      // Passo 3: se lo spicchio ha azioni vere, si apre l'anello 2 (salvo «Tutte nella lista», che porta alla lista)
      if (!target.dataset.all && this.element.querySelector(`.fvee-radial__wheel[data-ring="${k}"]`)) { this.#radialShow(k); return; }
      this.#radialToggle(false, { focus: false });
      if (k === "spells") { this.#activateTab("spells", { focus: true }); return; }
      this.#activateTab("combat");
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
        if (sec?.classList.contains("is-collapsed")) this.#setSection(sec, true);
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

    static async #onRadialEnable() {
      await game.settings.set(MODULE_ID, "radialMenu", true);
      await this.render();
      this.element?.querySelector(".fvee-radial__fab")?.focus();
    }

    static async #onRadialDismiss() {
      await game.settings.set(MODULE_ID, "radialInviteDismissed", true);
      await this.render();
    }

    static #onActFilter(event, target) {
      const k = target.dataset.key || null;
      this._fveeActFilter = (k && this._fveeActFilter !== k) ? k : null;
      this.render();
    }

    /** «Solo pronti ora»: preferenza di questo dispositivo, vale per tutte le schede. */
    static async #onSpellsOnlyReady() {
      await game.settings.set(MODULE_ID, "spellsOnlyReady", !game.settings.get(MODULE_ID, "spellsOnlyReady"));
      await this.render();
      this.element?.querySelector('[data-action="spellsOnlyReady"]')?.focus({ preventScroll: true });   // la tastiera resta sul pulsante
    }

    /** Prepara / togli dalla preparazione (dnd5e: system.prepared 1/0; «sempre preparati» non si toccano). */
    static async #onTogglePrepared(event, target) {
      if (!this.#requireOwner()) return;
      const item = this.actor.items.get(target.dataset.itemId);
      if (item?.type !== "spell" || Number(item.system.prepared) === 2) return;
      const fromDetail = !!target.closest(".fvee-detail");
      await item.update({ "system.prepared": Number(item.system.prepared) === 1 ? 0 : 1 });
      if (fromDetail) this.#closeOverlay();   // tolto da «Cosa fa?»: si torna alla lista, dove ora è tra i non preparati
    }

    /** Filtri del pannello «Aggiungi incantesimo»: livello e lista della classe. */
    static #onAddLevel(event, target) {
      const v = target.dataset.level;
      this._fveeAddLevel = v === "" ? null : Number(v);
      const box = this.element?.querySelector(".fvee-detail");
      box?.querySelectorAll('[data-action="addLevel"]').forEach(b => {
        const on = b === target; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on));
      });
      if (box) this.#renderResults(box, box.querySelector('input[name="addQuery"]')?.value ?? "");
    }
    static #onAddClassOnly(event, target) {
      this._fveeClassOnly = this._fveeClassOnly === false;
      target.classList.toggle("is-on", this._fveeClassOnly);
      target.setAttribute("aria-pressed", String(this._fveeClassOnly));
      const box = this.element?.querySelector(".fvee-detail");
      if (box) this.#renderResults(box, box.querySelector('input[name="addQuery"]')?.value ?? "");
    }

    static #onAddQtyStep(event, target) {
      const input = this.element?.querySelector('input[name="addQty"]');
      if (!input) return;
      input.value = String(Math.max(1, (Math.floor(Number(input.value)) || 1) + Number(target.dataset.step)));
      this._fveeAddQty = Number(input.value);
    }

    /* ---------------- Passo 3: monete ---------------- */

    static #onEditCoin(event, target) {
      if (!this.#requireOwner()) return;
      this.#openOverlay("coin", target.dataset.coin, { trigger: target });
    }

    static #onCoinPreset(event, target) {
      const input = this.element?.querySelector('input[name="coinAmount"]');
      if (!input) return;
      input.value = target.dataset.value;
      input.focus();
    }

    static async #onCoinApply(event, target) {
      if (!this.#requireOwner()) return;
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
      this.#closeOverlay();
    }

    /* ---------------- Passo 4: modifica valori ---------------- */

    static #onOpenEdit(event, target) {
      if (!this.#requireOwner()) return;
      this._fveeEditDraft = {};
      this.#openOverlay("edit", null, { trigger: target });
    }

    /* ---------------- v0.65.0: livelli ---------------- */

    /** «Sali di livello»: con più classi chiede quale; poi la finestra degli avanzamenti di dnd5e. */
    static async #onLevelUp(event, target) {
      if (!this.#requireOwner()) return;
      target.disabled = true;
      try { await levelUp(this.actor); } finally { target.disabled = false; }
    }

    /** «Togli un livello» (solo in Modifica): conferma di dnd5e su cosa annullare. */
    static async #onLevelDown(event, target) {
      if (!this.#requireOwner()) return;
      const id = target.dataset.classId;
      this.#closeOverlay();
      await changeLevel(this.actor, id, -1);
    }

    static async #onSaveEdit() {
      if (!this.#requireOwner()) return;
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
      this.#closeOverlay();
      if (!Object.keys(changed).length) return;
      await this.actor.update(changed);
      ui.notifications.info(game.i18n.localize("FVEE.Edit.Saved"));
    }

    /* ---------------- Passo 1: quantità e rimozione ---------------- */

    static async #onQtyStep(event, target) {
      if (!this.#requireOwner()) return;
      const item = this.actor.items.get(target.dataset.itemId);
      if (!item) return;
      const next = Math.max(0, (Number(item.system.quantity) || 0) + Number(target.dataset.step));
      await item.update({ "system.quantity": next });
    }

    static async #onDeleteItem(event, target) {
      if (!this.#requireOwner()) return;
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
      this.#closeOverlay();
      await item.delete();
      ui.notifications.info(game.i18n.format("FVEE.Edit.Removed", { name: item.name }));
    }

    /** Cambia scheda (tab) senza ridisegnare; la scelta resta su questo dispositivo. */
    #activateTab(id, { focus = false } = {}) {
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

    /** @override */
    async _prepareContext(options) {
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
        g.open = AccessibleSheetBase.#sectionOpen(`combat.grp.${g.key}`);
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
        for (const l of spells.levels) l.open = AccessibleSheetBase.#sectionOpen(`spells.lvl${l.level}`);
        spells.unpreparedOpen = AccessibleSheetBase.#sectionOpen("spells.unprepared");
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
        bio: full ? await getBiography(actor) : null,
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
          eco.radial = this.#radialContext(eco, spells, actionGroups);
          return eco;
        })(combatEconomy(actor)),
        ...this.#readyContext(actor, actionGroups),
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
    #wireDrop() {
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

    /** @override */
    async _onRender(context, options) {
      await super._onRender(context, options);
      // v0.80.3: Esc chiude la box dei PF temporanei; Invio nel numero conferma «Proteggi»
      this.element.querySelector(".fvee-hp")?.addEventListener("keydown", ev => {
        if (!ev.currentTarget.classList.contains("is-temp")) return;
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); this.#tempBox(false); }
        else if (ev.key === "Enter" && ev.target.matches('[name="hpAmount"]')) { ev.preventDefault(); ev.currentTarget.querySelector(".fvee-hp__heal")?.click(); }
      });
      ClientProfile.applyToElement(this.element);
      this.element.classList.toggle("fvee-fullscreen", this.isFullscreen);
      this.#wireRadial();
      if (options.isFirstRender) this.#wireDrop();
      if (options.isFirstRender && !this.isFullscreen) {
        const view = this.element.ownerDocument?.defaultView ?? window;
        this.setPosition({ height: sheetHeight(view) });
      }
      // Se il riquadro "Cosa fa?" era aperto, lo ripristina dopo l'aggiornamento
      if (this._fveeOverlay) this.#openOverlay(this._fveeOverlay.kind, this._fveeOverlay.arg, { restore: true });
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
        this.#activateTab(next.dataset.tab, { focus: true });
      });
      this.#setupSections();
      // Livelli degli incantesimi e «non preparati»: tendine ricordate su questo dispositivo
      for (const d of this.element.querySelectorAll("details[data-fold]")) {
        // (il browser manda «toggle» anche all'apertura iniziale: si scrive solo se cambia davvero)
        d.addEventListener("toggle", () => {
          // Fuori turno: aprire Azione/Bonus vale solo fino al tuo turno (non cambia la scelta salvata)
          if (d.dataset.notnow) { (this._fveeNotNowOpen ??= {})[d.dataset.notnow] = d.open; return; }
          if (d.open !== AccessibleSheetBase.#sectionOpen(d.dataset.fold)) AccessibleSheetBase.#saveSections({ [d.dataset.fold]: d.open });
        });
      }
      // «Ultimo tiro» compatto: resta aperto/chiuso finché la scheda è aperta (anche quando arriva un tiro nuovo)
      const mini = this.element.querySelector(".fvee-lastmini");
      if (mini) { mini.open = !!this._fveeLastOpen; mini.addEventListener("toggle", () => { this._fveeLastOpen = mini.open; }); }
    }

    /* ---------------- Sezioni a tendina + indice «Vai a» (solo su questo client) ---------------- */

    /** Aperta? Scelta salvata su questo dispositivo, altrimenti quella di partenza. */
    static #sectionOpen(key) {
      const state = game.settings.get(MODULE_ID, "sheetSections") ?? {};
      return typeof state[key] === "boolean" ? state[key] : !SECTION_CLOSED_BY_DEFAULT.has(key);
    }

    /** Salva le scelte (più sezioni in un colpo solo: una sola scrittura). */
    static #saveSections(changes) {
      const state = { ...(game.settings.get(MODULE_ID, "sheetSections") ?? {}), ...changes };
      game.settings.set(MODULE_ID, "sheetSections", state);
    }

    /** Apre/chiude una sezione senza ridisegnare la scheda. */
    #setSection(panel, open, { save = true } = {}) {
      panel.classList.toggle("is-collapsed", !open);
      panel.querySelector(":scope > .fvee-panel__title .fvee-panel__toggle")?.setAttribute("aria-expanded", String(open));
      if (save) AccessibleSheetBase.#saveSections({ [panel.dataset.section]: open });
      this.#refreshJumpAll(panel.closest(".fvee-tabpanel"));
    }

    /** «Chiudi tutto» se almeno una è aperta, altrimenti «Apri tutto». */
    #refreshJumpAll(tabpanel) {
      const btn = tabpanel?.querySelector(".fvee-jump__all");
      if (!btn) return;
      const anyOpen = [...tabpanel.querySelectorAll(".fvee-panel[data-section]")].some(p => !p.classList.contains("is-collapsed"));
      btn.dataset.open = anyOpen ? "1" : "";
      btn.querySelector("span").textContent = game.i18n.localize(anyOpen ? "FVEE.Sections.CloseAll" : "FVEE.Sections.OpenAll");
      btn.querySelector("i").className = `fa-solid ${anyOpen ? "fa-angles-up" : "fa-angles-down"}`;
    }

    #setupSections() {
      const root = this.element;
      const doc = root.ownerDocument;
      const mk = (tag, cls) => { const el = doc.createElement(tag); if (cls) el.className = cls; return el; };
      for (const panel of root.querySelectorAll(".fvee-panel[data-section]")) {
        const title = panel.querySelector(":scope > .fvee-panel__title");
        if (!title || title.querySelector(".fvee-panel__toggle")) continue;
        const key = panel.dataset.section;
        panel.id ||= `${this.id}-sec-${key.replace(/[^a-z0-9]+/gi, "-")}`;
        const open = panel.hasAttribute("data-force-open") || AccessibleSheetBase.#sectionOpen(key);
        // Il titolo diventa un pulsante (tastiera, lettori di schermo): icona + testo + conteggio + anteprima + freccia
        const btn = mk("button", "fvee-panel__toggle");
        btn.type = "button";
        btn.setAttribute("aria-controls", panel.id);
        btn.append(...title.childNodes);
        const peek = (panel.dataset.peek ?? "").replace(/\s+/g, " ").replace(/^[\s·]+|[\s·]+$/g, "").trim();
        if (peek) { const p = mk("span", "fvee-panel__peek"); p.textContent = peek; btn.append(p); }
        const chev = mk("i", "fa-solid fa-chevron-down fvee-panel__chev"); chev.setAttribute("inert", ""); btn.append(chev);
        title.append(btn);
        btn.addEventListener("click", () => this.#setSection(panel, panel.classList.contains("is-collapsed")));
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
          if (panel.classList.contains("is-collapsed")) this.#setSection(panel, true);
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
          for (const p of panels) { this.#setSection(p, open, { save: false }); changes[p.dataset.section] = open; }
          AccessibleSheetBase.#saveSections(changes);
        });
        nav.append(all);
        tabpanel.prepend(nav);
        this.#refreshJumpAll(tabpanel);
      }
    }

    /** Chiamato da ClientProfile.apply() quando cambia una preferenza di questo client. */
    onProfileChanged(profile) {
      if (!this.rendered) return;
      ClientProfile.applyToElement(this.element, profile);
      const view = this.element.ownerDocument?.defaultView ?? window;
      if (!this.isFullscreen) this.setPosition({ width: scaledWidth(this.constructor.BASE_WIDTH, view), height: sheetHeight(view) });
      this.render(); // aggiorna emblema, tab e contenuti dipendenti dal livello
    }

    /* ---------------- Azioni (tutte tramite le API ufficiali dnd5e) ---------------- */

    #requireOwner() {
      if (this.actor.isOwner) return true;
      ui.notifications.warn(game.i18n.localize("FVEE.Sheet.NoPermission"));
      return false;
    }

    #hpAmount() {
      const input = this.element.querySelector('[name="hpAmount"]');
      const n = Math.floor(Number(input?.value));
      return Number.isFinite(n) && n > 0 ? n : 0;
    }

    static #onRollAbility(event, target) {
      this.actor.rollAbilityCheck({ ability: target.dataset.ability, event });
    }

    static #onRollSave(event, target) {
      this.actor.rollSavingThrow({ ability: target.dataset.ability, event });
    }

    static #onRollSkill(event, target) {
      this.actor.rollSkill({ skill: target.dataset.skill, event });
    }

    static #onRollInit() {
      this.actor.rollInitiativeDialog();
    }

    static #onRollDeath(event) {
      this.actor.rollDeathSave({ event });
    }

    static async #onUseActivity(event, target) {
      const item = this.actor.items.get(target.dataset.itemId);
      const activity = item?.system.activities?.get(target.dataset.activityId);
      if (!(await this.#guardUse(item, activity))) return;
      if (activity) activity.use({ event });
      else item?.use({ event });
    }

    static async #onUseItem(event, target) {
      const item = this.actor.items.get(target.dataset.itemId);
      if (!(await this.#guardUse(item, item?.system?.activities?.contents?.[0] ?? null))) return;
      item?.use({ event });
    }

    /**
     * v0.66.0: azione già spesa (o non è il turno) → il giocatore è fermato (anche dall'aggancio di dnd5e);
     * il Master non più in silenzio: gli si chiede se forzare. Attacco extra e azione preparata passano.
     */
    async #guardUse(item, activity) {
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

    static async #onDamage() {
      if (!this.#requireOwner()) return;
      const n = this.#hpAmount();
      if (n) await this.actor.applyDamage(n);
    }

    /** v0.80.1: punti ferita temporanei (non si sommano: dnd5e tiene il valore più alto) */
    static async #onTempHp() {
      if (!this.#requireOwner()) return;
      const n = this.#hpAmount();
      if (!n) return;
      if (typeof this.actor.applyTempHP === "function") await this.actor.applyTempHP(n);
      else await this.actor.update({ "system.attributes.hp.temp": Math.max(n, Number(this.actor.system.attributes?.hp?.temp) || 0) });
    }

    /** v0.80.3: lo scudo apre (o chiude) la «box» dei PF temporanei: il numero al centro e il pulsante Cura (che diventa «Proteggi») */
    static #onTempOpen() { this.#tempBox(); }

    #tempBox(force) {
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

    static async #onHeal() {
      if (!this.#requireOwner()) return;
      if (this.element?.querySelector(".fvee-hp.is-temp")) {     // box dei temporanei aperta: «Proteggi»
        const n = this.#hpAmount();
        if (!n) return;
        this.#tempBox(false);
        if (typeof this.actor.applyTempHP === "function") await this.actor.applyTempHP(n);
        else await this.actor.update({ "system.attributes.hp.temp": Math.max(n, Number(this.actor.system.attributes?.hp?.temp) || 0) });
        return;
      }
      const n = this.#hpAmount();
      if (n) await this.actor.applyDamage(-n);
    }

    static #onHpStep(event, target) {
      const input = this.element.querySelector('[name="hpAmount"]');
      if (!input) return;
      input.value = String(Math.max(1, (Math.floor(Number(input.value)) || 0) + Number(target.dataset.step)));
    }

    static #onShortRest() {
      if (this.#requireOwner()) this.actor.shortRest();
    }

    static #onLongRest() {
      if (this.#requireOwner()) this.actor.longRest();
    }

    static async #onToggleEquip(event, target) {
      if (!this.#requireOwner()) return;
      const item = this.actor.items.get(target.dataset.itemId);
      if (item) await item.update({ "system.equipped": !item.system.equipped });
    }

    static async #onToggleAttune(event, target) {
      if (!this.#requireOwner()) return;
      const item = this.actor.items.get(target.dataset.itemId);
      if (item) await item.update({ "system.attuned": !item.system.attuned });
    }

    static async #onToggleEffect(event, target) {
      if (!this.#requireOwner()) return;
      const effect = fromUuidSync(target.dataset.uuid);
      if (effect) await effect.update({ disabled: !effect.disabled });
    }

    /** Copertura sul proprio personaggio (il Master la vede negli Avvisi; si toglie quando il token si muove). */
    static async #onCoverSet(event, target) {
      if (!this.#requireOwner()) return;
      await setCover(this.actor, target.dataset.cover || "");
    }

    static async #onToggleInspiration() {
      if (!this.#requireOwner()) return;
      await this.actor.update({ "system.attributes.inspiration": !this.actor.system.attributes.inspiration });
    }

    static async #onSetExhaustion(event, target) {
      if (!this.#requireOwner()) return;
      const level = Number(target.dataset.level);
      const current = Number(this.actor.system.attributes.exhaustion) || 0;
      // Clic sul livello attuale = scendi di uno (così si può tornare a 0)
      const next = level === current ? level - 1 : level;
      await this.actor.update({ "system.attributes.exhaustion": Math.max(0, next) });
    }

    static #onSelectTab(event, target) {
      this.#activateTab(target.dataset.tab);
    }

    static #onOpenItem(event, target) {
      this.actor.items.get(target.dataset.itemId)?.sheet?.render({ force: true });
    }

    static #onOpenStandard() {
      const sheet = this.actor.sheet;
      sheet._fveeBypass = true; // evita la riapertura automatica della vista accessibile
      sheet.render({ force: true });
    }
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
