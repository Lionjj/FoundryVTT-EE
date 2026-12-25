/**
 * Temi "liquid glass" di classe (+ Master).
 * Unica fonte dei dati: i valori diventano variabili CSS (--fvee-t-*) iniettate in un <style>.
 * Il tema si applica:
 *  - SEMPRE alle finestre del modulo (.fvee-app), tramite le classi del profilo client;
 *  - all'INTERA interfaccia di Foundry solo se il giocatore lo sceglie (impostazione client),
 *    sostituendo le variabili di colore di Foundry su <body> di quel solo browser.
 * Nessun file core viene toccato; disattivando il modulo tutto torna come prima.
 */
import { MODULE_ID } from "./constants.js";

const SERIF_NOBLE = '"FVEE Cinzel", "Cinzel", Georgia, serif';
const SERIF_NATURAL = '"FVEE Fraunces", "Fraunces", Georgia, serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

/** Emblemi (tracciati SVG 24×24, solo contorno). */
export const EMBLEMS = {
  claw: "M6 3c2 6 2 12 0 18 M12 3c2 6 2 12 0 18 M18 3c2 6 2 12 0 18",
  note: "M9 18V5l10-2v13 M9 18a3 3 0 1 1-6 0a3 3 0 0 1 6 0z M19 16a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  sun: "M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10z M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1",
  leaf: "M5 19C5 10 11 4 20 4c0 9-6 15-15 15z M5 19l8-8",
  sword: "M14.5 3H21v6.5L9 21.5L2.5 15z M5 13l6 6 M3 21l3-3",
  enso: "M12 3a9 9 0 1 0 9 9 M12 8a4 4 0 1 0 4 4",
  shield: "M12 2l8 3v6c0 5-3.5 9.5-8 11c-4.5-1.5-8-6-8-11V5z M12 7v9 M8 11h8",
  bow: "M5 3c8 3 8 15 0 18 M5 3v18 M3 12h18 M18 9l3 3l-3 3",
  dagger: "M14 3l7 7l-9 9l-4-4z M8 15l-5 5 M11 12l3 3",
  flame: "M12 2c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7c0 3 1 4 3 4c-1-3 0-6 0-8z",
  eye: "M2 12s4-7 10-7s10 7 10 7s-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z",
  star: "M12 2l2.9 6.9L22 9.3l-5.5 4.8L18.2 22L12 18.3L5.8 22l1.7-7.9L2 9.3l7.1-.4z",
  d20: "M12 2l9 5v10l-9 5l-9-5V7z M12 2L8 10h8z M3 7l5 3 M21 7l-5 3 M8 10l4 12l4-12 M3 17l5-7 M21 17l-5-7"
};

/**
 * Catalogo temi. `dnd5e`: identificatori di classe dnd5e per la scelta automatica.
 * Colori verificati per testo bianco su base scura e testo scuro sugli accenti.
 */
export const THEMES = {
  barbaro:   { dnd5e: ["barbarian"], emblem: "claw",   head: SERIF_NOBLE,   base: "#2a120c", accent: "#ff9a52", accentText: "#1a0a04", glow: "#ffb070", sky: ["#4a1a10", "#2c120c", "#120806"] },
  bardo:     { dnd5e: ["bard"],      emblem: "note",   head: SERIF_NATURAL, base: "#2a1238", accent: "#f6b4ff", accentText: "#1c0a26", glow: "#ffd79a", sky: ["#3a1a52", "#241236", "#100818"] },
  chierico:  { dnd5e: ["cleric"],    emblem: "sun",    head: SERIF_NOBLE,   base: "#1d2438", accent: "#ffe7a0", accentText: "#1a1608", glow: "#fff1c4", sky: ["#3a4a72", "#232c48", "#0f1322"] },
  druido:    { dnd5e: ["druid"],     emblem: "leaf",   head: SERIF_NATURAL, base: "#10241c", accent: "#b6e37a", accentText: "#0c1a08", glow: "#e9f4d0", sky: ["#173c3a", "#16352a", "#09150f"] },
  guerriero: { dnd5e: ["fighter"],   emblem: "sword",  head: SERIF_NOBLE,   base: "#1a1f27", accent: "#e2e8f0", accentText: "#10141a", glow: "#ff6b5a", sky: ["#2e3644", "#1c222c", "#0b0e13"] },
  monaco:    { dnd5e: ["monk"],      emblem: "enso",   head: SERIF_NATURAL, base: "#13262a", accent: "#ffb86b", accentText: "#1a0f04", glow: "#ffd9a8", sky: ["#20464a", "#173236", "#0a1517"] },
  paladino:  { dnd5e: ["paladin"],   emblem: "shield", head: SERIF_NOBLE,   base: "#141d3a", accent: "#f2cf6b", accentText: "#17130a", glow: "#fff0bd", sky: ["#24346a", "#182246", "#0a0f22"] },
  ranger:    { dnd5e: ["ranger"],    emblem: "bow",    head: SERIF_NATURAL, base: "#1f2414", accent: "#e8b14a", accentText: "#181204", glow: "#ffd08a", sky: ["#3a3a1c", "#262a16", "#0f110a"] },
  ladro:     { dnd5e: ["rogue"],     emblem: "dagger", head: SANS,          base: "#14141f", accent: "#b9c3ff", accentText: "#0e1022", glow: "#e6e9ff", sky: ["#1c1f36", "#121426", "#07070e"] },
  stregone:  { dnd5e: ["sorcerer"],  emblem: "flame",  head: SERIF_NATURAL, base: "#2a0f22", accent: "#ff7ab6", accentText: "#24061a", glow: "#ff9a6b", sky: ["#4a1238", "#2a0c22", "#10050c"] },
  warlock:   { dnd5e: ["warlock"],   emblem: "eye",    head: SERIF_NOBLE,   base: "#14101f", accent: "#8ef0a8", accentText: "#06180c", glow: "#8ef0a8", sky: ["#1d1236", "#130c24", "#07040e"] },
  mago:      { dnd5e: ["wizard"],    emblem: "star",   head: SERIF_NOBLE,   base: "#0f1a36", accent: "#8fd8ff", accentText: "#06142a", glow: "#d8ecff", sky: ["#14275a", "#0f1a3a", "#060b1a"] },
  master:    { dnd5e: [],            emblem: "d20",    head: SERIF_NOBLE,   base: "#18120e", accent: "#e8b45a", accentText: "#1a1206", glow: "#ff5a4a", sky: ["#2e1a14", "#1c120e", "#0a0605"] }
};

