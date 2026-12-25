/**
 * v0.71.0 — Tracker dei turni «Ritratti in fila» (stile A scelto dall'utente).
 * Una fila di ritratti sopra la mappa, in alto al centro (dentro #ui-top di Foundry, tra i menu laterali).
 *   - parte dal turno attuale (grande e dorato), poi chi viene dopo, poi «Round N+1» e chi ha già agito (sbiadito);
 *   - immagine: ritratto dell'attore, se no la pedina, se no le iniziali;
 *   - alleato (scudo, blu) / nemico (spada, arancio) / neutrale (cerchio, grigio): mai solo il colore;
 *   - sotto: PF degli alleati, solo lo stato generico per i nemici (Illeso, Ferito, Gravemente ferito, Quasi a terra);
 *   - azioni rimaste (Azione, Bonus, Reazione, Movimento) e «Fine turno» quando tocca a un tuo personaggio;
 *   - riga «Ora / Dopo»; toccare un ritratto centra la mappa sulla pedina.
 * Il Master lo accende per il mondo; ogni giocatore lo spegne o ne sceglie le parti sul proprio dispositivo.
 * Golem di Ferro: nessun polling, ridisegno raggruppato (un frame) solo sugli hook di combattimento e degli attori in gara.
 */
import { callApi } from "../api.js";
import { MODULE_ID } from "../constants.js";
import { getEconomy } from "../rules/economy.js";
import { ClientProfile } from "../client-profile.js";
import { getReady } from "../rules/ready-action.js";

const L = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const EL_ID = "fvee-turn-tracker";
const BAR_ID = "fvee-turn-bar";
const MAX_CARDS = 12;
const DEFAULT_IMGS = new Set(["icons/svg/mystery-man.svg", "icons/svg/mystery-man-black.svg"]);
const opt = k => { try { return !!game.settings.get(MODULE_ID, k); } catch { return true; } };

/** Stato generico dei punti ferita (quello che i giocatori vedono dei nemici). */
export function hpState(actor) {
  const hp = actor?.system?.attributes?.hp;
  const max = Number(hp?.max) || 0, value = Number(hp?.value) || 0;
  if (!max) return { key: "unknown", label: "" };
  const pct = value / max;
  const key = value <= 0 ? "down" : pct <= 0.25 ? "critical" : pct <= 0.5 ? "bloodied" : pct < 1 ? "hurt" : "unhurt";
  return { key, label: L(`FVEE.Tracker.State.${key}`) };
}

/** Lato del combattente: alleato, nemico o neutrale. */
export function sideOf(c) {
  const D = globalThis.CONST?.TOKEN_DISPOSITIONS ?? { FRIENDLY: 1, HOSTILE: -1 };
  if (c.actor?.hasPlayerOwner) return "ally";
  const d = c.token?.disposition;
  return d === D.FRIENDLY ? "ally" : d === D.HOSTILE ? "enemy" : "neutral";
}

/** Nome mostrabile sul Tavolo per un combattente. */
export function publicName(c) {
  if (c.actor?.hasPlayerOwner) return c.name;
  const M = CONST.TOKEN_DISPLAY_MODES;
  const mode = c.token?.displayName ?? M.NONE;
  if (mode === M.HOVER || mode === M.ALWAYS) return c.name;
  const D = CONST.TOKEN_DISPOSITIONS;
  const disp = c.token?.disposition;
  return game.i18n.localize(disp === D.HOSTILE ? "FVEE.Table.Foe" : disp === D.FRIENDLY ? "FVEE.Table.Ally" : "FVEE.Table.Creature");
}

/** Immagine: ritratto, poi pedina, poi niente (iniziali). */
export function imageOf(c) {
  const a = c.actor?.img;
  if (a && !DEFAULT_IMGS.has(a)) return a;
  const t = c.token?.texture?.src ?? c.img;
  if (t && !DEFAULT_IMGS.has(t)) return t;
  return null;
}
export const initials = name => String(name ?? "?").split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";

/** Chi può vedere i PF in numeri: il Master, i personaggi dei giocatori, o chi può osservare l'attore. */
const showsHp = (c, user = game.user) => user.isGM || !!c.actor?.hasPlayerOwner || !!c.actor?.testUserPermission?.(user, "OBSERVER");

/**
 * v0.72.0 — Ai giocatori non compaiono i nemici che la loro pedina non vede (visione o nebbia della mappa vista).
 * Senza pedina sulla scena vista, o senza visione nella scena, valgono le sole regole di Foundry (nascosto/visibile).
 */
