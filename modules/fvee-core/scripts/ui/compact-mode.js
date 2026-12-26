/**
 * Modalità telefono (solo per QUESTO dispositivo).
 * Su schermi piccoli il giocatore vede direttamente la scheda del suo personaggio a tutto schermo:
 * mappa, barre laterali e hotbar di Foundry vengono solo NASCOSTE via CSS (classe su <body>),
 * nulla viene modificato nel mondo o nelle impostazioni core.
 * Impostazione client "phoneMode": auto (≤ BREAKPOINT px, mai per il Master) | on | off.
 * v0.61.0: si chiama «Solo la scheda del personaggio»; con «Sempre» vale anche sul PC (disposizione larga, niente schermo intero del browser).
 */
import { callApi } from "../api.js";
import { MODULE_ID } from "../constants.js";
import { BootTimes } from "../perf/boot-times.js";

/** Larghezza (px CSS) sotto la quale "auto" attiva la modalità telefono. */
export const PHONE_BREAKPOINT = 900;

let active = false;
let wentFullscreen = false;
let armed = false;

/* ---------------- Schermo intero del browser (nasconde barra indirizzi e bordi) ---------------- */

const fsElement = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone === true;
const canFullscreen = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
const isIOS = () => /iPhone|iPod/.test(navigator.userAgent);

/** Il browser permette lo schermo intero solo dopo un tocco: lo chiediamo al primo tocco/tasto. */
function onFirstGesture() {
  disarm();
  if (!active || fsElement() || isStandalone()) return;
  const el = document.documentElement;
  const req = el.requestFullscreen ?? el.webkitRequestFullscreen;
  try {
    const p = req.call(el, { navigationUI: "hide" });
    wentFullscreen = true;
    p?.catch?.(() => { wentFullscreen = false; });
  } catch { wentFullscreen = false; }
}
/** v0.61.0: telefono o tablet (tocco o schermo stretto). Sul PC «Solo la scheda» non chiede lo schermo intero del browser. */
const isHandheld = () => window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= PHONE_BREAKPOINT;
function arm() {
  if (armed || !isHandheld() || !canFullscreen() || isStandalone() || fsElement()) return;
  armed = true;
  document.addEventListener("click", onFirstGesture, { capture: true });
  document.addEventListener("keydown", onFirstGesture, { capture: true });
}
function disarm() {
  armed = false;
  document.removeEventListener("click", onFirstGesture, { capture: true });
  document.removeEventListener("keydown", onFirstGesture, { capture: true });
}
function leaveFullscreen() {
  disarm();
  if (wentFullscreen && fsElement()) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document);
  wentFullscreen = false;
}

/** iPhone: Safari non permette lo schermo intero → suggeriamo "Aggiungi a Home" (una sola volta). */
function iosHint() {
  if (!isIOS() || isStandalone() || canFullscreen()) return;
  if (game.settings.get(MODULE_ID, "iosHintShown")) return;
  ui.notifications.info(game.i18n.localize("FVEE.Phone.IOSHint"), { permanent: true });
  game.settings.set(MODULE_ID, "iosHintShown", true);
}

/** Meta usati da iPhone/Android quando Foundry viene aggiunto alla schermata Home: si apre senza barre. */
function addHomeScreenMeta() {
  const metas = [
    ["apple-mobile-web-app-capable", "yes"],
    ["mobile-web-app-capable", "yes"],
    ["apple-mobile-web-app-status-bar-style", "black-translucent"]
  ];
  for (const [name, content] of metas) {
    if (document.head.querySelector(`meta[name="${name}"]`)) continue;
    const m = document.createElement("meta");
    m.name = name;
    m.content = content;
    document.head.append(m);
  }
}
let actorUuid = null;
let resizeTimer = null;

/** Personaggio da mostrare: assegnato all'utente, altrimenti il primo PG di cui è proprietario. */
function pickActor() {
  const own = game.user.character;
  if (own) return own;
  return game.actors.find(a => a.type === "character" && a.isOwner && !a.compendium) ?? null;
}

function wanted() {
  const mode = game.settings.get(MODULE_ID, "phoneMode");
  if (mode === "on") return true;
  if (mode === "off") return false;
  if (game.user.isGM) return false; // il Master usa la mappa
  return window.innerWidth <= PHONE_BREAKPOINT;
}


/* ---------------- v0.90.0: avvio veloce sul telefono (Il Golem di Ferro) ---------------- */

let starting = false;
let mapJustOff = false;

/** Telefono vero (tocco e lato corto ≤ 600 px): i tablet, che girati mostrano la mappa, restano con la domanda. */
export const isPhone = () => (["(pointer: coarse)", "(any-pointer: coarse)"].some(q => window.matchMedia?.(q).matches) || navigator.maxTouchPoints > 0)   // v0.90.1: alcuni telefoni dichiarano un puntatore «fine»
  && Math.min(window.screen?.width ?? 9999, window.screen?.height ?? 9999) <= 600;

