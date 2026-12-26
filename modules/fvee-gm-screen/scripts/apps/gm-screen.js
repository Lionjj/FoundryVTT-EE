/**
 * Fase 2 — Schermo del Master virtuale (solo per il Master, solo su questo dispositivo).
 * Pannello che sale dal basso (½ o ¾ dello schermo) con 4 colonne affiancate:
 *   Gruppo · Regole · Ricerca · Strumenti   (su schermi stretti diventano schede).
 * Si apre dalla linguetta 🛡 in basso o con Alt+M; Esc o la linguetta lo chiudono.
 * È un'applicazione del modulo senza cornice: non modifica la UI di Foundry né il mondo.
 * I tiri segreti restano SOLO qui (nessun messaggio in chat).
 */
import { MODULE_ID, TEMPLATE_PATH, CORE_TEMPLATE_PATH } from "../constants.js";
import { ClientProfile } from "../../../fvee-core/scripts/client-profile.js";
import { API } from "../../../fvee-core/scripts/api.js";
import { COMBAT_ACTIONS, combatContext, isCombatActor, combatState, noticesFor } from "./gm-combat.js";
import { getPartyActors, getPartyMember } from "../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { partySummary } from "./gm-party.js";
import { getPrefs, patchPrefs, pushRecent } from "./gm-prefs.js";
import { wireRules, renderSearchStart, renderSecretHistory } from "./gm-general.js";
import { RULES_IT } from "../../../fvee-core/scripts/data/rules-it.js";
import { SEARCH_KINDS, search, describe, sendToChat, searchIndex } from "../../../fvee-core/scripts/apps/gm-search.js";
import { DC_TABLE, NAME_STYLES, TREASURE_TIERS, rollChoices, secretGroupRoll, randomNames, rollTreasure } from "./gm-tools.js";
import { ALL_SIDES, ApplicationV2, COLUMNS, HandlebarsApplicationMixin, L, MODES, RULES, TP, hideRuler, modesNow, norm, secretHistory, sidesNow } from "./screen/shared.js";
import { applyLayout, sWireRules, watchNarrow, wireSearch, wireTools, wireTurnStrip } from "./screen/wire.js";
import { onCombatTable, onHide, onOpenActor, onPartyExh, onPartyInsp, onPartyMore, onPartyRest, onScreenMode, onSelectCol, onSideCol, onToggleHeight } from "./screen/actions.js";
export { norm };
export class GmScreen extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "fvee-gm-screen",
    tag: "section",
    classes: ["fvee-app", "fvee-gmscreen"],
    window: { frame: false, positioned: false },
    actions: {
      hide: onHide,
      toggleHeight: onToggleHeight,
      selectCol: onSelectCol,
      openActor: onOpenActor,
      partyInsp: onPartyInsp,
      partyMore: onPartyMore,
      partyExh: onPartyExh,
      partyRest: onPartyRest,
      screenMode: onScreenMode,
      sideCol: onSideCol,
      combatPrev: () => game.combats.active?.previousTurn(),
      combatNext: () => game.combats.active?.nextTurn(),
      combatEnd: () => game.combats.active?.endCombat(),
      combatStart: () => game.combats.active?.startCombat(),
      combatRollNpc: () => game.combats.active?.rollNPC(),
      combatTable: onCombatTable,
      ...COMBAT_ACTIONS
    }
  };

  static PARTS = {
    head: { template: `${TEMPLATE_PATH}/gm-screen/head.hbs`, templates: [`${TEMPLATE_PATH}/partials/gm-notices.hbs`] },
    party: { template: `${TEMPLATE_PATH}/gm-screen/party.hbs`, scrollable: [".fvee-gm-col__body"] },
    rules: { template: `${TEMPLATE_PATH}/gm-screen/rules.hbs`, scrollable: [".fvee-gm-col__body"] },
    search: { template: `${TEMPLATE_PATH}/gm-screen/search.hbs`, scrollable: [".fvee-gm-col__body"] },
    tools: { template: `${TEMPLATE_PATH}/gm-screen/tools.hbs`, scrollable: [".fvee-gm-col__body"] },
    combat: { template: `${TEMPLATE_PATH}/gm-screen/combat.hbs`, templates: [`${CORE_TEMPLATE_PATH}/partials/economy.hbs`, `${CORE_TEMPLATE_PATH}/partials/concentration.hbs`, `${TEMPLATE_PATH}/partials/gm-notices.hbs`], scrollable: [".fvee-gm-combat__list", ".fvee-gm-sel", ".fvee-gm-kit"] },
    table: { template: "modules/fvee-table/templates/gm-screen/table.hbs", scrollable: [".fvee-gm-col__body"] }   // dal modulo «fvee-table»
  };

  /** v0.87.0: le azioni della colonna «Tavolo» arrivano dal modulo «fvee-table». */
  _initializeApplicationOptions(options) {
    const o = super._initializeApplicationOptions(options);
    if (TP()) o.actions = { ...o.actions, ...TP().actions };
    return o;
  }

  /** La parte «table» c'è solo col modulo Tavolo attivo (e usa il suo modello). */
  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    if (TP()) parts.table.template = TP().template;
    else delete parts.table;
    return parts;
  }

  /** Modalità attuale: prep | combat | table. All'apertura segue il combattimento. */
  mode = game.combats?.active?.started ? "combat" : "prep";

  /** Pannello accanto al combattimento. */
  /** Pannello accanto al combattimento: chiuso di base (le regole stanno in Generale). */
  side = null;

  /** Colonna mostrata sugli schermi stretti. */
  col = "party";

  /** Categoria scelta nella ricerca. */
  searchKind = "all";

  static get instance() {
    return foundry.applications.instances.get(this.DEFAULT_OPTIONS.id) ?? null;
  }

  static get isOpen() {
    return !!this.instance?.shown;
  }

  /** Apre / chiude con animazione. */
  static async toggle(force) {
    if (!game.user.isGM) return;
    const open = force ?? !this.isOpen;
    let app = this.instance;
    if (open) {
      if (!app?.rendered) app = await (app ?? new this()).render({ force: true });
      app.show();
    } else app?.hide();
  }

  /** Aperto o chiuso: stato vero, non la classe (che arriva un frame dopo per l'animazione). */
  shown = false;

  show() {
    const el = this.element;
    this.shown = true;
    el.hidden = false;
    el.removeAttribute("inert");
    this.bringToFront();
    // un frame dopo, così parte la transizione
    requestAnimationFrame(() => {
      if (!this.shown) return;
      el.classList.add("is-open");
      el.querySelector(".fvee-gm-head__close")?.focus({ preventScroll: true });
    });
    syncTab(true);
  }

  /**
   * v0.55.1: lo schermo non ha cornice, quindi Foundry non lo porta mai davanti (restava sotto le schede, z 50 contro 100+).
   * Usa lo stesso contatore delle finestre: chi tocchi per ultimo sta davanti, gli altri dietro.
   */
  bringToFront() {
    const el = this.element;
    if (!el) return;
    const AV2 = foundry.applications.api.ApplicationV2;
    if (Number(el.style.zIndex) < AV2._maxZ || !el.style.zIndex) el.style.zIndex = String(++AV2._maxZ);
    ui.activeWindow = this;   // così la finestra cliccata dopo torna davanti (Foundry salta l'aumento se era già «attiva»)
    // v0.55.2: davanti a una finestra aperta il vetro diventa pieno (la scheda dietro trasparirebbe e confonde)
    const me = el.getBoundingClientRect();
    const over = me.height > 0 && [...document.querySelectorAll(".application:not(.minimized)")].some(w => {
      if (w === el || !w.offsetParent && getComputedStyle(w).position !== "fixed") return false;
      const r = w.getBoundingClientRect();
      return r.width > 0 && r.left < me.right && r.right > me.left && r.top < innerHeight && r.bottom > innerHeight - el.offsetHeight;
    });
    el.classList.toggle("is-over-windows", over);
  }

  hide({ focusTab = true } = {}) {
    const el = this.element;
    this.shown = false;
    if (!el) return;
    el.classList.remove("is-open");
    el.setAttribute("inert", "");
    syncTab(false);
    if (focusTab) document.getElementById("fvee-gm-tab")?.focus({ preventScroll: true });
  }

  /** Esc di Foundry e altri "chiudi tutto": nascondiamo invece di distruggere. */
  async close(options = {}) {
    if (options.fveeForce) return super.close(options);
    this.hide();
    return this;
  }

  /* ------------------------------ Dati ------------------------------ */

  /** M1 (v0.56.0): dal 150% in su l'altezza ha una sua scelta (di base alta, ¾ dello schermo), salvata per dispositivo. */
  static get tallKey() { return ClientProfile.scale() >= 1.5 ? "gmScreenTallZoom" : "gmScreenTall"; }
  static get tall() { return !!game.settings.get(MODULE_ID, GmScreen.tallKey); }

  /** Colonne della modalità (sugli schermi stretti diventano schede). */
  get modeCols() {
    if (this.mode !== "combat") return MODES[this.mode].cols;
    return ["combat", ...sidesNow().filter(id => !(this._narrow && id === "table"))];
  }

  async _prepareContext() {
    if (!this.modeCols.includes(this.col)) this.col = this.modeCols[0];
    const live = !!game.combats?.active?.started;
    return {
      col: this.col,
      mode: this.mode,
      modes: modesNow().map(([id, m]) => ({ id, icon: m.icon, label: L(`FVEE.GM.Mode.${id}`), active: id === this.mode, live: id === "combat" && live })),
      sides: this.mode === "combat" ? sidesNow().map(id => ({ id, label: L(`FVEE.GM.Col.${id}`), icon: COL_ICONS[id], active: id === this.side })) : [],
      cols: this.modeCols.length > 1 ? this.modeCols.map(id => ({ id, label: L(`FVEE.GM.Col.${id}`), icon: COL_ICONS[id], active: id === this.col })) : [],
      tall: GmScreen.tall,
      narrow: !!this._narrow,
      // «Generale»: gli stessi Avvisi del combattimento (effetti scaduti, coperture...), anche senza combattimento
      notices: this.mode === "prep" ? noticesFor(game.combats?.active ?? null) : null
    };
  }

  async _preparePartContext(partId, context) {
    context = await super._preparePartContext(partId, context);
    context.active = partId === this.col;
    if (partId === "party") {
      const open = getPrefs().partyOpen ?? {};
      context.party = getPartyActors().map(getPartyMember).map(m => ({ ...m, open: !!open[m.id] }));
      context.partySum = partySummary(context.party);
    }
    if (partId === "rules") {
      const open = getPrefs().rulesOpen ?? {};
      context.rules = RULES.map(sec => ({ ...sec, open: !!open[sec.id] }));
    }
    if (partId === "tools") Object.assign(context, {
      choices: rollChoices(),
      defaultChoice: "skill.prc",
      dcs: DC_TABLE.map(d => ({ dc: d.dc, label: L(`FVEE.GM.DCs.${d.key}`) })),
      nameStyles: NAME_STYLES.map(id => ({ id, label: L(`FVEE.GM.NameStyles.${id}`) })),
      tiers: TREASURE_TIERS
    });
    if (partId === "combat") return { ...context, cb: combatContext(), hasTable: !!TP() };
    if (partId === "table") return { ...context, ...(TP()?.context() ?? {}) };
    if (partId === "search") context.kinds = SEARCH_KINDS.map(id => ({ id, label: L(`FVEE.GM.Kind.${id}`), active: id === this.searchKind,
      icon: { all: "fa-solid fa-layer-group", spell: "fa-solid fa-wand-sparkles", monster: "fa-solid fa-dragon", item: "fa-solid fa-sack", feature: "fa-solid fa-medal", journal: "fa-solid fa-book" }[id] ?? "fa-solid fa-circle" }));
    return context;
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    ClientProfile.applyToElement(this.element);
    this.element.classList.toggle("is-tall", !!context.tall);
    applyLayout.call(this);
    watchNarrow.call(this);
    this.element.setAttribute("role", "region");
    this.element.setAttribute("aria-label", L("FVEE.GM.Title"));
    // Un ridisegno mentre lo schermo si sta riaprendo non deve rimetterlo «inerte» (bug di Svela / Piazza l'area)
    if (this.shown) this.element.removeAttribute("inert");
    else this.element.setAttribute("inert", "");
    const did = id => !options.parts || options.parts.includes(id);
    if (did("rules")) sWireRules.call(this);
    if (did("search")) wireSearch.call(this);
    if (did("tools")) wireTools.call(this);
    if (did("table") && TP()) TP().wire(this);
    if (did("combat")) wireTurnStrip.call(this);
    if (!this._keys) {
      this._keys = true;
      this.element.addEventListener("keydown", ev => {
        if (ev.key !== "Escape") return;
        ev.stopPropagation();
        // Menu delle modalità aperto: Esc chiude solo il menu
        const menu = this.element.querySelector(".fvee-gm-modemenu[open]");
        if (menu) { menu.open = false; menu.querySelector("summary")?.focus(); return; }
        this.hide();
      });
      // Toccare lo schermo lo porta davanti alle finestre aperte; un tocco fuori dal menu delle modalità lo chiude
      this.element.addEventListener("pointerdown", ev => {
        this.bringToFront();
        const menu = this.element.querySelector(".fvee-gm-modemenu[open]");
        if (menu && !menu.contains(ev.target)) menu.open = false;
      }, { capture: true });
      // Clic sulla mappa: lo schermo scende per farti vedere cosa c'è sotto (si riapre dalla linguetta 🛡)
      document.addEventListener("pointerdown", ev => {
        if (this.shown && ev.target?.id === "board") this.hide({ focusTab: false });   // la tastiera resta alla mappa
      }, { capture: true });
      // Bersaglio del mostro: la scelta vale quando cambia la tendina (le azioni data-action scattano solo al clic,
      // cioè PRIMA di scegliere: al ridisegno successivo tornava il bersaglio vecchio)
      // Menu «Correggi»: se aprendolo uscirebbe dalla colonna, si sposta verso l'interno
      this.element.addEventListener("toggle", ev => {
        const d = ev.target;
        // Avvisi piegati/aperti dal Master: lo stato resta ai ridisegni
        if (d?.matches?.(".fvee-gm-notices")) {
          combatState.noticesFolded = d.open ? null : (d.querySelectorAll(".fvee-gm-notice").length || 0);
          return;
        }
        if (!d?.matches?.(".fvee-eco__more") || !d.open) return;
        const menu = d.querySelector(".fvee-eco__menu");
        const box = d.closest(".fvee-gm-combat > *") ?? this.element;
        if (!menu) return;
        menu.style.left = "";
        const m = menu.getBoundingClientRect(), b = box.getBoundingClientRect();
        const over = m.right - (b.right - 8);
        if (over > 0) menu.style.left = `${-Math.min(over, Math.max(0, m.left - b.left - 8))}px`;
      }, true);
      this.element.addEventListener("change", ev => {
        if (ev.target?.name === "kitTarget") COMBAT_ACTIONS.kitTarget.call(this, ev, ev.target);
      });
    }
  }

  onProfileChanged(profile) {
    if (!this.rendered) return;
    ClientProfile.applyToElement(this.element, profile);
    // Lo zoom cambia anche l'altezza (M1) e, dopo che la sonda ha misurato, «stretto» o no
    const tall = GmScreen.tall;
    this.element.classList.toggle("is-tall", tall);
    this.element.querySelector("[data-action='toggleHeight']")?.setAttribute("aria-pressed", String(tall));
  }

  /** Modalità e pannello accanto: solo attributi e classi, nessun nuovo render. */
  /**
   * v0.55.2: «stretto» = meno di 1100 px a zoom 100% (= 78,6 em dello schermo). Una sonda larga 78,6 em misura lo zoom:
   * se lo zoom o la finestra cambiano, il ResizeObserver avvisa (nessun controllo continuo).
   */
  /**
   * M2 (v0.56.0): la striscia dei turni (poco spazio) sfuma a destra se c'è altro, e il turno attuale resta in vista.
   * Solo eventi (scroll, ResizeObserver), nessun controllo continuo.
   */

  /** Cambia modalità (anche in automatico quando il combattimento parte o finisce). */
  setMode(mode) {
    if (!MODES[mode] || mode === this.mode || (mode === "table" && !TP())) return;
    this.mode = mode;
    this.col = this.modeCols[0];   // v0.56.0: prima restava «table» e al 200% il Tavolo compariva dentro Combattimento
    if (this.rendered) this.render({ parts: ["head"] }).then(() => applyLayout.call(this));
  }

  /** Aggiorna la lista del combattimento (e il pallino "in corso"). */
  refreshCombat() {
    if (this.rendered) this.render({ parts: ["head", "combat"] });
  }

  /** Aggiorna solo la colonna Gruppo (chiamato dagli hook, con ritardo). */
  refreshParty() {
    if (this.rendered) this.render({ parts: ["party"] });
  }

  /* ------------------------------ Azioni ------------------------------ */

  /**
   * Riposo di gruppo. Con il gruppo principale di dnd5e (game.actors.party) si usa il suo riposo: la finestra di dnd5e
   * fa scegliere i membri e manda la richiesta ai giocatori (ognuno spende i suoi Dadi Vita).
   * Senza: conferma, poi riposo di ogni personaggio del Gruppo senza finestre (nessun Dado Vita speso).
   */
}