export function seenBy(c, user = game.user) {
  if (user.isGM || sideOf(c) === "ally") return true;
  const t = c.token?.object;
  if (!t || c.sceneId && canvas?.scene?.id && c.sceneId !== canvas.scene.id) return true;
  if (!canvas?.visibility?.tokenVision) return true;
  return !!t.visible;
}

/** Condizioni da mostrare sul cerchio (al massimo 3, poi «+n»): concentrazione, prono, avvelenato prima delle altre. */
const COND_FIRST = ["concentrating", "prone", "poisoned", "unconscious", "stunned", "paralyzed", "restrained", "grappled", "frightened", "charmed", "blinded", "invisible", "incapacitated"];
export function conditionsOf(c) {
  const ids = [...(c.actor?.statuses ?? [])].filter(id => id !== "dead" && id !== "defeated");
  ids.sort((x, y) => ((COND_FIRST.indexOf(x) + 1 || 99) - (COND_FIRST.indexOf(y) + 1 || 99)));
  const list = ids.map(id => {
    const fx = (CONFIG.statusEffects ?? []).find(e => e.id === id);
    return { id, img: fx?.img ?? fx?.icon ?? null, label: game.i18n.localize(fx?.name ?? fx?.label ?? id) };
  }).filter(x => x.img);
  return { shown: list.slice(0, 3), more: Math.max(0, list.length - 3), all: list };
}

/** Ordine a partire dal turno attuale: chi viene dopo in questo round, poi chi ha già agito (nel prossimo round). */
export function trackerState(combat = game.combats?.active, user = game.user) {
  if (!combat?.started) return null;
  const all = combat.turns ?? [];
  if (!all.length) return null;
  const current = combat.combatant;
  let idx = all.findIndex(c => c.id === current?.id);
  if (idx < 0) idx = 0;
  const doneFrom = all.length - idx;   // posizioni (dopo la rotazione) di chi ha già agito in questo round
  const rotated = [...all.slice(idx), ...all.slice(0, idx)].map((c, i) => ({ c, done: i >= doneFrom }))
    .filter(({ c }) => c.visible && seenBy(c, user));
  if (!rotated.length) return null;
  const nextAlive = rotated.find(({ c }) => c.id !== current?.id && !c.isDefeated)?.c ?? null;
  let dividerDone = false;
  const cards = rotated.slice(0, MAX_CARDS).map(({ c, done }, i) => {
    const side = sideOf(c);
    const name = user.isGM || c.isOwner ? c.name : publicName(c);
    const numbers = showsHp(c, user);
    const hp = c.actor?.system?.attributes?.hp;
    const max = Number(hp?.max) || 0, value = Math.max(0, Number(hp?.value) || 0);
    const st = hpState(c.actor);
    const divider = done && !dividerDone && i > 0;
    if (done) dividerDone = true;
    const own = !user.isGM && (c.isOwner || !!c.actor?.isOwner);
    return {
      id: c.id, tokenId: c.tokenId, name, side, img: imageOf(c), ini: initials(name),
      current: c.id === current?.id, next: c.id === nextAlive?.id, done, divider, own,
      defeated: !!c.isDefeated, hidden: !!c.hidden, conds: conditionsOf(c), ready: !!getReady(c),
      hp: numbers && max ? { value, max, pct: Math.round(Math.min(1, value / max) * 100), low: value / max <= 0.25 } : null,
      state: !numbers || !max ? st : null
    };
  });
  const cur = cards[0]?.current ? current : null;
  const mine = !!cur && (user.isGM || cur.isOwner || !!cur.actor?.isOwner);
  return { round: combat.round, cards, more: Math.max(0, rotated.length - MAX_CARDS), mine,
    myTurn: !user.isGM && !!cards[0]?.current && cards[0].own, myNext: !user.isGM && !!cards.find(c => c.next)?.own,
    currentName: cards[0]?.current ? cards[0].name : null, currentActorId: cards[0]?.current ? current?.actor?.id ?? null : null, nextName: cards.find(c => c.next)?.name ?? null,
    turnKey: `${combat.id}:${combat.round}:${combat.turn}`, economy: mine ? getEconomy(cur) : null, combatId: combat.id };
}

/* v0.71.1 — Più pulito ed essenziale (riferimento dell'utente): solo cerchi con il ritratto uniti da una linea sottile,
 * nessun riquadro né nomi sotto; le azioni in una riga sottile in basso. Nome, lato e PF restano nel testo per il lettore. */
const STATE_PCT = { unhurt: 100, hurt: 70, bloodied: 45, critical: 18, down: 0, unknown: 100 };

