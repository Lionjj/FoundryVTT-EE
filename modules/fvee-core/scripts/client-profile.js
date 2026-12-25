/**
 * Client Profile Manager.
 * Traduce le preferenze client in classi CSS + variabile di scala, applicate
 * ESCLUSIVAMENTE agli elementi del modulo (.fvee-app). Non tocca <body> né la UI core:
 * disattivando il modulo, Foundry resta identico a prima.
 * Funziona anche con le finestre "staccate" di v14 (applichiamo sull'elemento, non sul documento).
 */
import { MODULE_ID, linkedNs, CSS_PREFIX, SIMPLIFICATION_LEVELS } from "./constants.js";
import { ThemeManager, THEME_KEYS } from "./themes.js";
import { PowerSaver } from "./power-saver.js";

const P = CSS_PREFIX;
const MANAGED_CLASSES = [
  `${P}-a11y`, `${P}-hc`, `${P}-readable`, `${P}-reduce-motion`,
  ...SIMPLIFICATION_LEVELS.map(l => `${P}-simplify-${l}`),
  `${P}-themed`, `${P}-glass-off`, ...THEME_KEYS.map(k => `${P}-theme-${k}`)
];

export const ClientProfile = {
  /** Istantanea delle preferenze del client corrente. */
  get() {
    const g = k => { const ns = linkedNs(k); if (ns === null) return undefined; return game.settings.get(ns ?? MODULE_ID, k); };
    return {
      hasDiary: !!game.modules?.get("fvee-diary")?.active,
      // v0.87.0: le opzioni dei moduli spenti non compaiono nel pannello
      hasSheet: !!game.modules?.get("fvee-sheet")?.active,
      hasSearch: !!game.modules?.get("fvee-search")?.active,
      hasTokens: !!game.modules?.get("fvee-tokens")?.active,
      a11yEnabled: g("a11yEnabled"),
      uiScale: g("uiScale"),
      highContrast: g("highContrast"),
      readableFont: g("readableFont"),
      scaleCoreSheets: g("scaleCoreSheets"),
      reduceMotion: g("reduceMotion"),
      simplificationLevel: g("simplificationLevel"),
      openAccessibleByDefault: g("openAccessibleByDefault"),
      radialMenu: g("radialMenu"),
      diarySessionPage: g("diarySessionPage"),
      diaryQuickNote: g("diaryQuickNote"),
      diaryReadable: g("diaryReadable"),
      diaryLinks: g("diaryLinks"),
      diaryLastTime: g("diaryLastTime"),
      diaryCards: g("diaryCards"),
      playerSearch: g("playerSearch"),
      showLauncher: g("showLauncher"),
      theme: g("theme"),
      themeWholeUi: g("themeWholeUi"),
      phoneMode: g("phoneMode"),
      reduceGlass: g("reduceGlass"),
      batterySaver: g("batterySaver"),
      idleMap: g("idleMap"),
      simpleRollDialog: g("simpleRollDialog"),
      clearTokenHud: g("clearTokenHud"),
      mapLean: g("mapLean"),
      tokenMenu: g("tokenMenu"),
      inspirationAnim: g("inspirationAnim"),
      powerSaving: PowerSaver.active,
      organizedMenus: g("organizedMenus")
    };
  },

  /** Fattore di scala effettivo (1 = 100%). */
  scale(profile = this.get()) {
    let s = profile.a11yEnabled ? profile.uiScale / 100 : 1;
    return s;
  },

  /** Classi CSS da applicare agli elementi del modulo. */
  classes(profile = this.get()) {
    const c = [`${P}-simplify-${profile.simplificationLevel}`];
    if (profile.a11yEnabled) {
      c.push(`${P}-a11y`);
      if (profile.highContrast) c.push(`${P}-hc`);
      if (profile.readableFont) c.push(`${P}-readable`);
    }
    if (profile.reduceMotion || profile.powerSaving) c.push(`${P}-reduce-motion`);
    const theme = ThemeManager.resolve();
    if (theme !== "none") {
      c.push(`${P}-themed`, `${P}-theme-${theme}`);
      if (profile.a11yEnabled || profile.reduceGlass || profile.powerSaving) c.push(`${P}-glass-off`);
    }
    return c;
  },

  /** Applica il profilo a un singolo elemento radice del modulo. */
  applyToElement(element, profile = this.get()) {
    if (!element) return;
    element.classList.remove(...MANAGED_CLASSES);
    element.classList.add(...this.classes(profile));
    const sc = this.scale(profile);
    element.style.setProperty(`--${P}-scale`, String(sc));
    // Telefono: la struttura si ferma al 125%, il resto dell'ingrandimento va ai testi (max ×1.4)
    element.style.setProperty(`--${P}-boost`, String(Math.min(Math.max(sc / 1.25, 1), 1.4)));
  },

  /** Riapplica il profilo a tutte le finestre aperte del modulo e notifica le altre parti. */
  apply() {
    const profile = this.get();
    ThemeManager.apply(profile);
    for (const app of foundry.applications.instances.values()) {
      if (typeof app.onProfileChanged === "function") app.onProfileChanged(profile);
    }
    Hooks.callAll(`${MODULE_ID}.profileChanged`, profile);
  }
};