const COL_ICONS = {
  party: "fa-solid fa-users",
  rules: "fa-solid fa-book-open",
  search: "fa-solid fa-magnifying-glass",
  tools: "fa-solid fa-dice-d20",
  combat: "fa-solid fa-swords",
  table: "fa-solid fa-chess-board"
};

/**
 * Trascinamento dei risultati sulla mappa (o su una scheda): usa il formato di Foundry {type, uuid}.
 * Mostri: Foundry crea il token e, se vengono da un compendio, li importa nel mondo. Per non creare
 * copie a ogni trascinamento, se il mostro è già stato importato si usa quello del mondo.
 * Durante il trascinamento lo schermo diventa trasparente e lascia passare il rilascio sulla mappa.
 */
const DRAG_TYPE = { monster: "Actor", spell: "Item", item: "Item", feature: "Item", journal: "JournalEntry" };
export function makeDraggable(el, r, app) {
  const type = r.kind === "journal" ? r.docName : DRAG_TYPE[r.kind];   // v0.93.0: anche singole pagine; i nostri riassunti non si trascinano
  if (!type) return;
  el.draggable = true;
  el.dataset.tooltip = L(r.kind === "monster" ? "FVEE.GM.DragMonster" : "FVEE.GM.DragOther");
  el.addEventListener("dragstart", ev => {
    let uuid = r.uuid;
    if (type === "Actor" && uuid.startsWith("Compendium.")) {
      const existing = game.actors.find(a => a._stats?.compendiumSource === uuid);
      if (existing) uuid = existing.uuid;
    }
    ev.dataTransfer.setData("text/plain", JSON.stringify({ type, uuid }));
    ev.dataTransfer.effectAllowed = "copy";
    setTimeout(() => app.element.classList.add("is-dropping"), 0);
  });
  el.addEventListener("dragend", () => app.element.classList.remove("is-dropping"));
}