function cardHtml(c, showHp, showName) {
  const sideLabel = L(`FVEE.Tracker.Side.${c.side}`);
  const line = c.hp ? game.i18n.format("FVEE.Tracker.HpOf", { value: c.hp.value, max: c.hp.max }) : (c.state?.label ?? "");
  const conds = c.conds?.all?.map(x => x.label) ?? [];
  const aria = [c.name, sideLabel, line, c.current ? L("FVEE.Tracker.Now") : "", c.next ? L(c.own ? "FVEE.Tracker.YouNext" : "FVEE.Tracker.Next") : "",
    c.defeated ? L("FVEE.Tracker.Defeated") : "", c.ready ? L("FVEE.Tracker.Ready") : "", ...conds].filter(Boolean).join(", ");
  const badges = (c.conds?.shown ?? []).map(x => `<img src="${esc(x.img)}" alt="">`).join("")
    + (c.conds?.more ? `<span class="fvee-tt__cmore">+${c.conds.more}</span>` : "")
    + (c.ready ? '<i class="fa-solid fa-hourglass-half fvee-tt__ready"></i>' : "");
  const pic = c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy" draggable="false">` : `<span class="fvee-tt__ini">${esc(c.ini)}</span>`;
  const pct = c.hp ? c.hp.pct : STATE_PCT[c.state?.key ?? "unknown"];
  const bar = showHp ? `<span class="fvee-tt__hp${c.hp?.low || (!c.hp && ["critical", "down"].includes(c.state?.key)) ? " is-low" : ""}" aria-hidden="true"><span style="width:${pct}%"></span></span>` : "";
  const cls = ["fvee-tt__card", `is-${c.side}`, c.current && "is-current", c.next && "is-next", c.done && "is-done",
    c.defeated && "is-defeated", c.hidden && "is-hidden", c.next && c.own && "is-mine-next"].filter(Boolean).join(" ");
  return `${c.divider ? '<li class="fvee-tt__divider" aria-hidden="true"><i class="fa-solid fa-rotate-right"></i></li>' : ""}
    <li class="fvee-tt__slot"><button type="button" class="${cls}" data-tt-token="${esc(c.tokenId ?? "")}" data-tt-id="${esc(c.id)}" aria-label="${esc(aria)}" title="${esc(aria)}">
      <span class="fvee-tt__pic">${pic}</span>${badges ? `<span class="fvee-tt__conds" aria-hidden="true">${badges}</span>` : ""}${c.defeated ? '<i class="fa-solid fa-skull fvee-tt__dead" aria-hidden="true"></i>' : ""}${bar}
      ${showName && c.current ? `<span class="fvee-tt__name" aria-hidden="true">${esc(c.name)}</span>` : ""}
    </button></li>`;
}

/** Riga sottile in basso: pallini Azione · Bonus · Reazione, movimento rimasto, «Fine turno». */
function barHtml(st) {
  const showEco = opt("turnTrackerActions"), showEnd = opt("turnTrackerEndTurn");
  const eco = showEco ? st.economy : null;
  const items = eco ? eco.slots.map(x => {
    const ok = x.left > 0;
    return `<li class="fvee-tbar__a is-${x.key} ${ok ? "is-ok" : "is-used"}"><i aria-hidden="true"></i>${esc(L(x.label))}${x.max > 1 ? ` ${x.left}/${x.max}` : ""}<span class="fvee-visually-hidden"> — ${esc(L(ok ? "FVEE.Tracker.Available" : "FVEE.Tracker.Used"))}</span></li>`;
  }).join("") : "";
  const move = eco ? `<span class="fvee-tbar__move ${eco.move.left > 0 ? "" : "is-used"}">${esc(game.i18n.format("FVEE.Tracker.MoveLeft", { n: eco.move.left, unit: eco.move.unit }))}</span>` : "";
  const end = showEnd && st.mine ? `<button type="button" class="fvee-tbar__end" data-tt-end><i class="fa-solid fa-hourglass-end" aria-hidden="true"></i> ${esc(L("FVEE.Tracker.EndTurn"))}</button>` : "";
  if (!items && !move && !end) return "";
  return `${items ? `<ul class="fvee-tbar__eco" aria-label="${esc(L("FVEE.Tracker.EcoLabel"))}">${items}</ul>` : ""}${move}${end}`;
}

