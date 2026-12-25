/**
 * v0.67.0 — Ricerca veloce dei giocatori (come quella dello schermo del Master).
 * Stesso indice (compendi visibili di qualsiasi modulo + contenuti del mondo che il giocatore può vedere),
 * solo le categorie che il Master permette in questo mondo. Dal risultato: leggi, mostra in chat,
 * aggiungi al personaggio (con conferma), apri la scheda completa.
 * Si apre dalla scheda del modulo («Cerca») e dal menu a sinistra di Foundry (strumenti dei token).
 * v0.68.0: ricerca approfondita — filtri a lato (tocco = includi, di nuovo = escludi, di nuovo = niente) con i
 * conteggi, testo cercato anche nella descrizione, nomi in italiano e inglese (Babele), GS da–a per i mostri.
 * v0.69.0: trascina un risultato sulla scheda o sulla mappa, preferiti e recenti (su questo dispositivo),
 * «Ordina per», confronto di due voci affiancate.
 */
import { MODULE_ID, TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "./base-app.js";
import { query, describe, sendToChat, searchIndex, allowedKinds, excludedPacks, FACET_GROUPS, facetLabel, SORTS, indexEntry } from "./gm-search.js";

const L = k => game.i18n.localize(k);
/** Tipi che si possono aggiungere direttamente (classi, sottoclassi, specie e background passano dagli avanzamenti di dnd5e). */
const ADDABLE = new Set(["spell", "feat", "weapon", "equipment", "consumable", "tool", "container", "loot"]);

/** Il giocatore ha acceso la ricerca e il Master gli permette almeno una categoria? */
export function playerSearchOn() {
  try { return !!game.settings.get(MODULE_ID, "playerSearch") && allowedKinds().length > 0; } catch { return false; }
}

/** Aggiunge un oggetto (copia dal compendio o dal mondo) al personaggio; niente doppioni di incantesimi e privilegi. */
export async function addToActor(actor, doc) {
  if (!actor?.isOwner || doc?.documentName !== "Item" || !ADDABLE.has(doc.type)) return false;
  if (["spell", "feat"].includes(doc.type) && actor.items.some(i => i.type === doc.type && i.name === doc.name)) {
    ui.notifications.info(game.i18n.format("FVEE.Edit.AlreadyHas", { name: doc.name }));
    return false;
  }
  const data = doc.toObject();
  delete data._id;
  data._stats ??= {};
  data._stats.compendiumSource = doc.uuid;
  const stack = ["consumable", "loot"].includes(data.type) && actor.items.find(i => i.type === data.type && i.name === data.name);
  if (stack) await stack.update({ "system.quantity": (Number(stack.system.quantity) || 0) + 1 });
  else {
    if (data.system?.equipped !== undefined) data.system.equipped = false;
    await actor.createEmbeddedDocuments("Item", [data]);
  }
  ui.notifications.info(game.i18n.format("FVEE.Edit.AddedOne", { name: doc.name }));
  return true;
}

/* ---------- v0.69.0: preferiti e recenti (impostazioni nascoste, solo su questo dispositivo) ---------- */
const MAX_RECENT = 12, MAX_FAV = 60;
const slim = r => ({ uuid: r.uuid, docName: r.docName ?? null, name: r.name, original: r.original ?? null, img: r.img ?? "", kind: r.kind, meta: r.meta ?? "", source: r.source ?? "" });
const readList = key => { try { const v = game.settings.get(MODULE_ID, key); return Array.isArray(v) ? v : []; } catch { return []; } };
export const favorites = () => readList("searchFavorites");
export const recents = () => readList("searchRecent");
export const isFavorite = uuid => favorites().some(f => f.uuid === uuid);
/** Stella: aggiunge o toglie; restituisce il nuovo stato. */
export async function toggleFavorite(entry) {
  const list = favorites();
  const i = list.findIndex(f => f.uuid === entry.uuid);
  if (i >= 0) list.splice(i, 1); else list.unshift(slim(entry));
  await game.settings.set(MODULE_ID, "searchFavorites", list.slice(0, MAX_FAV));
  return i < 0;
}
export async function pushRecent(entry) {
  const list = recents().filter(r => r.uuid !== entry.uuid);
  list.unshift(slim(entry));
  await game.settings.set(MODULE_ID, "searchRecent", list.slice(0, MAX_RECENT));
}
const DOC_OF = { monster: "Actor", journal: "JournalEntry" };
export const docNameOf = r => r.docName ?? DOC_OF[r.kind] ?? "Item";

export class PlayerSearchApp extends FveeApplication {
  static BASE_WIDTH = 820;

  static DEFAULT_OPTIONS = {
    id: "fvee-player-search",
    classes: ["fvee-psearch"],
    window: { title: "FVEE.PSearch.Title", icon: "fa-solid fa-magnifying-glass" },
    position: { height: 720 },
    actions: {
      psKind: PlayerSearchApp.#onKind,
      psOpenResult: PlayerSearchApp.#onOpenResult,
      psBack: PlayerSearchApp.#onBack,
      psChat: PlayerSearchApp.#onChat,
      psAdd: PlayerSearchApp.#onAdd,
      psOpenFull: PlayerSearchApp.#onOpenFull,
      psFacet: PlayerSearchApp.#onFacet,
      psClear: PlayerSearchApp.#onClear,
      psFilters: PlayerSearchApp.#onFiltersToggle,
      psMore: PlayerSearchApp.#onMore,
      psFav: PlayerSearchApp.#onFav,
      psCompare: PlayerSearchApp.#onCompare,
      psCompareShow: PlayerSearchApp.#onCompareShow,
      psCompareClear: PlayerSearchApp.#onCompareClear,
      psClearRecent: PlayerSearchApp.#onClearRecent
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_PATH}/player-search.hbs`, scrollable: [".fvee-psearch__body"] } };

  /** Apre (o porta davanti) l'unica finestra; `actor` = a chi aggiungere i risultati (di base il proprio personaggio). */
  static open({ actor = null } = {}) {
    if (!playerSearchOn()) { ui.notifications.info(L("FVEE.PSearch.Off")); return null; }
    const existing = foundry.applications.instances.get(this.DEFAULT_OPTIONS.id);
    if (existing) {
      if (actor) existing.actorUuid = actor.uuid;
      existing.render({ force: true }).then(() => { existing.bringToFront?.(); existing.element?.querySelector(".fvee-psearch__q")?.focus(); });
      return existing;
    }
    const app = new this();
    app.actorUuid = actor?.uuid ?? game.user.character?.uuid ?? null;
    app.render({ force: true });
    return app;
  }

  kind = "all";
  query = "";
  detailUuid = null;
  filters = {};          // {gruppo: {valore: 1 | -1}}
  cr = { min: null, max: null };
  limit = 60;
  filtersOpen = false;   // telefono: pannello dei filtri aperto
  folds = {};            // gruppi chiusi a mano
  compare = [];          // v0.69.0: fino a due voci {uuid, name} da confrontare
  comparing = false;     // vista «Confronto» aperta
  #rows = new Map();     // uuid → voce mostrata (per stella e confronto)
  get sort() { try { const v = game.settings.get(MODULE_ID, "searchSort"); return SORTS.includes(v) ? v : "relevance"; } catch { return "relevance"; } }

  get filterCount() {
    return Object.values(this.filters).reduce((n, g) => n + Object.values(g).filter(Boolean).length, 0) + (this.cr.min != null) + (this.cr.max != null);
  }

  get actor() { return this.actorUuid ? fromUuidSync(this.actorUuid, { strict: false }) : game.user.character ?? null; }

  async _prepareContext() {
    const allowed = allowedKinds();
    if (this.kind !== "all" && !allowed.includes(this.kind)) this.kind = "all";
    const kinds = ["all", ...allowed].map(id => ({ id, label: L(`FVEE.GM.Kind.${id}`), active: id === this.kind }));
    const sort = this.sort;
    const sorts = SORTS.map(id => ({ id, label: L(`FVEE.PSearch.Sort.${id}`), active: id === sort }));
    return { kinds, sorts, query: this.query, actorName: this.actor?.isOwner ? this.actor.name : null, filtersOpen: this.filtersOpen,
      hint: game.i18n.format("FVEE.PSearch.Hint", { what: allowed.map(k => L(`FVEE.GM.Kind.${k}`)).join(", ") }) };
  }

  /** Ascoltatori sull'intera finestra: una volta sola (l'elemento resta tra un disegno e l'altro). */
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    // GS da–a (mostri)
    this.element.addEventListener("change", ev => {
      const so = ev.target.closest?.("[data-sort]");
      if (so) { game.settings.set(MODULE_ID, "searchSort", so.value).then(() => { this.limit = 60; this.#run(); }); return; }
      const t = ev.target.closest?.("[data-cr]");
      if (!t) return;
      const n = t.value === "" ? null : Number(t.value);
      this.cr[t.dataset.cr] = Number.isFinite(n) ? n : null;
      this.#run();
    });
    // gruppi dei filtri aperti/chiusi: ricordati finché la finestra è aperta
    this.element.addEventListener("toggle", ev => { const d = ev.target; if (d?.dataset?.fold) this.folds[d.dataset.fold] = !d.open; }, true);
    // Trascinamento: stessi dati dei compendi di Foundry → la scheda (nostra o di dnd5e) e la mappa li capiscono
    this.element.addEventListener("dragstart", ev => {
      const b = ev.target.closest?.(".fvee-psearch__result[data-uuid]");
      if (!b || !ev.dataTransfer) return;
      ev.dataTransfer.setData("text/plain", JSON.stringify({ type: b.dataset.doc || "Item", uuid: b.dataset.uuid }));
      ev.dataTransfer.effectAllowed = "copy";
    });
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const input = this.element.querySelector(".fvee-psearch__q");
    if (!input) return;
    input.addEventListener("input", foundry.utils.debounce(() => { this.query = input.value; this.limit = 60; this.#run(); }, 200));

    input.addEventListener("keydown", ev => {
      if (ev.key === "Enter") { ev.preventDefault(); this.element.querySelector(".fvee-psearch__result")?.click(); }
    });
    input.addEventListener("focus", () => searchIndex(), { once: true });   // prepara l'indice in anticipo
    this.#renderTray();
    if (this.comparing) await this.#showCompare();
    else if (this.detailUuid) await this.#showDetail(this.detailUuid);
    else { await this.#run(); input.focus(); }
  }

  /** Risultati e filtri (solo categorie permesse). */
  async #run() {
    const q = this.query.trim();
    const root = this.element;
    const list = root.querySelector(".fvee-psearch__results"), status = root.querySelector(".fvee-psearch__status");
    if (!list || !status) return;
    this.comparing = false;
    this.detailUuid = null;
    this.#renderTray();
    root.querySelector(".fvee-psearch__detail").hidden = true;
    list.hidden = false;
    const more = root.querySelector(".fvee-psearch__more");
    status.textContent = L("FVEE.GM.Searching");
    const res = await query({ text: q, kind: this.kind, kinds: allowedKinds(), filters: this.filters, cr: this.cr, limit: this.limit, sort: this.sort, packsOff: excludedPacks() });
    if (this.query.trim() !== q) return;   // nel frattempo si è scritto altro
    list.replaceChildren();
    await this.#renderFacets(res.facets);
    const n = this.filterCount;
    const fbtn = root.querySelector(".fvee-psearch__filtersbtn");
    if (fbtn) fbtn.querySelector("span").textContent = n ? game.i18n.format("FVEE.PSearch.FiltersN", { n }) : L("FVEE.PSearch.Filters");
    root.querySelector(".fvee-psearch__clear")?.toggleAttribute("hidden", !n);
    this.#rows.clear();
    if (!q && !res.total && !n && this.kind === "all") {
      status.textContent = L("FVEE.PSearch.StartHint");
      if (more) more.hidden = true;
      this.#renderHome(list);
      return;
    }
    status.textContent = res.total ? game.i18n.format(res.total > res.results.length ? "FVEE.PSearch.FoundOf" : "FVEE.GM.Found", { n: res.results.length, total: res.total }) : L("FVEE.GM.NoMatch");
    const done = root.querySelector(".fvee-psearch__done");
    if (done) done.textContent = game.i18n.format("FVEE.PSearch.ShowN", { n: res.total });
    if (more) more.hidden = res.total <= res.results.length;
    for (const r of res.results) list.append(this.#row(r));
  }

  /** Una riga: risultato (si apre o si trascina) + stella + «Confronta». */
  #row(r) {
    this.#rows.set(r.uuid, r);
    const allowed = allowedKinds();
    const li = document.createElement("li");
    li.className = "fvee-psearch__row";
    const b = document.createElement("button");
    b.type = "button";
    b.className = `fvee-psearch__result is-${r.kind}`;
    b.dataset.action = "psOpenResult";
    b.dataset.uuid = r.uuid;
    b.dataset.doc = docNameOf(r);
    b.draggable = true;
    if (r.img) { const img = document.createElement("img"); img.src = r.img; img.alt = ""; img.width = 36; img.height = 36; img.loading = "lazy"; img.draggable = false; b.append(img); }
    const txt = document.createElement("span");
    txt.className = "fvee-psearch__txt";
    const name = document.createElement("strong"); name.textContent = r.name;
    txt.append(name);
    if (r.original) { const o = document.createElement("span"); o.className = "fvee-psearch__orig"; o.textContent = r.original; o.lang = "en"; txt.append(o); }
    const meta = document.createElement("small"); meta.textContent = [r.meta, r.source].filter(Boolean).join(" · ");
    txt.append(meta);
    if (r.snippet) { const sn = document.createElement("small"); sn.className = "fvee-psearch__snip"; sn.textContent = `${L("FVEE.PSearch.InText")}: ${r.snippet}`; txt.append(sn); }
    b.append(txt);
    li.append(b);
    if (!allowed.includes(r.kind)) { b.disabled = true; b.draggable = false; }
    const fav = isFavorite(r.uuid);
    li.append(this.#iconBtn("psFav", r, fav ? "fa-solid fa-star" : "fa-regular fa-star",
      game.i18n.format(fav ? "FVEE.PSearch.FavRemove" : "FVEE.PSearch.FavAdd", { name: r.name }), fav, "is-fav"));
    const inCmp = this.compare.some(c => c.uuid === r.uuid);
    li.append(this.#iconBtn("psCompare", r, "fa-solid fa-code-compare",
      game.i18n.format(inCmp ? "FVEE.PSearch.CompareRemove" : "FVEE.PSearch.CompareAdd", { name: r.name }), inCmp, "is-cmp"));
    return li;
  }
  #iconBtn(action, r, icon, label, pressed, cls) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `fvee-psearch__icon ${cls}`;
    b.dataset.action = action;
    b.dataset.uuid = r.uuid;
    b.setAttribute("aria-pressed", String(!!pressed));
    b.setAttribute("aria-label", label);
    b.title = label;
    const i = document.createElement("i"); i.className = icon; i.inert = true;
    b.append(i);
    return b;
  }

  /** Pagina iniziale: preferiti e voci aperte di recente (solo categorie ancora permesse dal Master). */
  #renderHome(list) {
    const allowed = allowedKinds(), off = excludedPacks();
    const ok = r => allowed.includes(r.kind) && ![...off].some(p => r.uuid?.startsWith(`Compendium.${p}.`));
    const sect = (title, items, clearAction) => {
      if (!items.length) return;
      const h = document.createElement("li");
      h.className = "fvee-psearch__sect";
      const t = document.createElement("h3"); t.textContent = title;
      h.append(t);
      if (clearAction) {
        const c = document.createElement("button"); c.type = "button"; c.className = "fvee-btn fvee-psearch__sectbtn";
        c.dataset.action = clearAction; c.textContent = L("FVEE.PSearch.ClearRecent");
        h.append(c);
      }
      list.append(h);
      for (const r of items) list.append(this.#row(r));
    };
    sect(L("FVEE.PSearch.Favorites"), favorites().filter(ok));
    sect(L("FVEE.PSearch.Recent"), recents().filter(ok), "psClearRecent");
  }

  /** Vassoio del confronto: chi è dentro, «Confronta» (con due voci) e «Svuota». */
  #renderTray() {
    const tray = this.element?.querySelector(".fvee-psearch__tray");
    if (!tray) return;
    tray.hidden = !this.compare.length || this.comparing;
    const names = tray.querySelector(".fvee-psearch__traynames");
    if (names) names.textContent = this.#cmpNames().join(" · ");
    const go = tray.querySelector("[data-action='psCompareShow']");
    if (go) {
      go.disabled = this.compare.length < 2;
      go.textContent = this.compare.length < 2 ? L("FVEE.PSearch.ComparePickOne") : L("FVEE.PSearch.CompareGo");
    }
  }

  /** Nomi delle voci a confronto; con lo stesso nome si aggiunge la fonte (es. «Longsword · Items (SRD)»). */
  #cmpNames() {
    const same = this.compare.length === 2 && this.compare[0].name === this.compare[1].name;
    return this.compare.map(c => (same && c.source ? `${c.name} · ${c.source}` : c.name));
  }

  /** Due voci affiancate (una sotto l'altra quando la finestra è stretta). */
  async #showCompare() {
    const root = this.element;
    const status = root.querySelector(".fvee-psearch__status");
    if (this.compare.length < 2) { this.comparing = false; return this.#run(); }
    status.textContent = L("FVEE.GM.Loading");
    const names = this.#cmpNames();
    const cols = (await Promise.all(this.compare.map(async (c, i) => { const d = await describe(c.uuid); return d && { ...d, source: c.source ?? "" }; }))).filter(Boolean);
    if (cols.length < 2) { this.comparing = false; status.textContent = L("FVEE.GM.NoMatch"); return; }
    this.#renderTray();
    const box = root.querySelector(".fvee-psearch__detail");
    box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/player-search-compare.hbs`, { cols });
    root.querySelector(".fvee-psearch__results").hidden = true;
    root.querySelector(".fvee-psearch__more")?.setAttribute("hidden", "");
    box.hidden = false;
    status.textContent = game.i18n.format("FVEE.PSearch.CompareTitle", { a: names[0], b: names[1] });
    root.querySelector(".fvee-psearch__body").scrollTop = 0;
    box.querySelector("h3")?.focus();
  }

  /** Filtri a lato: gruppi della categoria scelta (o di quelle presenti), valori con conteggio; i selezionati restano. */
  async #renderFacets(facets) {
    const box = this.element.querySelector(".fvee-psearch__facets");
    if (!box) return;
    const kinds = this.kind === "all" ? Object.keys(FACET_GROUPS).filter(k => k !== "common") : [this.kind];
    const order = [...kinds.flatMap(k => FACET_GROUPS[k] ?? []), ...FACET_GROUPS.common];
    const groups = [];
    for (const g of order) {
      const counts = facets[g] ?? {};
      const sel = this.filters[g] ?? {};
      const values = new Set([...Object.keys(counts), ...Object.keys(sel).filter(v => sel[v])]);
      if (!values.size) continue;
      const items = [...values].map(v => ({ v, label: facetLabel(g, v), n: counts[v] ?? 0, state: sel[v] ?? 0 }))
        .sort((a, b) => (g === "level" ? Number(a.v) - Number(b.v) : (Math.abs(b.state) - Math.abs(a.state)) || (b.n - a.n) || a.label.localeCompare(b.label, game.i18n.lang)));
      groups.push({ key: g, label: L(`FVEE.PSearch.G.${g}`), open: !this.folds[g], items,
        active: items.filter(i => i.state).length });
    }
    const showCr = (this.kind === "all" || this.kind === "monster") && allowedKinds().includes("monster") && (facets.ctype || this.cr.min != null || this.cr.max != null);
    box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/player-search-facets.hbs`,
      { groups, showCr, crMin: this.cr.min ?? "", crMax: this.cr.max ?? "", crOpen: !this.folds.cr });
  }

  async #showDetail(uuid) {
    const root = this.element;
    const status = root.querySelector(".fvee-psearch__status");
    status.textContent = L("FVEE.GM.Loading");
    const data = await describe(uuid);
    if (!data) { status.textContent = L("FVEE.GM.NoMatch"); this.detailUuid = null; return; }
    const doc = await fromUuid(uuid);
    const actor = this.actor;
    data.canAdd = !!(actor?.isOwner && doc?.documentName === "Item" && ADDABLE.has(doc.type));
    data.addLabel = actor ? game.i18n.format("FVEE.PSearch.AddTo", { name: actor.name }) : "";
    data.canOpen = !!doc?.testUserPermission?.(game.user, "LIMITED") || !!doc?.compendium?.visible;
    data.fav = isFavorite(uuid);
    data.inCompare = this.compare.some(c => c.uuid === uuid);
    data.docName = doc?.documentName ?? "Item";
    const entry = this.#rows.get(uuid) ?? await indexEntry(uuid) ?? { uuid, name: data.name, img: data.img, kind: "item", docName: data.docName };
    this.#rows.set(uuid, entry);
    pushRecent(entry);
    const box = root.querySelector(".fvee-psearch__detail");
    box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/player-search-detail.hbs`, data);
    root.querySelector(".fvee-psearch__results").hidden = true;
    root.querySelector(".fvee-psearch__more")?.setAttribute("hidden", "");   // v0.70.0: «Mostra altri» è solo per la lista
    box.hidden = false;
    status.textContent = data.name;
    root.querySelector(".fvee-psearch__body").scrollTop = 0;
    box.querySelector(".fvee-psearch__name")?.focus();
  }

  /** Tocco su un valore: niente → includi → escludi → niente. */
  static #onFacet(event, target) {
    const { group, value } = target.dataset;
    const g = (this.filters[group] ??= {});
    const next = { 0: 1, 1: -1, "-1": 0 }[String(g[value] ?? 0)];
    if (next) g[value] = next; else delete g[value];
    this.limit = 60;
    this.#run().then(() => this.element.querySelector(`[data-action="psFacet"][data-group="${CSS.escape(group)}"][data-value="${CSS.escape(value)}"]`)?.focus());
  }
  static #onClear() { this.filters = {}; this.cr = { min: null, max: null }; this.limit = 60; this.#run(); }
  static #onFiltersToggle() {
    this.filtersOpen = !this.filtersOpen;
    this.element.querySelector(".fvee-psearch__wrap")?.classList.toggle("is-filters-open", this.filtersOpen);
    this.element.querySelector(".fvee-psearch__filtersbtn")?.setAttribute("aria-expanded", String(this.filtersOpen));
    if (this.filtersOpen) this.element.querySelector(".fvee-psearch__facets button, .fvee-psearch__facets input")?.focus();
    else this.element.querySelector(".fvee-psearch__filtersbtn")?.focus();
  }
  static #onMore() { this.limit += 60; this.#run(); }

  static #onKind(event, target) {
    this.kind = target.dataset.kind;
    this.comparing = false;
    this.limit = 60;
    for (const k of this.element.querySelectorAll("[data-kind]")) k.setAttribute("aria-checked", String(k === target));
    this.detailUuid = null;
    this.#run();
  }
  static #onOpenResult(event, target) { this.detailUuid = target.dataset.uuid; this.#showDetail(target.dataset.uuid); }

  /** Stella sulla riga o nel dettaglio. */
  static async #onFav(event, target) {
    const uuid = target.dataset.uuid;
    const entry = this.#rows.get(uuid) ?? await indexEntry(uuid);
    if (!entry) return;
    const on = await toggleFavorite(entry);
    const label = game.i18n.format(on ? "FVEE.PSearch.FavRemove" : "FVEE.PSearch.FavAdd", { name: entry.name });
    for (const b of this.element.querySelectorAll(`[data-action="psFav"][data-uuid="${CSS.escape(uuid)}"]`)) {
      b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", label); b.title = label;
      const i = b.querySelector("i"); if (i) i.className = on ? "fa-solid fa-star" : "fa-regular fa-star";
      const t = b.querySelector("span"); if (t) t.textContent = L(on ? "FVEE.PSearch.FavOn" : "FVEE.PSearch.FavOff");
    }
  }
  /** Mette o toglie una voce dal confronto (massimo due: la terza sostituisce la più vecchia). */
  static async #onCompare(event, target) {
    const uuid = target.dataset.uuid;
    const i = this.compare.findIndex(c => c.uuid === uuid);
    if (i >= 0) this.compare.splice(i, 1);
    else {
      const entry = this.#rows.get(uuid) ?? await indexEntry(uuid);
      if (!entry) return;
      this.compare.push({ uuid, name: entry.name, source: entry.source ?? "" });
      if (this.compare.length > 2) this.compare.shift();
    }
    for (const b of this.element.querySelectorAll('[data-action="psCompare"]')) {
      const on = this.compare.some(c => c.uuid === b.dataset.uuid);
      const name = this.#rows.get(b.dataset.uuid)?.name ?? "";
      b.setAttribute("aria-pressed", String(on));
      const label = game.i18n.format(on ? "FVEE.PSearch.CompareRemove" : "FVEE.PSearch.CompareAdd", { name });
      b.setAttribute("aria-label", label); b.title = label;
      const t = b.querySelector("span"); if (t) t.textContent = L(on ? "FVEE.PSearch.CompareOn" : "FVEE.PSearch.CompareOff");
    }
    this.#renderTray();
  }
  static #onCompareShow() { if (this.compare.length < 2) return; this.comparing = true; this.#renderTray(); this.#showCompare(); }
  static #onCompareClear() {
    this.compare = [];
    if (this.comparing) { this.comparing = false; this.detailUuid = null; this.#run(); }
    else for (const b of this.element.querySelectorAll('[data-action="psCompare"]')) b.setAttribute("aria-pressed", "false");
    this.#renderTray();
    this.element.querySelector(".fvee-psearch__q")?.focus();
  }
  static async #onClearRecent() { await game.settings.set(MODULE_ID, "searchRecent", []); this.#run(); }

  static #onBack() {
    if (this.comparing) { this.comparing = false; this.#run().then(() => this.element.querySelector(".fvee-psearch__tray button")?.focus()); return; }
    const last = this.detailUuid;
    this.detailUuid = null;
    this.#run().then(() => (this.element.querySelector(`[data-uuid="${CSS.escape(last ?? "")}"]`) ?? this.element.querySelector(".fvee-psearch__q"))?.focus());
  }
  static async #onChat(event, target) {
    target.disabled = true;
    try { await sendToChat(target.dataset.uuid); ui.notifications.info(L("FVEE.PSearch.Sent")); } finally { target.disabled = false; }
  }
  static async #onAdd(event, target) {
    const actor = this.actor, doc = await fromUuid(target.dataset.uuid);
    if (!actor || !doc) return;
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FVEE.PSearch.AddTitle", icon: "fa-solid fa-plus" },
      position: { width: Math.min(460, (window.visualViewport?.width ?? window.innerWidth) - 16) },
      classes: ["fvee-mapask"],
      content: `<p>${game.i18n.format("FVEE.PSearch.AddConfirm", { item: foundry.utils.escapeHTML(doc.name), name: foundry.utils.escapeHTML(actor.name) })}</p>`,
      yes: { label: "FVEE.PSearch.AddYes", icon: "fa-solid fa-plus" },
      no: { label: "FVEE.Edit.Cancel", default: true },
      rejectClose: false
    });
    if (!ok) return;
    target.disabled = true;
    try { await addToActor(actor, doc); } finally { target.disabled = false; }
  }
  static async #onOpenFull(event, target) {
    const doc = await fromUuid(target.dataset.uuid);
    doc?.sheet?.render({ force: true });
  }
}

/** Strumento «Cerca» nel menu a sinistra (gruppo dei token) e tasto a scelta. */
export function registerPlayerSearch() {
  Hooks.on("getSceneControlButtons", controls => {
    const tokens = controls?.tokens;
    if (!tokens?.tools) return;
    tokens.tools.fveeSearch = {
      name: "fveeSearch", order: 90, title: "FVEE.PSearch.Title", icon: "fa-solid fa-book-open-reader",
      button: true, visible: playerSearchOn(), onChange: () => PlayerSearchApp.open()
    };
  });
}