/* ------------------------- Linguetta 🛡 in basso ------------------------- */

function syncTab(open) {
  const tab = document.getElementById("fvee-gm-tab");
  if (!tab) return;
  tab.setAttribute("aria-expanded", String(open));
  tab.classList.toggle("is-open", open);
}

function ensureTab() {
  if (!game.user.isGM || document.getElementById("fvee-gm-tab")) return;
  const tab = document.createElement("button");
  tab.type = "button";
  tab.id = "fvee-gm-tab";
  tab.className = "fvee-gm-tab";
  tab.setAttribute("aria-controls", "fvee-gm-screen");
  tab.setAttribute("aria-expanded", "false");
  tab.dataset.tooltip = `${L("FVEE.GM.Title")} (Alt+M)`;
  tab.innerHTML = `<i class="fa-solid fa-shield-halved" inert></i><span>${foundry.utils.escapeHTML(L("FVEE.GM.Tab"))}</span>`;
  tab.addEventListener("click", () => GmScreen.toggle());
  document.body.append(tab);
}

/* ------------------------- Aggiornamenti dal vivo ------------------------- */

const refresh = foundry.utils.debounce(() => GmScreen.instance?.refreshParty(), 200);
const isPartyActor = a => a?.type === "character" && a.hasPlayerOwner;

