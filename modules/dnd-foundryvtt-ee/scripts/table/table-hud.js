/**
 * Sovrimpressioni del Tavolo (passo 4) — tutto su due lati: in alto capovolto, in basso dritto.
 * - Ordine di iniziativa a ritratti (v0.74.0; dalla v0.75.0 sostituisce anche il vecchio banner del turno).
 * - Immagine a sorpresa: a tutto schermo, inviata dal Master; "torna alla mappa" la toglie.
 * Segretezza: si vedono solo i combattenti visibili ai giocatori; il nome di un mostro compare solo
 * se il Master lo mostra già ai giocatori sulla mappa (nome visibile "al passaggio" o "sempre").
 * API verificate (v14): game.combats.active, Combat#turns/turn/round/started/combatant,
 * Combatant#visible/defeated/token/actor/name, CONST.TOKEN_DISPLAY_MODES, Hooks *Combat / *Combatant.
 */
import { MODULE_ID } from "../constants.js";
import { sideOf, imageOf, initials, hpState, conditionsOf } from "../ui/turn-tracker.js";

const L = k => game.i18n.localize(k);
const get = k => game.settings.get(MODULE_ID, k);
const HUD_ID = "fvee-table-hud";
const IMG_ID = "fvee-table-image";
const MAX_ROWS = 8;

/** Nome mostrabile sul Tavolo per un combattente. */
export function publicName(c) {
  if (c.actor?.hasPlayerOwner) return c.name;
  const M = CONST.TOKEN_DISPLAY_MODES;
  const mode = c.token?.displayName ?? M.NONE;
  if (mode === M.HOVER || mode === M.ALWAYS) return c.name;
  const D = CONST.TOKEN_DISPOSITIONS;
  const disp = c.token?.disposition;
  return L(disp === D.HOSTILE ? "FVEE.Table.Foe" : disp === D.FRIENDLY ? "FVEE.Table.Ally" : "FVEE.Table.Creature");
}

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/* ------------- v0.74.0 — Tracker a ritratti sul Tavolo (scelte del Master, per mondo) ------------- */
export const TABLE_TT = {
  content: ["full", "mini", "mixed"],     // tutti · precedente/attuale/successivo · tutti in basso e minimale nella copia capovolta
  layout: ["sides", "center"],            // di lato (basso a destra + alto a sinistra) · al centro dei bordi
  copies: ["double", "single"],           // anche capovolto per l'altro lato del tavolo · solo in basso
  size: ["small", "medium", "large"]
};
const TT_SIZE = { small: 0.8, medium: 1, large: 1.3 };
const STATE_PCT = { unhurt: 100, hurt: 70, bloodied: 45, critical: 18, down: 0, unknown: 100 };
const choice = (k, list) => { try { const v = get(k); return list.includes(v) ? v : list[0]; } catch { return list[0]; } };
export const tableTrackerOptions = () => ({
  content: choice("tableTrackerContent", TABLE_TT.content), layout: choice("tableTrackerLayout", TABLE_TT.layout),
  copies: choice("tableTrackerCopies", TABLE_TT.copies), size: choice("tableTrackerSize", TABLE_TT.size)
});

/** Ritratti dal turno attuale in poi (solo ciò che i giocatori vedono); `mini` = precedente, attuale, successivo. */
export function tablePortraits(combat = game.combats?.active) {
  if (!combat?.started) return null;
  const turns = (combat.turns ?? []).filter(c => c.visible);
  if (!turns.length) return null;
  const current = combat.combatant;
  const idx = Math.max(0, turns.findIndex(c => c.id === current?.id));
  const curVisible = turns[idx]?.id === current?.id;
  const rotated = [...turns.slice(idx), ...turns.slice(0, idx)];
  const nextAlive = rotated.slice(1).find(c => !c.isDefeated && !c.defeated) ?? null;
  const prev = [...rotated].reverse().find(c => c.id !== rotated[0].id) ?? null;
  const card = (c, i) => {
    const side = sideOf(c), st = hpState(c.actor), name = publicName(c);
    const hp = c.actor?.system?.attributes?.hp, max = Number(hp?.max) || 0;
    const pct = c.actor?.hasPlayerOwner && max ? Math.round(Math.min(1, Math.max(0, Number(hp?.value) || 0) / max) * 100) : STATE_PCT[st?.key ?? "unknown"];
    return { id: c.id, name, side, img: imageOf(c), ini: initials(name), pct, low: pct <= 25,
      current: curVisible && c.id === current?.id, next: c.id === nextAlive?.id, done: i >= turns.length - idx && i > 0,
      defeated: !!(c.isDefeated ?? c.defeated), conds: conditionsOf(c) };
  };
  const full = rotated.slice(0, MAX_ROWS + 2).map(card);
  const mini = [prev && prev.id !== rotated[0].id ? { ...card(prev, turns.length), done: true } : null, full[0], nextAlive ? full.find(x => x.id === nextAlive.id) ?? card(nextAlive, 1) : null].filter(Boolean);
  return { round: combat.round, full, mini, more: Math.max(0, rotated.length - full.length) };
}

