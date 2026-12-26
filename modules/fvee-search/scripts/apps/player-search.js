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
 * v0.93.0: finestra nuova — elenco a gruppi e lettura affiancata (stretta: due schermate), pagina iniziale con
 * riquadri e «Regole al volo», filtri in un pannello, comandi secondari in «…». Il motore è nel Core (gm-search.js).
 */
import { MODULE_ID, TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "../../../fvee-core/scripts/apps/base-app.js";
import { ClientProfile } from "../../../fvee-core/scripts/client-profile.js";
import { query, describe, sendToChat, searchIndex, allowedKinds, excludedPacks, FACET_GROUPS, facetLabel, SORTS, indexEntry, ruleEntry, openFull, worldEdition } from "../../../fvee-core/scripts/apps/gm-search.js";

const L = k => game.i18n.localize(k);
import { ADDABLE, playerSearchOn, addToActor } from "../../../fvee-core/scripts/apps/search-shared.js";
export { ADDABLE, playerSearchOn, addToActor };

/* ---------- v0.69.0: preferiti e recenti (impostazioni nascoste, solo su questo dispositivo) ---------- */
const MAX_RECENT = 12, MAX_FAV = 60;
const slim = r => ({ uuid: r.uuid, docName: r.docName ?? null, name: r.name, original: r.original ?? null, img: r.img ?? "", kind: r.kind, meta: r.meta ?? "", source: r.source ?? "", ...(r.icon ? { icon: r.icon } : {}) });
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
/** Icona e regole pronte della pagina iniziale. */
const KIND_ICON = { spell: "fa-solid fa-wand-sparkles", item: "fa-solid fa-shield-halved", feature: "fa-solid fa-star", journal: "fa-solid fa-book-open", monster: "fa-solid fa-dragon" };
const QUICK_RULES = ["Prono", "Afferrato", "Copertura", "Concentrazione", "Nascondersi", "Attacco di opportunità", "Riposo breve", "Riposo lungo"];
const PER_KIND = 5;
const DOC_OF = { monster: "Actor", journal: "JournalEntry" };
export const docNameOf = r => r.docName ?? DOC_OF[r.kind] ?? "Item";

export class PlayerSearchApp extends FveeApplication {
  static BASE_WIDTH = 960;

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
      psClearRecent: PlayerSearchApp.#onClearRecent,
      psRule: PlayerSearchApp.#onRule
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_PATH}/player-search.hbs`, scrollable: [".fvee-psearch__body", ".fvee-psearch__home"] } };

  /** Altezza che segue l'ingrandimento, senza uscire dallo schermo. */
  static scaledHeight(view = window) { return Math.min(Math.round(720 * ClientProfile.scale()), Math.max(320, view.innerHeight - 32)); }
  /** Cambia l'ingrandimento con la finestra aperta: l'altezza resta definita (dentro scorrono le parti). */
  onProfileChanged(profile) {
    super.onProfileChanged(profile);
    if (this.rendered) this.setPosition({ height: this.constructor.scaledHeight(this.element.ownerDocument?.defaultView ?? window) });
  }

  /** Apre (o porta davanti) l'unica finestra; `actor` = a chi aggiungere i risultati (di base il proprio personaggio). */
  static open({ actor = null } = {}) {
    if (!playerSearchOn()) { ui.notifications.info(L("FVEE.PSearch.Off")); return null; }
    const existing = foundry.applications.instances.get(this.DEFAULT_OPTIONS.id);
    if (existing) {
      if (actor) existing.actorUuid = actor.uuid;
      existing.render({ force: true }).then(() => { existing.bringToFront?.(); existing.element?.querySelector(".fvee-psearch__q")?.focus(); });
      return existing;
    }
    const app = new this({ position: { height: this.scaledHeight() } });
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
    const tiles = allowed.map(id => ({ id, icon: KIND_ICON[id], label: L(`FVEE.GM.Kind.${id}`), hint: L(`FVEE.PSearch.Tile.${id}`) }));
    const rules = allowed.includes("journal") && game.i18n.lang === "it" && worldEdition() === "2024" ? QUICK_RULES : [];
    return { kinds, sorts, tiles, rules, query: this.query, filtersOpen: this.filtersOpen };
  }

  get #wrap() { return this.element?.querySelector(".fvee-psearch__wrap"); }
  /** Finestra stretta (telefono o ingrandimento alto): elenco e lettura sono due schermate. */
  get #narrow() { return getComputedStyle(this.#wrap).getPropertyValue("--ps-narrow").trim() === "1"; }
  #view(v) {
    const w = this.#wrap;
    // una voce aperta dalla pagina iniziale: a sinistra restano preferiti e recenti, e «Risultati» riporta all'inizio
    if (v === "read" && w.dataset.view === "home") { w.dataset.from = "home"; this.#renderHome(w.querySelector(".fvee-psearch__results")); }
    else if (v !== "read") delete w.dataset.from;
    if (v !== "home") w.querySelector(".fvee-psearch__mine")?.replaceChildren();   // niente voci doppie nascoste
    w.dataset.view = v;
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
    this.element.addEventListener("keydown", ev => this.#onKey(ev));
    // «…» si chiude toccando altrove
    this.element.addEventListener("click", ev => { for (const d of this.element.querySelectorAll(".fvee-psearch__menu[open]")) if (!d.contains(ev.target)) d.open = false; });
    this.#ready = Hooks.on("fveeSearchReady", () => { if (this.partial && this.rendered) this.#run({ keep: true }); });
  }
  #ready = null;
  _onClose(options) { super._onClose?.(options); if (this.#ready != null) Hooks.off("fveeSearchReady", this.#ready); this.#ready = null; }

  /** Frecce nell'elenco e nelle schede, Esc = un passo indietro (la finestra si chiude solo quando non c'è altro da chiudere). */
  #onKey(ev) {
    const t = ev.target, root = this.element;
    if (ev.key === "Escape") {
      const menu = root.querySelector(".fvee-psearch__menu[open]");
      if (menu) { menu.open = false; menu.querySelector("summary").focus(); }
      else if (this.filtersOpen) PlayerSearchApp.#onFiltersToggle.call(this);
      else if (["read", "compare"].includes(this.#wrap.dataset.view) && (this.#narrow || this.comparing || t.closest?.(".fvee-psearch__read"))) PlayerSearchApp.#onBack.call(this);
      else return;
      ev.preventDefault(); ev.stopPropagation();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (step && (t.matches?.(".fvee-psearch__q") || t.matches?.(".fvee-psearch__result"))) {
      const rows = [...root.querySelectorAll(".fvee-psearch__result:not(:disabled)")].filter(r => r.offsetParent !== null), i = rows.indexOf(t) + step;
      const to = i < 0 ? root.querySelector(".fvee-psearch__q") : rows[Math.min(i, rows.length - 1)];
      if (to) { ev.preventDefault(); to.focus(); }
      return;
    }
    const side = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
    if (side && t.matches?.(".fvee-psearch__kind")) {
      const all = [...root.querySelectorAll(".fvee-psearch__kind")];
      ev.preventDefault();
      const to = all[(all.indexOf(t) + side + all.length) % all.length]; to.focus(); to.click();
    }
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    const input = this.element.querySelector(".fvee-psearch__q");
    if (!input) return;
    input.addEventListener("input", foundry.utils.debounce(() => { this.query = input.value; this.limit = 60; this.#run(); }, 200));

    input.addEventListener("keydown", ev => {
      if (ev.key === "Enter") { ev.preventDefault(); this.element.querySelector(".fvee-psearch__result")?.click(); }
    });
    input.addEventListener("focus", () => searchIndex({ quick: true }), { once: true });   // prepara l'indice in anticipo
    this.#renderTray();
    const open = this.detailUuid, cmp = this.comparing;
    await this.#run({ keep: true });
    if (cmp) await this.#showCompare();
    else if (open) await this.#showDetail(open);
    else if (!document.body.classList.contains("fvee-compact")) input.focus();   // telefono: la tastiera non deve coprire la pagina iniziale
  }

  /** Risultati e filtri (solo categorie permesse). `keep`: la voce aperta resta dov'è. */
  async #run({ keep = false } = {}) {
    const q = this.query.trim();
    const root = this.element;
    const list = root.querySelector(".fvee-psearch__results"), status = root.querySelector(".fvee-psearch__status");
    if (!list || !status) return;
    const n = this.filterCount, turn = ++this.#turn;
    this.comparing = false;
    if (!keep) this.detailUuid = null;
    const count = root.querySelector(".fvee-psearch__fcount");
    if (count) { count.hidden = !n; count.textContent = n; }
    root.querySelector(".fvee-psearch__filtersbtn")?.setAttribute("aria-label", n ? game.i18n.format("FVEE.PSearch.FiltersN", { n }) : L("FVEE.PSearch.Filters"));
    root.querySelector(".fvee-psearch__clear")?.toggleAttribute("disabled", !n);
    this.#renderTray();
    const home = !q && !n && this.kind === "all";
    if (home) {
      this.#view("home");
      this.partial = false;
      this.detailUuid = null;
      list.replaceChildren(); status.textContent = "";
      this.#emptyRead();
      await this.#renderFacets({});
      this.#renderHome(root.querySelector(".fvee-psearch__mine"));
      return;
    }
    const slow = setTimeout(() => { if (turn === this.#turn) status.textContent = L("FVEE.GM.Searching"); }, 150);
    const res = await query({ text: q, kind: this.kind, kinds: allowedKinds(), filters: this.filters, cr: this.cr, limit: this.limit, sort: this.sort, packsOff: excludedPacks(), perKind: PER_KIND, quick: true });
    clearTimeout(slow);
    if (turn !== this.#turn || !this.rendered) return;   // nel frattempo si è scritto altro
    this.partial = res.partial;
    await this.#renderFacets(res.facets);
    this.#rows.clear();
    status.textContent = (res.total ? game.i18n.format("FVEE.GM.Found", { n: res.total }) : L("FVEE.GM.NoMatch")) + (res.partial ? ` ${L("FVEE.PSearch.Partial")}` : "");
    const done = root.querySelector(".fvee-psearch__done");
    if (done) done.textContent = game.i18n.format("FVEE.PSearch.ShowN", { n: res.total });
    const groups = this.kind === "all" ? Object.keys(KIND_ICON).filter(k => res.kinds[k]) : [this.kind];
    if (this.kind === "all") { const first = k => res.results.findIndex(r => r.kind === k); groups.sort((a, b) => first(a) - first(b)); }
    list.replaceChildren(...groups.map(k => this.#group(k, res.results.filter(r => r.kind === k), res.kinds[k] ?? 0)));
    if (!res.total && n) { const b = document.createElement("button"); b.type = "button"; b.className = "fvee-btn"; b.dataset.action = "psClear"; b.textContent = L("FVEE.PSearch.Clear"); list.replaceChildren(b); }
    root.querySelector(".fvee-psearch__more")?.toggleAttribute("hidden", this.kind === "all" || res.total <= res.results.length);
    if (this.detailUuid) { this.#markOpen(); return; }
    this.#view("list");
    this.#emptyRead();
    // Nome esatto e finestra larga: la voce si legge subito a destra, senza rubare il cursore
    const top = res.results[0];
    if (top?.exact && !this.#narrow) this.#showDetail(top.uuid, { preview: true });
  }
  #turn = 0;
  partial = false;

  #emptyRead() {
    const r = this.element.querySelector(".fvee-psearch__read");
    r.querySelector(".fvee-psearch__detail").hidden = true;
    r.querySelector(".fvee-psearch__empty").hidden = false;
  }
  #markOpen() { for (const b of this.element.querySelectorAll(".fvee-psearch__result")) b.toggleAttribute("aria-current", b.dataset.uuid === this.detailUuid); }

  /** Un gruppo dell'elenco: titolo con il numero, voci, «Vedi tutti». */
  #group(kind, rows, total) {
    const g = document.createElement("section");
    g.className = "fvee-psearch__groupbox";
    if (this.kind === "all") {
      const h = document.createElement("h3");
      const t = document.createElement("span"); t.textContent = L(`FVEE.GM.Kind.${kind}`);
      const n = document.createElement("span"); n.className = "fvee-psearch__n"; n.textContent = total;
      h.append(t, n); g.append(h);
    }
    g.append(this.#ul(rows));
    if (this.kind === "all" && total > rows.length) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "fvee-psearch__all"; b.dataset.action = "psKind"; b.dataset.kind = kind;
      b.textContent = game.i18n.format("FVEE.PSearch.SeeAll", { n: total });
      g.append(b);
    }
    return g;
  }
  #ul(rows) { const ul = document.createElement("ul"); ul.className = "fvee-psearch__rows"; ul.append(...rows.map(r => this.#row(r))); return ul; }

  /** Una riga: icona, nome, una sola riga di dettagli (si apre o si trascina). */
  #row(r) {
    this.#rows.set(r.uuid, r);
    const li = document.createElement("li");
    li.className = "fvee-psearch__row";
    const b = document.createElement("button");
    b.type = "button";
    b.className = `fvee-psearch__result is-${r.kind}`;
    b.dataset.action = "psOpenResult";
    b.dataset.uuid = r.uuid;
    b.dataset.doc = docNameOf(r);
    b.draggable = !r.uuid.startsWith("fvee-rule:");
    const book = r.kind === "journal" && (!r.img || r.img === "icons/svg/book.svg");
    if (r.icon || book || !r.img) {
      const p = document.createElement("span"); p.className = "fvee-psearch__pic";
      const i = document.createElement("i"); i.className = r.icon ?? KIND_ICON[r.kind]; i.inert = true; p.append(i); b.append(p);
    } else { const img = document.createElement("img"); img.src = r.img; img.alt = ""; img.width = 40; img.height = 40; img.loading = "lazy"; img.draggable = false; b.append(img); }
    const txt = document.createElement("span");
    txt.className = "fvee-psearch__txt";
    const name = document.createElement("strong"); name.textContent = r.name;
    txt.append(name);
    const meta = document.createElement("small");
    const parts = [r.meta || (r.own ? r.source : "")].filter(Boolean);
    meta.append(parts.join(" · "));
    if (r.original) { const o = document.createElement("i"); o.lang = "en"; o.textContent = r.original; meta.append(parts.length ? " · " : "", o); }
    if (r.ed && r.ed !== worldEdition()) { const s = document.createElement("span"); s.className = "fvee-psearch__ed"; s.textContent = r.ed; s.setAttribute("aria-label", game.i18n.format("FVEE.PSearch.Edition", { ed: r.ed })); meta.append(" ", s); }
    txt.append(meta);
    if (r.snippet) { const sn = document.createElement("small"); sn.className = "fvee-psearch__snip"; sn.textContent = r.snippet; txt.append(sn); }
    b.append(txt);
    if (isFavorite(r.uuid)) { const s = document.createElement("i"); s.className = "fa-solid fa-star fvee-psearch__star"; s.setAttribute("role", "img"); s.setAttribute("aria-label", L("FVEE.PSearch.FavOn")); b.append(s); }
    li.append(b);
    return li;
  }

  /** Pagina iniziale: preferiti e voci aperte di recente (solo categorie ancora permesse dal Master). */
  #renderHome(box) {
    if (!box) return;
    box.replaceChildren();
    const allowed = allowedKinds(), off = excludedPacks();
    const ok = r => allowed.includes(r.kind) && ![...off].some(p => r.uuid?.startsWith(`Compendium.${p}.`));
    const sect = (title, items, clearAction) => {
      if (!items.length) return;
      const h = document.createElement("div");
      h.className = "fvee-psearch__sect";
      const t = document.createElement("h3"); t.textContent = title;
      h.append(t);
      if (clearAction) {
        const c = document.createElement("button"); c.type = "button"; c.className = "fvee-btn fvee-psearch__sectbtn";
        c.dataset.action = clearAction; c.textContent = L("FVEE.PSearch.ClearRecent");
        h.append(c);
      }
      box.append(h, this.#ul(items));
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
    root.querySelector(".fvee-psearch__empty").hidden = true;
    box.hidden = false;
    this.#view("compare");
    status.textContent = game.i18n.format("FVEE.PSearch.CompareTitle", { a: names[0], b: names[1] });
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
      // aperti solo i primi due gruppi e quelli con un filtro scelto: il pannello resta corto
      const n = items.filter(i => i.state).length;
      groups.push({ key: g, label: L(`FVEE.PSearch.G.${g}`), open: this.folds[g] === undefined ? (groups.length < 2 || n > 0) : !this.folds[g], items,
        active: items.filter(i => i.state).length });
    }
    const showCr = (this.kind === "all" || this.kind === "monster") && allowedKinds().includes("monster") && (facets.ctype || this.cr.min != null || this.cr.max != null);
    box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/player-search-facets.hbs`,
      { groups, showCr, crMin: this.cr.min ?? "", crMax: this.cr.max ?? "", crOpen: !this.folds.cr });
  }

  /** Apre una voce nella lettura. `preview`: mostrata da sola (non va nei recenti e il cursore resta nel campo). */
  async #showDetail(uuid, { preview = false } = {}) {
    const root = this.element, turn = ++this.#reading;
    const box = root.querySelector(".fvee-psearch__detail"), empty = root.querySelector(".fvee-psearch__empty");
    const wait = preview ? null : setTimeout(() => { if (turn === this.#reading) { box.hidden = true; empty.hidden = false; empty.querySelector("p").textContent = L("FVEE.GM.Loading"); this.#view("read"); } }, 200);
    const data = await describe(uuid).catch(() => null);
    clearTimeout(wait);
    if (turn !== this.#reading || !this.rendered) return;
    empty.querySelector("p").textContent = L("FVEE.PSearch.ReadHint");
    if (!data) { if (preview) return; this.detailUuid = null; this.#view("list"); this.#emptyRead(); root.querySelector(".fvee-psearch__status").textContent = L("FVEE.GM.NoMatch"); return; }
    uuid = data.uuid;
    const doc = uuid.startsWith("fvee-rule:") ? null : await fromUuid(uuid);
    const entry = this.#rows.get(uuid) ?? await indexEntry(uuid) ?? { uuid, name: data.name, img: data.img, kind: "item", docName: doc?.documentName ?? "Item" };
    if (turn !== this.#reading || !this.rendered) return;
    const actor = this.actor;
    data.canAdd = !!(actor?.isOwner && doc?.documentName === "Item" && ADDABLE.has(doc.type));
    data.addLabel = actor ? game.i18n.format("FVEE.PSearch.AddTo", { name: actor.name.split(" ")[0] }) : "";
    data.canOpen = !!doc?.testUserPermission?.(game.user, "LIMITED") || !!(doc?.compendium ?? doc?.parent?.compendium)?.visible;
    data.fav = isFavorite(uuid);
    data.inCompare = this.compare.some(c => c.uuid === uuid);
    data.oldEd = entry.ed && entry.ed !== worldEdition() ? entry.ed : "";
    if (entry.kind === "journal" && !data.icon) data.icon = KIND_ICON.journal;
    this.#rows.set(uuid, entry);
    if (!preview) pushRecent(entry);
    box.innerHTML = await foundry.applications.handlebars.renderTemplate(`${TEMPLATE_PATH}/player-search-detail.hbs`, data);
    empty.hidden = true;
    box.hidden = false;
    this.detailUuid = uuid;
    this.#markOpen();
    if (!preview) { this.#view("read"); this.#wrap.scrollTop = 0; }
    if (!preview) box.querySelector(".fvee-psearch__name")?.focus({ preventScroll: true });
  }
  #reading = 0;

  /** Tocco su un valore: niente → includi → escludi → niente. */
  static #onFacet(event, target) {
    const { group, value } = target.dataset;
    const g = (this.filters[group] ??= {});
    const next = { 0: 1, 1: -1, "-1": 0 }[String(g[value] ?? 0)];
    if (next) g[value] = next; else delete g[value];
    this.limit = 60;
    this.#run({ keep: true }).then(() => this.element.querySelector(`[data-action="psFacet"][data-group="${CSS.escape(group)}"][data-value="${CSS.escape(value)}"]`)?.focus());
  }
  static #onClear() { this.filters = {}; this.cr = { min: null, max: null }; this.limit = 60;
    // il pulsante si spegne: il cursore passa al campo (o ai filtri aperti), così la tastiera non si perde
    this.#run({ keep: true }).then(() => this.element?.querySelector(this.filtersOpen ? ".fvee-psearch__sidebody select" : ".fvee-psearch__q")?.focus());
  }
  static #onFiltersToggle() {
    this.filtersOpen = !this.filtersOpen;
    this.element.querySelector(".fvee-psearch__wrap")?.classList.toggle("is-filters-open", this.filtersOpen);
    this.element.querySelector(".fvee-psearch__filtersbtn")?.setAttribute("aria-expanded", String(this.filtersOpen));
    if (this.filtersOpen) this.element.querySelector(".fvee-psearch__sidebody select")?.focus();
    else this.element.querySelector(".fvee-psearch__filtersbtn")?.focus();
  }
  static #onMore() { this.limit += 60; this.#run({ keep: true }); }

  static #onKind(event, target) {
    this.kind = target.dataset.kind;
    // i filtri di un'altra categoria (es. il livello degli incantesimi) qui nasconderebbero tutto: restano solo quelli che valgono
    const valid = [...(FACET_GROUPS[this.kind] ?? []), ...FACET_GROUPS.common];
    this.filters = Object.fromEntries(Object.entries(this.filters).filter(([g]) => valid.includes(g)));
    if (this.kind !== "monster") this.cr = { min: null, max: null };
    this.comparing = false;
    this.limit = 60;
    // le schede restano ferme; «Vedi tutti» e i riquadri iniziali scelgono la stessa scheda
    for (const k of this.element.querySelectorAll(".fvee-psearch__kind")) {
      const on = k.dataset.kind === this.kind;
      k.setAttribute("aria-checked", String(on));
      if (on) k.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }
    this.element.querySelector(".fvee-psearch__body").scrollTop = 0;
    this.detailUuid = null;
    this.#run();
  }
  static #onOpenResult(event, target) { this.#showDetail(target.dataset.uuid); }
  /** «Regole al volo»: apre subito il riassunto, con la ricerca già scritta. */
  static async #onRule(event, target) {
    const title = target.dataset.rule, e = await ruleEntry(title);
    if (!e) return;
    this.query = title; this.element.querySelector(".fvee-psearch__q").value = title;
    await this.#run();
    this.#showDetail(e.uuid);
  }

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
    const row = this.element.querySelector(`.fvee-psearch__result[data-uuid="${CSS.escape(uuid)}"]`)?.closest("li");
    if (row) { row.replaceWith(this.#row(entry)); this.#markOpen(); }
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
    if (this.comparing) { this.comparing = false; this.detailUuid = null; this.#run().then(() => this.element.querySelector(".fvee-psearch__tray button")?.focus()); return; }
    const last = this.detailUuid;
    const focus = () => (this.element.querySelector(`.fvee-psearch__result[data-uuid="${CSS.escape(last ?? "")}"]`) ?? this.element.querySelector(".fvee-psearch__q"))?.focus();
    if (this.#wrap.dataset.from === "home") { this.detailUuid = null; this.#run().then(focus); return; }
    this.#view("list");
    if (this.#narrow) { this.detailUuid = null; this.#markOpen(); }
    focus();
  }
  static async #onChat(event, target) {
    target.disabled = true;
    try { await sendToChat(target.dataset.uuid); ui.notifications.info(L("FVEE.PSearch.Sent")); } finally { target.disabled = false; target.focus?.(); }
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
    try { await addToActor(actor, doc); } finally { target.disabled = false; target.focus?.(); }
  }
  static async #onOpenFull(event, target) {
    await openFull(target.dataset.uuid);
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