export const THEME_KEYS = Object.keys(THEMES);

const BODY_CLASSES = ["fvee-themed", "fvee-themed-ui", "fvee-ui-opaque", "fvee-ui-hc", ...THEME_KEYS.map(k => `fvee-theme-${k}`)];
const STYLE_ID = "fvee-theme-vars";

/** CSS con le variabili di ogni tema (generato una volta dai dati sopra). */
function buildCss() {
  return THEME_KEYS.map(key => {
    const t = THEMES[key];
    return `.fvee-theme-${key}{--fvee-t-base:${t.base};--fvee-t-accent:${t.accent};--fvee-t-accent-text:${t.accentText};`
      + `--fvee-t-glow:${t.glow};--fvee-t-sky1:${t.sky[0]};--fvee-t-sky2:${t.sky[1]};--fvee-t-sky3:${t.sky[2]};--fvee-t-head:${t.head};}`;
  }).join("\n");
}

/** Classe di livello più alto del personaggio assegnato all'utente → tema. */
function themeFromCharacter(actor) {
  const classes = Object.values(actor?.classes ?? {});
  if (!classes.length) return null;
  const top = classes.sort((a, b) => (b.system?.levels ?? 0) - (a.system?.levels ?? 0))[0];
  const id = top.identifier ?? top.system?.identifier;
  return THEME_KEYS.find(k => THEMES[k].dnd5e.includes(id)) ?? null;
}

/**
 * Molte parti di Foundry/dnd5e sono forzate in tema CHIARO: la chat (<ol class="chat-log themed theme-light">),
 * il diario e le schede con tema chiaro scelto per documento. Con il tema EE su tutta l'interfaccia
 * le passiamo al tema SCURO (testi e icone chiari, poi il CSS aggiunge il vetro).
 * Ogni elemento cambiato viene marcato e ripristinato quando il tema si spegne.
 */
const isWholeUi = () => document.body.classList.contains("fvee-themed-ui");

function swapThemes(root, on) {
  if (!root?.querySelectorAll) return;
  const nodes = [root, ...root.querySelectorAll(".themed")];
  for (const el of nodes) {
    if (!el.classList?.contains("themed")) continue;
    if (on && el.classList.contains("theme-light")) {
      el.classList.replace("theme-light", "theme-dark");
      el.dataset.fveeThemed = "1";
    } else if (!on && el.dataset.fveeThemed) {
      el.classList.replace("theme-dark", "theme-light");
      delete el.dataset.fveeThemed;
    }
  }
}
const onRender = (app, html) => {
  if (!isWholeUi()) return;
  const el = html instanceof HTMLElement ? html : (html?.[0] ?? app?.element);
  swapThemes(el instanceof HTMLElement ? el : app?.element, true);
};
Hooks.on("renderApplicationV2", onRender);
Hooks.on("renderApplication", onRender);       // finestre V1 rimaste
Hooks.on("renderChatMessageHTML", (msg, html) => { if (isWholeUi()) swapThemes(html, true); });

export const ThemeManager = {
  /** Tema effettivo per questo client ("none" = aspetto standard di Foundry). */
  resolve() {
    const choice = game.settings.get(MODULE_ID, "theme");
    if (choice === "none") return "none";
    if (choice !== "auto" && THEMES[choice]) return choice;
    if (game.user?.isGM) return "master";
    return themeFromCharacter(game.user?.character) ?? "none";
  },

  /** Emblema SVG del tema attivo (per la scheda e il pulsante EE). */
  emblem(key = this.resolve()) {
    return THEMES[key] ? EMBLEMS[THEMES[key].emblem] : null;
  },

  /** Applica il tema al <body> di questo browser (e prepara le variabili). */
  apply(profile) {
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = buildCss();
      document.head.append(style);
    }
    const key = this.resolve();
    const body = document.body;
    body.classList.remove(...BODY_CLASSES);
    const whole = key !== "none" && !!profile.themeWholeUi;
    if (!whole) {
      swapThemes(document.body, false);
      return key;
    }
    body.classList.add("fvee-themed", "fvee-themed-ui", `fvee-theme-${key}`);
    if (profile.a11yEnabled || profile.reduceGlass || profile.powerSaving) body.classList.add("fvee-ui-opaque");
    if (profile.a11yEnabled && profile.highContrast) body.classList.add("fvee-ui-hc");
    swapThemes(document.body, true);
    return key;
  },

  /** Rimuove ogni traccia del tema dal <body> (usato se il tema viene spento). */
  clear() {
    document.body.classList.remove(...BODY_CLASSES);
  }
};