export function registerGmScreen() {
  Hooks.once("ready", ensureTab);
  for (const h of ["updateActor", "createActor", "deleteActor"]) Hooks.on(h, a => { if (isPartyActor(a)) refresh(); });
  for (const h of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"]) {
    Hooks.on(h, doc => {
      const actor = doc.parent?.documentName === "Actor" ? doc.parent : doc.parent?.parent;
      if (isPartyActor(actor)) refresh();
    });
  }
  Hooks.on("userConnected", refresh);
  // Combattimento: lista sempre aggiornata; quando parte o finisce lo schermo cambia modalità da solo
  let wasLive = null;
  const onCombat = foundry.utils.debounce(() => {
    const app = GmScreen.instance;
    const live = !!game.combats?.active?.started;
    if (app && wasLive !== null && live !== wasLive) app.setMode(live ? "combat" : "prep");
    wasLive = live;
    app?.refreshCombat();
  }, 100);
  Hooks.once("ready", () => { wasLive = !!game.combats?.active?.started; });
  for (const h of ["createCombat", "updateCombat", "deleteCombat", "createCombatant", "updateCombatant", "deleteCombatant"]) Hooks.on(h, onCombat);
  // PF, condizioni ed effetti dei combattenti
  const onFighter = foundry.utils.debounce(() => GmScreen.instance?.refreshCombat(), 120);
  for (const h of ["updateActor", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect", "updateItem"]) {
    Hooks.on(h, doc => { if (isCombatActor(doc)) onFighter(); });
  }
  Hooks.on("updateToken", doc => { if (doc.actor && isCombatActor(doc.actor)) onFighter(); });
  // Effetti scaduti anche fuori dal combattimento (tempo che passa): la domanda compare negli Avvisi
  Hooks.on("updateActiveEffect", (e, changes) => { if (changes?.duration && "expired" in changes.duration) onFighter(); });
  // Ultimi tiri: lo schermo copre la chat, i tiri dei giocatori si vedono qui
  for (const h of ["createChatMessage", "updateChatMessage", "deleteChatMessage"]) Hooks.on(h, m => { if (m?.rolls?.length) onFighter(); });
  Hooks.on("targetToken", (user, token) => { if (user.isSelf && token.actor && isCombatActor(token.actor)) onFighter(); });
  // Il pannello Tavolo segue zone e scena
  const refreshTable = foundry.utils.debounce(() => { const a = GmScreen.instance; if (a?.rendered && TP()) a.render({ parts: ["table"] }); }, 150);
  for (const h of ["canvasReady", "createAmbientLight", "deleteAmbientLight", "updateScene", "userConnected"]) Hooks.on(h, refreshTable);
}