/** «Apro la scheda…» finché la scheda non c'è: lo schermo non resta vuoto e i pannelli di Foundry non lampeggiano. */
function showLoading() {
  const box = document.createElement("div");
  box.id = "fvee-phone-loading";
  box.setAttribute("role", "status");
  box.textContent = game.i18n.localize("FVEE.Phone.Loading");
  document.body.append(box);
}
/**
 * v0.90.1 — Senza un personaggio assegnato Foundry apre la configurazione utente mentre la pagina è ancora bloccata.
 * Sul telefono la scheda si apre comunque (primo personaggio del giocatore): quella finestra copre soltanto. Si chiude quella
 * dell'avvio, una volta, senza salvare niente; il personaggio si assegna come sempre dal computer.
 */
function skipUserConfig() {
  if (game.user.character) return;
  const id = Hooks.on("renderUserConfig", app => {
    if (!app.document?.isSelf) return;
    Hooks.off("renderUserConfig", id);
    app.element.style.display = "none";
    app.close({ animate: false });
  });
}
const hideLoading = () => document.getElementById("fvee-phone-loading")?.remove();

/* ---------------- Fase 7, passo 1 (v0.57.0) ---------------- */

let mapAskedNow = false;

/**
 * Primo uso del telefono (o della modalità solo scheda per zoom): propone di spegnere la mappa (core.noCanvas,
 * il risparmio di batteria più grande). La risposta resta per questo dispositivo; si cambia da Impostazioni rapide.
 * Chiudere l'avviso senza scegliere = si richiede al prossimo accesso.
 */
async function askMapOff() {
  if (mapAskedNow || game.settings.get(MODULE_ID, "phoneMapAsked")) return;
  const { PowerSaver } = await import("../power-saver.js");
  if (PowerSaver.mapOff) return;
  mapAskedNow = true;
  const L = k => game.i18n.localize(k);
  const ok = await foundry.applications.api.DialogV2.confirm({
    // v0.61.0: sul PC («Solo la scheda» su un computer) il testo parla del dispositivo, non del telefono
    window: { title: isHandheld() ? "FVEE.Phone.MapAskTitle" : "FVEE.Phone.MapAskTitlePc", icon: "fa-solid fa-battery-half" },
    // v0.58.0: più largo (era schiacciato a 400 px), ma mai oltre lo schermo del telefono
    position: { width: Math.min(460, (window.visualViewport?.width ?? window.innerWidth) - 16) },
    classes: ["fvee-mapask"],
    content: `<p>${L(isHandheld() ? "FVEE.Phone.MapAskText" : "FVEE.Phone.MapAskTextPc")}</p><p class="hint">${L("FVEE.Phone.MapAskHint")}</p>`,
    yes: { label: "FVEE.Phone.MapAskYes", icon: "fa-solid fa-power-off", default: true },
    no: { label: "FVEE.Phone.MapAskNo", icon: "fa-solid fa-map", default: false },
    rejectClose: false
  });
  if (ok === null || ok === undefined) return;   // chiuso senza scegliere
  await game.settings.set(MODULE_ID, "phoneMapAsked", true);
  if (ok && await PowerSaver.setMapOff(true)) window.location.reload();
}

/** Player Pilot attivo nel mondo: lo diciamo una volta sola su questo dispositivo, senza toccarlo. */
function pilotNotice() {
  if (!game.modules.get("player-pilot")?.active || game.settings.get(MODULE_ID, "phonePilotNoticed")) return;
  ui.notifications.info(game.i18n.localize("FVEE.Phone.PilotNotice"), { permanent: true });
  game.settings.set(MODULE_ID, "phonePilotNoticed", true);
}

/**
 * Sul telefono l'avviso rosso di Foundry «serve uno schermo di almeno 1366×768» è un falso allarme (si usa solo la scheda)
 * e copre metà schermo; Foundry lo rimette a ogni ridimensionamento o rotazione. In modalità telefono lo togliamo appena
 * compare: si osservano solo i nuovi avvisi (nessun controllo continuo). Sul computer resta com'è.
 */
let resObserver = null;
function hideResolutionWarning() {
  const box = document.getElementById("notifications");
  if (!box || resObserver) return;
  const heads = ["Screen", "Scale", "Window"].map(k => game.i18n.localize(`ERROR.RESOLUTION.${k}`).split("{")[0].trim()).filter(Boolean);
  const sweep = () => {
    if (!active && !starting) return;
    for (const li of box.querySelectorAll("li.error")) {
      const t = li.textContent.trim();
      if (heads.some(h => t.startsWith(h))) {
        const id = Number(li.dataset.id);
        try { if (id > 0) ui.notifications.remove(id); else li.remove(); } catch { li.remove(); }
      }
    }
  };
  resObserver = new MutationObserver(sweep);
  resObserver.observe(box, { childList: true });
  sweep();
}

async function phoneFirstRun() {
  hideResolutionWarning();
  pilotNotice();
  if (mapJustOff) { mapJustOff = false; ui.notifications.info(game.i18n.localize("FVEE.Phone.MapDefaultOff")); }
  await askMapOff();
  iosHint();   // v0.58.1: dopo l'avviso della mappa, mai sopra (prima comparivano insieme e si coprivano)
}

