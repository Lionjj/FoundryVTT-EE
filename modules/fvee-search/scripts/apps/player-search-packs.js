/**
 * v0.70.0 — Il Master sceglie quali compendi usa la ricerca in questo mondo.
 * v0.94.0 — Due colonne: «Nella ricerca» (per tutti) e «Giocatori» (tra quelli inclusi, chi li vede). Di base tutti accesi (anche i compendi nuovi).
 * Si salva solo ciò che è spento ({collezione: false}).
 */
import { MODULE_ID, TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "../../../fvee-core/scripts/apps/base-app.js";

const L = k => game.i18n.localize(k);
const GROUPS = [["Item", "FVEE.PSearch.Packs.Item"], ["Actor", "FVEE.PSearch.Packs.Actor"], ["JournalEntry", "FVEE.PSearch.Packs.JournalEntry"]];
/** Colonna → impostazione del mondo. */
const COLS = [["search", "searchPacks", "FVEE.PSearch.Packs.Search"], ["players", "playerSearchPacks", "FVEE.PSearch.Packs.Players"]];
const saved = key => game.settings.get(MODULE_ID, key) ?? {};

/** Nome del pacchetto da cui viene il compendio (sistema, modulo o mondo). */
function origin(pack) {
  const { packageType, packageName } = pack.metadata;
  if (packageType === "system") return game.system.title;
  if (packageType === "world") return L("FVEE.GM.World");
  return game.modules.get(packageName)?.title ?? packageName;
}

export class PlayerSearchPacksApp extends FveeApplication {
  static BASE_WIDTH = 560;
  static DEFAULT_OPTIONS = {
    id: "fvee-psearch-packs",
    classes: ["fvee-psearch-packs"],
    window: { title: "FVEE.PSearch.Packs.Title", icon: "fa-solid fa-book-atlas" },
    position: { height: 680 },
    actions: { ppSave: PlayerSearchPacksApp.#onSave }
  };
  static PARTS = { body: { template: `${TEMPLATE_PATH}/player-search-packs.hbs`, scrollable: [".fvee-pp__list"] } };

  async _prepareContext() {
    const cols = COLS.map(([id, key, label]) => ({ id, label: L(label), cfg: saved(key) }));
    const groups = GROUPS.map(([doc, label]) => {
      const packs = game.packs.filter(p => p.documentName === doc)
        .map(p => ({ id: p.collection, title: p.title, origin: origin(p), hiddenByFoundry: p.ownership?.PLAYER === "NONE", count: p.index?.size || null,
          cells: cols.map(c => ({ id: c.id, label: c.label, on: c.cfg[p.collection] !== false })) }))
        .sort((a, b) => a.origin.localeCompare(b.origin, game.i18n.lang) || a.title.localeCompare(b.title, game.i18n.lang));
      return { doc, label: L(label), packs };
    }).filter(g => g.packs.length);
    return { groups, cols };
  }

  #cells(group, col) { return [...group.querySelectorAll(`input[data-pack][data-for="${col}"]`)]; }
  /** La spunta in testa alla colonna: piena = tutti, trattino = alcuni, vuota = nessuno. */
  #heads() {
    // fuori dalla ricerca = fuori per tutti: la scelta sui giocatori resta ma si spegne
    for (const c of this.element.querySelectorAll('input[data-pack][data-for="search"]')) c.closest(".fvee-pp__row").querySelector('[data-for="players"]').disabled = !c.checked;
    for (const head of this.element.querySelectorAll("input[data-all]")) {
      const cells = this.#cells(head.closest("[data-pp-group]"), head.dataset.all).filter(c => !c.disabled), on = cells.filter(c => c.checked).length;
      head.disabled = !cells.length;
      head.checked = cells.length > 0 && on === cells.length;
      head.indeterminate = on > 0 && on < cells.length;
    }
  }
  async _onRender(context, options) { await super._onRender(context, options); this.#heads(); }
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element.addEventListener("change", ev => {
      const head = ev.target.closest?.("input[data-all]");
      if (head) for (const c of this.#cells(head.closest("[data-pp-group]"), head.dataset.all)) if (!c.disabled) c.checked = head.checked;
      this.#heads();
    });
  }

  static async #onSave() {
    for (const [id, key] of COLS) {
      const off = {};
      for (const cb of this.element.querySelectorAll(`input[data-pack][data-for="${id}"]`)) if (!cb.checked) off[cb.dataset.pack] = false;
      if (!foundry.utils.objectsEqual(off, saved(key))) await game.settings.set(MODULE_ID, key, off);
    }
    ui.notifications.info(L("FVEE.PSearch.Packs.Saved"));
    this.close();
  }
}
