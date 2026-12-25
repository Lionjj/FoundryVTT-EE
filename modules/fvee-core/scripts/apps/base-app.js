/**
 * Classe base per tutte le finestre del modulo (ApplicationV2 + Handlebars, API v14).
 * - aggiunge la classe radice .fvee-app (tutto il CSS del modulo è confinato qui dentro)
 * - applica il profilo client (scala, contrasto, font) a ogni render
 * - adatta la larghezza della finestra alla scala, senza mai superare il viewport
 * - ricorda la posizione della finestra SOLO su questo client
 */
import { MODULE_ID } from "../constants.js";
import { ClientProfile } from "../client-profile.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class FveeApplication extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["fvee-app"],
    window: { resizable: true },
    position: { height: "auto" }
  };

  /** Larghezza di riferimento al 100% (px). Le sottoclassi la ridefiniscono. */
  static BASE_WIDTH = 420;

  constructor(options = {}) {
    const saved = game.settings.get(MODULE_ID, "windowPositions")?.[new.target.name];
    const position = { width: new.target.scaledWidth() };
    if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
      position.left = saved.left;
      position.top = saved.top;
    }
    super(foundry.utils.mergeObject({ position }, options, { inplace: false }));
  }

  /** Larghezza scalata, limitata alla finestra del browser che ospita l'app. */
  static scaledWidth(view = window) {
    const s = ClientProfile.scale();
    return Math.min(Math.round(this.BASE_WIDTH * s), Math.max(320, view.innerWidth - 32));
  }

  /** @override */
  async _onRender(context, options) {
    await super._onRender(context, options);
    ClientProfile.applyToElement(this.element);
  }

  /** Chiamato da ClientProfile.apply() quando cambia una preferenza. */
  onProfileChanged(profile) {
    if (!this.rendered) return;
    ClientProfile.applyToElement(this.element, profile);
    const view = this.element.ownerDocument?.defaultView ?? window;
    this.setPosition({ width: this.constructor.scaledWidth(view), height: "auto" });
  }

  /** @override */
  _onClose(options) {
    super._onClose(options);
    const { left, top } = this.position;
    if (!Number.isFinite(left) || !Number.isFinite(top)) return;
    const all = foundry.utils.deepClone(game.settings.get(MODULE_ID, "windowPositions") ?? {});
    all[this.constructor.name] = { left, top };
    game.settings.set(MODULE_ID, "windowPositions", all); // scope client: solo localStorage
  }
}
