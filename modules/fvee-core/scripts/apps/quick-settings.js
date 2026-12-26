/**
 * Pannello "Le mie preferenze": grande, leggibile, utilizzabile a 250% e da tastiera.
 * Tutte le modifiche sono impostazioni CLIENT → riguardano solo questo browser.
 */
import { wireCardTabs } from "../ui/card-tabs.js";
import { MODULE_ID, TEMPLATE_PATH, SCALE, LAB_WORLD_ID, linkedKeys } from "../constants.js";
import { FveeApplication } from "./base-app.js";
import { ClientProfile } from "../client-profile.js";
import { PREFERENCE_KEYS, resetPreferences } from "../settings.js";
import { LabTools } from "../dev/lab-tools.js";
import { ThemeManager, THEME_KEYS } from "../themes.js";
import { PowerSaver } from "../power-saver.js";
import { BootTimes } from "../perf/boot-times.js";
import { CompactMode } from "../ui/compact-mode.js";

export class QuickSettingsApp extends FveeApplication {
  static BASE_WIDTH = 460;

  static DEFAULT_OPTIONS = {
    id: "fvee-quick-settings",
    tag: "form",
    classes: ["fvee-quick-settings"],
    window: {
      title: "FVEE.Prefs.Title",
      icon: "fa-solid fa-universal-access"
    },
    form: {
      handler: QuickSettingsApp.#onSubmit,
      submitOnChange: true,
      closeOnSubmit: false
    },
    actions: {
      resetDefaults: QuickSettingsApp.#onReset,
      seedLab: QuickSettingsApp.#onSeedLab,
      findSlow: QuickSettingsApp.#onFindSlow
    }
  };

  static PARTS = {
    form: { template: `${TEMPLATE_PATH}/quick-settings.hbs`, scrollable: [""] }
  };

  /** Apre (o porta in primo piano) l'unica istanza. */
  static open() {
    const existing = foundry.applications.instances.get(this.DEFAULT_OPTIONS.id);
    if (existing) return existing.render({ force: true }).then(app => app.bringToFront?.());
    return new this().render({ force: true });
  }

  /**
   * @override — il menu Impostazioni di Foundry crea sempre una nuova istanza:
   * se il pannello è già aperto, lo portiamo in primo piano invece di duplicarlo.
   */
  async render(options, _options) {
    const other = foundry.applications.instances.get(this.id);
    if (other && other !== this) {
      other.bringToFront?.();
      return other;
    }
    return super.render(options, _options);
  }

  /** @override */
  async _prepareContext(options) {
    const p = ClientProfile.get();
    const t = k => game.i18n.localize(k);
    return {
      appId: this.id,
      p,
      // v0.71.0: tracker dei turni (il Master può averlo spento per il mondo: lo si dice nel suggerimento)
      trackerKeys: ["turnTrackerShow", "turnTrackerActions", "turnTrackerEndTurn", "turnTrackerHp", "turnTrackerNowNext", "turnTrackerSound"]
        .map(key => ({ key, on: !!game.settings.get(MODULE_ID, key), label: `FVEE.Tracker.Opt.${key}` })),
      ttWorldOff: !game.settings.get(MODULE_ID, "turnTrackerWorld"),
      ttSize: game.settings.get(MODULE_ID, "turnTrackerSize"),
      ttSizes: { small: t("FVEE.Tracker.Size.small"), medium: t("FVEE.Tracker.Size.medium"), large: t("FVEE.Tracker.Size.large") },
      scale: SCALE,
      isGM: game.user.isGM,
      mapOff: PowerSaver.mapOff,
      boot: CompactMode.active ? BootTimes.view() : null,   // v0.91.0: solo sul telefono
      isLab: game.user.isGM && game.world.id === LAB_WORLD_ID,
      themeActive: t(`FVEE.Themes.${ThemeManager.resolve()}`),
      choices: {
        theme: {
          auto: t("FVEE.Themes.auto"),
          none: t("FVEE.Themes.none"),
          ...Object.fromEntries(THEME_KEYS.map(k => [k, t(`FVEE.Themes.${k}`)]))
        },
        simplificationLevel: {
          full: t("FVEE.Settings.simplificationLevel.choices.full"),
          essential: t("FVEE.Settings.simplificationLevel.choices.essential"),
          minimal: t("FVEE.Settings.simplificationLevel.choices.minimal")
        },
        batterySaver: {
          auto: t("FVEE.Settings.batterySaver.choices.auto"),
          on: t("FVEE.Settings.batterySaver.choices.on"),
          off: t("FVEE.Settings.batterySaver.choices.off")
        },
        phoneMode: {
          auto: t("FVEE.Settings.phoneMode.choices.auto"),
          on: t("FVEE.Settings.phoneMode.choices.on"),
          off: t("FVEE.Settings.phoneMode.choices.off")
        },
        inspirationAnim: {
          loop: t("FVEE.Settings.inspirationAnim.choices.loop"),
          once: t("FVEE.Settings.inspirationAnim.choices.once"),
          off: t("FVEE.Settings.inspirationAnim.choices.off")
        },
        tokenMenu: {
          radial: t("FVEE.Settings.tokenMenu.choices.radial"),
          classic: t("FVEE.Settings.tokenMenu.choices.classic")
        }
      }
    };
  }