export function trackerHtml(st) {
  if (!st) return "";
  const showHp = opt("turnTrackerHp"), showName = opt("turnTrackerNowNext");
  const round = `<li class="fvee-tt__round" title="${esc(game.i18n.format("FVEE.Tracker.RoundN", { n: st.round }))}"><b>${st.round}</b></li>`;
  const more = st.more ? `<li class="fvee-tt__more" aria-hidden="true">+${st.more}</li>` : "";
  return `<h2 class="fvee-visually-hidden">${esc(game.i18n.format("FVEE.Tracker.Title", { n: st.round }))}</h2>
    <ol class="fvee-tt__row">${round}${st.cards.map(c => cardHtml(c, showHp, showName)).join("")}${more}</ol>`;
}
export { barHtml };

/** Il Master lo accende per il mondo, il giocatore per sé; mai sul Tavolo (avrà la sua versione). */
export function trackerOn() {
  if (callApi("isTableClient")) return false;   // sul Tavolo il tracker lo disegna il modulo «fvee-table»
  return opt("turnTrackerWorld") && opt("turnTrackerShow");
}

/** La nostra scheda di quell'attore è aperta e non ridotta? (ha già il banner «Tocca a te») */
function sheetOpenFor(actorId) {
  if (!actorId) return false;
  for (const app of foundry.applications.instances.values()) {
    if (app.rendered && !app.minimized && app.actor?.id === actorId && app.element?.classList?.contains("fvee-sheet")) return true;
  }
  return false;
}

/** v0.73.0 — Suoni epici di Foundry (tamburi di guerra al tuo turno, corno quando sei il prossimo), canale «interfaccia». */
const SOUNDS = { turn: "sounds/combat/epic-turn-2hit.ogg", next: "sounds/combat/epic-next-horn.ogg" };
function playSound(kind) {
  if (!opt("turnTrackerSound")) return;
  try { foundry.audio.AudioHelper.play({ src: SOUNDS[kind], volume: 0.7, loop: false, channel: "interface" }, false); } catch (e) { /* suono facoltativo */ }
}

/** v0.73.0 — Dimensione del tracker scelta dal giocatore (si somma allo zoom dell'accessibilità). */
export const TRACKER_SIZES = { small: 0.8, medium: 1, large: 1.3 };
function sizeFactor() {
  try { return TRACKER_SIZES[game.settings.get(MODULE_ID, "turnTrackerSize")] ?? 1; } catch { return 1; }
}