export const CompactMode = {
  /** True se la modalità telefono è attiva su questo dispositivo. */
  get active() {
    return active;
  },

  /** True se `app` è la scheda mostrata a tutto schermo. */
  isSheetFullscreen(app) {
    return active && !!actorUuid && app?.actor?.uuid === actorUuid;
  },

  /** v0.91.1: la scheda a tutto schermo, se c'è (per «Cerca il punto lento»). */
  get sheetApp() { return [...foundry.applications.instances.values()].find(a => a.rendered && this.isSheetFullscreen(a)) ?? null; },

  /** Vero mentre il telefono si avvia direttamente sulla scheda (gli altri moduli possono preparare in anticipo ciò che serve). */
  get starting() { return starting; },

  /**
   * v0.90.0 — Chiamata a «setup», prima che Foundry carichi la mappa (core.noCanvas viene letto subito dopo).
   * Sul telefono la mappa è spenta di base: una volta sola, senza domanda e senza ricaricare la pagina.
   */
  early() {
    if (callApi("isTableClient") || !wanted() || !pickActor()) return;
    starting = true;
    document.body.classList.add("fvee-compact");
    showLoading();
    skipUserConfig();
    hideResolutionWarning();
    if (!isPhone() || game.settings.get(MODULE_ID, "phoneMapDefaulted")) return;
    mapJustOff = !game.settings.get("core", "noCanvas");
    if (mapJustOff) game.settings.set("core", "noCanvas", true);
    game.settings.set(MODULE_ID, "phoneMapDefaulted", true);
    game.settings.set(MODULE_ID, "phoneMapAsked", true);
  },

  /** Valuta e applica lo stato (all'avvio, al cambio di preferenze, al ridimensionamento). */
  async update() {
    const should = wanted();
    const actor = should ? pickActor() : null;
    if (should && !actor) {
      if (active || !this._warned) ui.notifications.warn(game.i18n.localize("FVEE.Phone.NoCharacter"));
      this._warned = true;
    }
    const next = should && !!actor;
    const previousUuid = actorUuid;
    active = next;
    actorUuid = next ? actor.uuid : null;
    document.body.classList.toggle("fvee-compact", next);

    // Le schede accessibili già aperte si adeguano (entrano/escono dal tutto schermo)
    for (const app of foundry.applications.instances.values()) {
      if (typeof app.syncFullscreen === "function") app.syncFullscreen();
    }
    if (next) {
      BootTimes.step("ask");
      const app = await callApi("openSheet", actor);   // dal modulo «fvee-sheet», se è attivo
      app?.syncFullscreen?.();
      arm();       // schermo intero al primo tocco
      phoneFirstRun();   // Fase 7, passo 1: mappa spenta con avviso, Player Pilot segnalato una volta
    } else if (previousUuid) {
      // Uscendo dal telefono la scheda resta aperta come finestra normale
      leaveFullscreen();
    }
  },

  /** Chiamato una volta a "ready". */
  init() {
    addHomeScreenMeta();
    // Se il giocatore esce dallo schermo intero (gesto o tasto Indietro), al tocco successivo si rientra
    const onFsChange = () => { if (active && !fsElement()) { wentFullscreen = false; arm(); } };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    window.addEventListener("resize", () => {
      if (game.settings.get(MODULE_ID, "phoneMode") !== "auto") return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (wanted() !== active) this.update();
      }, 250);
    });
    Hooks.on(`${MODULE_ID}.profileChanged`, profile => {
      if (this._lastMode !== profile.phoneMode) {
        this._lastMode = profile.phoneMode;
        this.update();
      }
    });
    Hooks.on("updateUser", (user, changes) => {
      if (user.isSelf && ("character" in changes) && active) this.update();
    });
    this._lastMode = game.settings.get(MODULE_ID, "phoneMode");
    return this.update().finally(() => { starting = false; hideLoading(); if (active) BootTimes.sheetShown(); });
  },

  /** Risultato dei tiri del proprio personaggio mostrato nella scheda a tutto schermo. */
  onChatMessage(message) {
    if (!active || !message.rolls?.length) return;
    if (!message.isAuthor && message.speaker?.actor !== fromUuidSync(actorUuid)?.id) return;
    if (!message.isContentVisible) return;
    const app = [...foundry.applications.instances.values()].find(a => this.isSheetFullscreen(a));
    if (!app) return;
    const plain = html => {
      const div = document.createElement("div");
      div.innerHTML = html ?? "";
      return div.textContent.trim();
    };
    const title = plain(message.flavor) || game.i18n.localize("FVEE.Phone.Roll");
    const total = message.rolls.map(r => r.total).join(" · ");
    const detail = message.rolls.map(r => r.formula).join(" · ");
    app.showRoll({ title, total, detail });
  }
};

Hooks.on("createChatMessage", message => CompactMode.onChatMessage(message));