  /** @override — anteprima immediata del valore dello slider mentre si trascina. */
  async _onRender(context, options) {
    await super._onRender(context, options);
    wireCardTabs(this.element);   // v0.76.0: un riquadro per scheda
    const range = this.element.querySelector('input[name="uiScale"]');
    const output = this.element.querySelector('output[for="' + range?.id + '"]');
    range?.addEventListener("input", () => { if (output) output.value = `${range.value}%`; });
  }

  /** Salva solo le chiavi cambiate. Dopo il salvataggio, ri-renderizza per aggiornare gli stati abilitati. */
  static async #onSubmit(event, form, formData) {
    const data = formData.object;
    let changed = false;
    for (const key of PREFERENCE_KEYS) {
      if (!(key in data)) continue;
      let value = data[key];
      if (key === "uiScale") value = Number(value);
      if (game.settings.get(MODULE_ID, key) === value) continue;
      await game.settings.set(MODULE_ID, key, value);
      changed = true;
    }
    // preferenze dei moduli separati della raccolta (diario…): si salvano nel loro modulo
    for (const [ns, key] of linkedKeys()) {
      if (!(key in data) || game.settings.get(ns, key) === data[key]) continue;
      await game.settings.set(ns, key, data[key]);
      changed = true;
    }
    // "Solo scheda, senza mappa" è un'impostazione di Foundry di questo dispositivo (richiede ricarica)
    // v0.62.1: prima si ridisegna il pannello, poi si chiede di ricaricare (il riquadro resta davanti e non viene rimisurato a metà)
    const askReload = "mapOff" in data && await PowerSaver.setMapOff(!!data.mapOff);
    if (askReload) changed = true;
    if (changed) await this.render();
    if (askReload) PowerSaver.askReload();
  }

  static async #onReset() {
    await resetPreferences();
    ui.notifications.info(game.i18n.localize("FVEE.Prefs.ResetDone"));
    this.render();
  }

  /** v0.91.1: prova sul telefono, un risultato per riga; il pulsante resta al suo posto. */
  static async #onFindSlow(event, target) {
    const list = this.element.querySelector(".fvee-boot__found");
    if (!list || target.disabled) return;
    target.disabled = true;
    list.replaceChildren();
    const line = (label, value) => {
      const row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      row.className = "fvee-boot__row"; dt.textContent = label; dd.textContent = value; row.append(dt, dd); list.append(row);
    };
    try { await BootTimes.findSlow(CompactMode.sheetApp, line); line(game.i18n.localize("FVEE.Boot.Done"), ""); }
    finally { target.disabled = false; this.bringToFront(); }   // la scheda rifatta passa davanti: i risultati tornano in vista
  }

  static async #onSeedLab() {
    await LabTools.seed();
  }
}