let frame = null;
export const TurnTracker = {
  element() {
    let el = document.getElementById(EL_ID);
    // Schermo stretto (telefono): nella pagina, a tutta larghezza; altrimenti in alto al centro tra i menu di Foundry
    const parent = window.matchMedia?.("(max-width: 40rem)")?.matches ? document.body : (document.getElementById("ui-top") ?? document.body);
    if (el) { if (el.parentElement !== parent) parent.append(el); return el; }
    el = document.createElement("section");
    el.id = EL_ID;
    el.className = "fvee-app fvee-tt";
    el.setAttribute("aria-label", L("FVEE.Tracker.Label"));
    parent.append(el);
    el.addEventListener("click", ev => this.onClick(ev));
    return el;
  },

  /** Ridisegno raggruppato: più hook nello stesso istante = un solo disegno. */
  refresh() {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = null; this.render(); });
  },

  /** Riga delle azioni in basso al centro (sopra la barra delle macro). */
  bar() {
    let el = document.getElementById(BAR_ID);
    const narrow = window.matchMedia?.("(max-width: 40rem)")?.matches;
    const parent = narrow ? document.body : (document.getElementById("ui-bottom") ?? document.body);
    if (!el) {
      el = document.createElement("section");
      el.id = BAR_ID;
      el.className = "fvee-app fvee-tbar";   // v0.75.0: non «fvee-tb», che è il pannello Tavolo dello Schermo
      el.setAttribute("aria-label", L("FVEE.Tracker.EcoLabel"));
      el.addEventListener("click", ev => this.onClick(ev));
    }
    if (el.parentElement !== parent) parent.prepend(el);
    return el;
  },

  render() {
    const st = trackerOn() ? trackerState() : null;
    if (!st) { document.getElementById(EL_ID)?.remove(); document.getElementById(BAR_ID)?.remove(); this._lastHtml = null; return; }
    const active = document.activeElement;
    const focusKey = active?.closest?.(`#${EL_ID}, #${BAR_ID}`) ? (active.dataset.ttToken ?? (active.dataset.ttEnd != null ? "end" : null)) : null;
    this.announce(st);
    if (!document.getElementById(EL_ID)) this._lastHtml = null;
    const el = this.element();
    ClientProfile.applyToElement(el);   // scala, alto contrasto, font leggibile del giocatore
    el.style.setProperty("--tt-size", String(sizeFactor()));
    const html = trackerHtml(st);
    // Golem di Ferro: la visione si aggiorna spesso; si ridisegna solo se qualcosa è davvero cambiato
    if (html !== this._lastHtml) { el.innerHTML = html; this._lastHtml = html; }
    const barContent = barHtml(st);
    if (barContent) { const bar = this.bar(); ClientProfile.applyToElement(bar); bar.style.setProperty("--tt-size", String(sizeFactor())); bar.innerHTML = barContent; }
    else document.getElementById(BAR_ID)?.remove();
    if (focusKey === "end") document.querySelector(`#${BAR_ID} [data-tt-end]`)?.focus();
    else if (focusKey) el.querySelector(`[data-tt-token="${CSS.escape(focusKey)}"]`)?.focus();
  },

  async onClick(ev) {
    if (ev.target.closest("[data-tt-end]")) {
      const combat = game.combats?.active;
      const b = ev.target.closest("[data-tt-end]");
      b.disabled = true;
      try { await combat?.nextTurn(); } catch (e) { console.warn("FVEE | fine turno", e); ui.notifications.warn(L("FVEE.Tracker.EndFailed")); b.disabled = false; }
      return;
    }
    const card = ev.target.closest("[data-tt-token]");
    if (!card) return;
    const token = card.dataset.ttToken ? canvas?.tokens?.get(card.dataset.ttToken) : null;
    // v0.72.0: centra la mappa e mostra un segnale SOLO su questo schermo (canvas.ping lo manderebbe a tutti)
    if (token?.visible) {
      await canvas.animatePan({ x: token.center.x, y: token.center.y, duration: 250 });
      try {
        const types = CONFIG.Canvas?.pings?.types ?? {};
        canvas.controls?.handlePing?.(game.user, token.center, { scene: canvas.scene?.id, style: types.PULSE, zoom: canvas.stage.scale.x });
      } catch (e) { /* segnale facoltativo */ }
    }
    // Master: apre lo Schermo sul combattimento con quel combattente scelto (la sua scheda veloce)
    if (game.user.isGM && card.dataset.ttId) {
      try {
        await callApi("openGmCombat", card.dataset.ttId);   // dallo Schermo del Master, se è attivo
      } catch (e) { console.warn("FVEE | tracker → schermo", e); }
    }
  },

  /** v0.72.0 — Avvisi di turno (solo giocatori): «Tocca a te» (con suono, se scelto) e «Sei il prossimo», una volta per turno. */
  announce(st) {
    if (!st || game.user.isGM || st.turnKey === this._lastKey) return;
    const first = this._lastKey === undefined;
    this._lastKey = st.turnKey;
    if (first) return;   // all'apertura della pagina niente avvisi
    if (st.myTurn) {
      // v0.73.0: o l'avviso o il banner della scheda — con la scheda di quel personaggio aperta basta il banner
      if (!sheetOpenFor(st.currentActorId)) ui.notifications.info(game.i18n.format("FVEE.Tracker.YourTurn", { name: st.currentName ?? "" }));
      playSound("turn");
    } else if (st.myNext) {
      ui.notifications.info(game.i18n.format("FVEE.Tracker.YouAreNext", { name: st.nextName ?? "" }));
      playSound("next");
    }
  },

  register() {
    const r = () => this.refresh();
    for (const h of ["fvee.trackerChanged", "combatStart", "updateCombat", "deleteCombat", "createCombatant", "updateCombatant", "deleteCombatant", "canvasReady"]) Hooks.on(h, r);
    // Attori e pedine: solo se sono in gara (PF, nome, immagine, nascosto)
    const inCombat = id => !!game.combats?.active?.combatants?.some(c => c.actorId === id || c.tokenId === id);
    Hooks.on("updateActor", (a) => { if (inCombat(a.id) || inCombat(a.token?.id)) r(); });
    Hooks.on("updateToken", (t) => { if (inCombat(t.id)) r(); });
    Hooks.on("updateActorDelta", (d) => { if (inCombat(d.parent?.id)) r(); });   // PF delle pedine non collegate
    // v0.72.0: condizioni (effetti attivi) e visione dei giocatori (nemici che appaiono o spariscono)
    for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, fx => { const a = fx.parent; if (a && (inCombat(a.id) || inCombat(a.token?.id))) r(); });
    Hooks.on("sightRefresh", () => { if (!game.user.isGM && document.getElementById(EL_ID)) r(); });
    Hooks.once("ready", r);
  }
};
