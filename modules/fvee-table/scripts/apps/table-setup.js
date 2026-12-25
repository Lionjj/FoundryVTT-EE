/**
 * Impostazioni → "Schermo del tavolo": crea, sceglie o rimuove l'utente Tavolo del mondo.
 * Solo per il Master (menu restricted). Nessuna modifica ai personaggi oltre al permesso Osservatore.
 */
import { wireCardTabs } from "../../../fvee-core/scripts/ui/card-tabs.js";
import { MODULE_ID, TEMPLATE_PATH } from "../constants.js";
import { FveeApplication } from "../../../fvee-core/scripts/apps/base-app.js";
import { TableUser } from "../table/table-user.js";
import { TableSocket } from "../table/table-socket.js";
import { RULER_PX } from "../table/table-client.js";
import { TABLE_TT, tableTrackerOptions } from "../table/table-hud.js";

const L = k => game.i18n.localize(k);
const get = k => game.settings.get(MODULE_ID, k);
const set = (k, v) => game.settings.set(MODULE_ID, k, v);
/** Ridisegna la scheda Tavolo dello Schermo del Master, se aperta. */
const refreshScreen = () => { const s = foundry.applications.instances.get("fvee-gm-screen"); if (s?.rendered) s.render({ parts: ["table"] }); };

/** v0.75.0 — Calibrazione del monitor del Tavolo (si fa di rado: vive in «Configura tavolo»). */
export const TableCalib = {
  rulerShown: false,
  toggleRuler() { this.rulerShown = !this.rulerShown; TableSocket.send("ruler", { show: this.rulerShown }); },
  hideRuler() { if (!this.rulerShown) return; this.rulerShown = false; TableSocket.send("ruler", { show: false }); },
  async save(cm, sq) {
    if (sq > 0) await set("tableSquareCm", sq);
    if (cm > 0) {
      await set("tableCalibration", { pxPerCm: RULER_PX / cm });
      this.hideRuler();
      await set("tableScaleMode", "fixed");
      ui.notifications.info(L("FVEE.Table.Calibrated"));
    }
    refreshScreen();
  }
};

/** v0.75.0 — Aspetto dell'ordine di iniziativa sul Tavolo (contenuto, disposizione, copie, dimensione). */
export const TT_KEYS = { content: "tableTrackerContent", layout: "tableTrackerLayout", copies: "tableTrackerCopies", size: "tableTrackerSize" };
const TT_ICONS = { full: "fa-users", mini: "fa-user", mixed: "fa-people-arrows", sides: "fa-arrows-left-right-to-line", center: "fa-arrows-to-dot",
  double: "fa-arrows-up-down", single: "fa-arrow-down", small: "fa-compress", medium: "fa-circle", large: "fa-expand" };
function ttOptions() {
  const cur = tableTrackerOptions();
  return Object.entries(TABLE_TT).map(([setting, values]) => ({ setting, label: `FVEE.Table.TT.${setting}`,
    values: values.map(v => ({ value: v, label: `FVEE.Table.TT.${setting}_${v}`, icon: TT_ICONS[v], on: cur[setting] === v })) }));
}

export class TableSetupApp extends FveeApplication {
  static BASE_WIDTH = 480;

  static DEFAULT_OPTIONS = {
    id: "fvee-table-setup",
    classes: ["fvee-table-setup"],
    window: { title: "FVEE.Table.SetupTitle", icon: "fa-solid fa-chess-board" },
    actions: {
      createUser: TableSetupApp.#onCreate,
      assignUser: TableSetupApp.#onAssign,
      grant: TableSetupApp.#onGrant,
      removeUser: TableSetupApp.#onRemove,
      copyUrl: TableSetupApp.#onCopy,
      ruler: TableSetupApp.#onRuler,
      saveCalibration: TableSetupApp.#onSaveCalib,
      tableOpt: TableSetupApp.#onTableOpt
    }
  };

  static PARTS = { body: { template: `${TEMPLATE_PATH}/table-setup.hbs` } };

  /** @override — un solo pannello aperto. */
  async render(options, _options) {
    const other = foundry.applications.instances.get(this.id);
    if (other && other !== this) { other.bringToFront?.(); return other; }
    return super.render(options, _options);
  }

  /** @override */
  async _prepareContext(options) {
    const table = TableUser.get();
    const party = TableUser.partyActors();
    const OBS = CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER;
    return {
      appId: this.id,
      table: table ? { id: table.id, name: table.name, active: table.active, ours: !!table.getFlag(MODULE_ID, "tableUser") } : null,
      candidates: TableUser.candidates().filter(c => c.id !== table?.id),
      party: party.map(a => ({ name: a.name, ok: !!table && (a.ownership?.[table.id] ?? -1) >= OBS })),
      autoObserve: game.settings.get(MODULE_ID, "tableAutoObserve"),
      url: TableUser.joinUrl(),
      rulerShown: TableCalib.rulerShown,
      calibrated: (get("tableCalibration")?.pxPerCm ?? 0) > 0,
      measuredCm: (get("tableCalibration")?.pxPerCm ?? 0) > 0 ? +(RULER_PX / get("tableCalibration").pxPerCm).toFixed(1) : "",
      squareCm: get("tableSquareCm"),
      ttOpts: ttOptions()
    };
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    wireCardTabs(this.element);   // v0.76.0: un riquadro per scheda
    this.element.querySelector("[name=autoObserve]")?.addEventListener("change", async ev => {
      await game.settings.set(MODULE_ID, "tableAutoObserve", ev.currentTarget.checked);
      if (ev.currentTarget.checked) { await TableUser.grantObserver(); this.render(); }
    });
  }

  static async #onCreate() {
    await TableUser.create();
    this.render();
  }

  static async #onAssign() {
    const id = this.element.querySelector("[name=assignId]")?.value;
    if (id) await TableUser.assign(id);
    this.render();
  }

  static async #onGrant() {
    const n = await TableUser.grantObserver();
    ui.notifications.info(game.i18n.format("FVEE.Table.Granted", { n }));
    this.render();
  }

  static async #onRemove() {
    const table = TableUser.get();
    if (!table) return;
    const ours = !!table.getFlag(MODULE_ID, "tableUser");
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FVEE.Table.RemoveTitle" },
      content: `<p>${game.i18n.format(ours ? "FVEE.Table.RemoveTextDelete" : "FVEE.Table.RemoveTextKeep", { name: foundry.utils.escapeHTML(table.name) })}</p>`,
      rejectClose: false
    });
    if (!ok) return;
    await TableUser.remove();
    this.render();
  }

  static #onRuler() { TableCalib.toggleRuler(); this.render(); }

  static async #onSaveCalib() {
    const n = name => Number(this.element.querySelector(`[name=${name}]`)?.value);
    await TableCalib.save(n("measuredCm"), n("squareCm"));
    this.render();
  }

  static async #onTableOpt(event, target) {
    const { setting, value } = target.dataset;
    const key = TT_KEYS[setting];
    if (!key || !TABLE_TT[setting]?.includes(value)) return;
    await set(key, value);
    TableSocket.send("hud", {});
    this.render();
  }

  /** @override — chiudendo, il righello sparisce dal Tavolo. */
  async close(options) { TableCalib.hideRuler(); return super.close(options); }

  static async #onCopy() {
    const url = TableUser.joinUrl();
    try { await navigator.clipboard.writeText(url); ui.notifications.info(L("FVEE.Table.UrlCopied")); }
    catch { this.element.querySelector("[name=joinUrl]")?.select(); }
  }
}