function portraitRow(st, cards, withMore) {
  const li = c => {
    const badges = (c.conds?.shown ?? []).map(x => `<img src="${esc(x.img)}" alt="">`).join("") + (c.conds?.more ? `<b>+${c.conds.more}</b>` : "");
    const pic = c.img ? `<img src="${esc(c.img)}" alt="" draggable="false">` : `<span class="fvee-tp__ini">${esc(c.ini)}</span>`;
    const cls = ["fvee-tp__card", `is-${c.side}`, c.current && "is-current", c.next && "is-next", c.done && "is-done", c.defeated && "is-defeated"].filter(Boolean).join(" ");
    return `<li class="${cls}"><span class="fvee-tp__pic">${pic}</span>${badges ? `<span class="fvee-tp__conds">${badges}</span>` : ""}${c.defeated ? '<i class="fa-solid fa-skull fvee-tp__dead"></i>' : ""}
      <span class="fvee-tp__hp${c.low ? " is-low" : ""}"><span style="width:${c.pct}%"></span></span>${c.current ? `<span class="fvee-tp__name">${esc(c.name)}</span>` : ""}</li>`;
  };
  return `<li class="fvee-tp__round"><b>${st.round}</b></li>${cards.map(li).join("")}${withMore && st.more ? `<li class="fvee-tp__more">+${st.more}</li>` : ""}`;
}

/** HTML del tracker a ritratti, secondo le scelte del Master (contenuto, disposizione, copie). */
export function tablePortraitsHtml(st, o = tableTrackerOptions()) {
  if (!st) return "";
  const main = o.content === "mini" ? portraitRow(st, st.mini, false) : portraitRow(st, st.full, true);
  const mirror = o.content === "full" ? main : portraitRow(st, st.mini, false);
  const base = `fvee-tp is-${o.layout}`;
  return `<ol class="${base} is-bottom">${main}</ol>${o.copies === "double" ? `<ol class="${base} is-top">${mirror}</ol>` : ""}`;
}

export const TableHud = {
  register() {
    const refresh = foundry.utils.debounce(() => this.render(), 50);
    for (const h of ["createCombat", "updateCombat", "deleteCombat", "createCombatant", "updateCombatant", "deleteCombatant", "canvasReady"]) {
      Hooks.on(h, refresh);
    }
    // v0.74.0: PF e condizioni dei combattenti cambiano i ritratti
    const fighting = a => { const c = game.combats?.active; return !!c && !!a && c.combatants.some(x => x.actorId === a.id || x.tokenId === a.token?.id); };
    Hooks.on("updateActor", a => { if (fighting(a)) refresh(); });
    Hooks.on("updateToken", t => { if (game.combats?.active?.combatants.some(x => x.tokenId === t.id)) refresh(); });
    for (const h of ["createActiveEffect", "deleteActiveEffect", "updateActiveEffect"]) Hooks.on(h, fx => { if (fighting(fx.parent)) refresh(); });
    this.render();
  },

  root() {
    let el = document.getElementById(HUD_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = HUD_ID;
      el.className = "fvee-table-ui fvee-table-hud";
      el.setAttribute("aria-hidden", "true"); // schermo da guardare, non da usare
      document.body.append(el);
    }
    return el;
  },

  render() {
    const el = this.root();
    const st = get("tableTracker") ? tablePortraits() : null;
    if (!st) { el.innerHTML = ""; return; }
    const o = tableTrackerOptions();
    el.style.setProperty("--tp-size", String(TT_SIZE[o.size] ?? 1));
    el.innerHTML = tablePortraitsHtml(st, o);
  },

  /* ------------------------------ Immagine a sorpresa ------------------------------ */

  showImage({ src, caption } = {}) {
    document.getElementById(IMG_ID)?.remove();
    if (typeof src !== "string" || !src || /^\s*javascript:/i.test(src)) return;
    const el = document.createElement("div");
    el.id = IMG_ID;
    el.className = "fvee-table-ui fvee-table-image";
    el.setAttribute("aria-hidden", "true");
    const img = document.createElement("img");
    img.alt = "";
    img.src = src;
    el.append(img);
    if (caption) {
      for (const side of ["is-top", "is-bottom"]) {
        const p = document.createElement("p");
        p.className = `fvee-ti-caption ${side}`;
        p.textContent = caption;
        el.append(p);
      }
    }
    document.body.append(el);
  },

  hideImage() { document.getElementById(IMG_ID)?.remove(); }
};
