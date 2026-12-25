/**
 * v0.70.0 — Ricerca dei giocatori, passo 3: il Master sceglie quali compendi usano i giocatori in questo mondo.
 * Elenco con spunte, raggruppato per tipo; di base tutti accesi (anche quelli che arriveranno con nuovi moduli).
 * Si salva solo ciò che è spento ({collezione: false}). Il Master nella sua ricerca vede sempre tutto.
 */
import { MODULE_ID, TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "../../../fvee-core/scripts/apps/base-app.js";

const L = k => game.i18n.localize(k);
const GROUPS = [["Item", "FVEE.PSearch.Packs.Item"], ["Actor", "FVEE.PSearch.Packs.Actor"], ["JournalEntry", "FVEE.PSearch.Packs.JournalEntry"]];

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
    actions: { ppAll: PlayerSearchPacksApp.#onAll, ppNone: PlayerSearchPacksApp.#onNone, ppSave: PlayerSearchPacksApp.#onSave }
  };
  static PARTS = { body: { template: `${TEMPLATE_PATH}/player-search-packs.hbs`, scrollable: [".fvee-pp__list"] } };

  async _prepareContext() {
    const cfg = game.settings.get(MODULE_ID, "playerSearchPacks") ?? {};
    const groups = GROUPS.map(([doc, label]) => {
      const packs = game.packs.filter(p => p.documentName === doc)
        .map(p => ({ id: p.collection, title: p.title, origin: origin(p), on: cfg[p.collection] !== false,
          hiddenByFoundry: p.ownership?.PLAYER === "NONE", count: p.index?.size || null }))
        .sort((a, b) => a.origin.localeCompare(b.origin, game.i18n.lang) || a.title.localeCompare(b.title, game.i18n.lang));
      return { doc, label: L(label), packs, on: packs.filter(p => p.on).length };
    }).filter(g => g.packs.length);
    return { groups };
  }

  /** Conteggio «accesi / totale» di ogni gruppo, aggiornato a ogni spunta. */
  #counts() {
    for (const g of this.element.querySelectorAll("[data-pp-group]")) {
      const all = g.querySelectorAll("input[data-pack]"), on = g.querySelectorAll("input[data-pack]:checked");
      const c = g.querySelector("legend .fvee-count"); if (c) c.textContent = `${on.length}/${all.length}`;
    }
  }
  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    this.element.addEventListener("change", () => this.#counts());
  }

  static #set(target, value) {
    const scope = target.dataset.group ? this.element.querySelector(`[data-pp-group="${target.dataset.group}"]`) : this.element;
    for (const cb of scope.querySelectorAll("input[type=checkbox][data-pack]")) cb.checked = value;
    this.#counts();
  }
  static #onAll(event, target) { PlayerSearchPacksApp.#set.call(this, target, true); }
  static #onNone(event, target) { PlayerSearchPacksApp.#set.call(this, target, false); }
  static async #onSave() {
    const off = {};
    for (const cb of this.element.querySelectorAll("input[type=checkbox][data-pack]")) if (!cb.checked) off[cb.dataset.pack] = false;
    await game.settings.set(MODULE_ID, "playerSearchPacks", off);
    ui.notifications.info(L("FVEE.PSearch.Packs.Saved"));
    this.close();
  }
}
