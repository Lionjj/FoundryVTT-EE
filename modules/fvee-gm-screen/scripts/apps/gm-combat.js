/**
 * Modalità Combattimento dello schermo del Master: lista di iniziativa + scheda del combattente scelto.
 * Operazioni rapide (solo Master): PF (valore diretto, danno, cura, temporanei), condizioni,
 * concentrazione, tiri contro morte, ispirazione, indebolimento.
 * Si scrive sull'attore del combattente (per i token non collegati: sull'attore del token, come fa Foundry).
 * API verificate: Combat#turns/combatant/started/round, Combatant#token/actor/isDefeated/hidden/initiative,
 * Actor#toggleStatusEffect(id,{active}), CONFIG.statusEffects, dnd5e system.attributes.{hp,death,exhaustion,inspiration}.
 */
import { sideOf as trackerSide, imageOf } from "../../../fvee-core/scripts/ui/turn-tracker.js";
import { cellStep, snapElevation } from "../../../fvee-core/scripts/rules/grid-step.js";
import { Concentration, getConcentration, removeStatus } from "../../../fvee-core/scripts/rules/concentration.js";
import { sideOf, canSee, distanceBetween } from "../../../fvee-core/scripts/rules/targets.js";
import { rollFeed } from "../../../fvee-core/scripts/rules/roll-feed.js";
import { getPartyMember, getVitals, getResources } from "../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { Economy, getEconomy, ECONOMY_SHAPES } from "../../../fvee-core/scripts/rules/economy.js";
import { MODULE_ID } from "../constants.js";
import { isPhysical } from "../../../fvee-core/scripts/minis.js";
import { getReady, canRelease, prepare as prepareReady, clearReady, readyList, markReleasing, isReleaseUse, holdSpell } from "../../../fvee-core/scripts/rules/ready-action.js";
import { timedEffects, expiredEffects, watchedActors, removeExpired, keepExpired } from "../../../fvee-core/scripts/rules/durations.js";
import { legres, pendingResists, useResist, skipResist, spendManual } from "../../../fvee-core/scripts/rules/legendary-resist.js";
import { rechargeState, rechargeNews, rollRecharges, markRecharged } from "../../../fvee-core/scripts/rules/recharge.js";
import { coverOf, coverChoices, setCover, coverNews, dismissNews } from "../../../fvee-core/scripts/rules/cover.js";
import { monsterKit, casterInfo, tactics, markOnly, rollActivity, rollDamageFor, applyDamageTo, placeArea } from "../../../fvee-core/scripts/rules/monster-kit.js";

const L = k => game.i18n.localize(k);

/** Stato in memoria: combattente scelto (null = quello di turno). */
export const combatState = { rollsAll: false, moveTools: false, selected: null, lastTurnId: null, target: null, last: null, busy: false, filter: "all", open: null, noticesFolded: null,
  readyPick: null, release: null };

/** La riga è l'azione preparata che si sta scatenando? */
const releasingRow = (c, row) => {
  const r = combatState.release;
  if (r && r.combatantId === c.id && r.itemId === row.dataset.itemId && r.activityId === row.dataset.activityId) return r;
  // Personaggio scatenato (stato condiviso nel flag): «Segna soltanto» dall'avviso
  return isReleaseUse(c, { id: row.dataset.itemId }, row.dataset.activityId ? { id: row.dataset.activityId } : null) ? getReady(c) : null;
};
async function releaseDone(c) { combatState.release = null; await clearReady(c); }

/** Ridisegna combattimento e intestazione (gli Avvisi stanno anche in «Generale»). */
const rerender = app => (app.refreshCombat ? app.refreshCombat() : app.render({ parts: ["combat"] }));

const combatantFrom = (target) => game.combats.active?.combatants.get(target.closest("[data-combatant-id]")?.dataset.combatantId)
  ?? game.combats.active?.combatants.get(target.closest("[data-sel-id]")?.dataset.selId);

function hpBrief(actor) {
  const v = getVitals(actor);
  return { ...v.hp, ac: v.ac };
}

/** Condizioni che si possono applicare (quelle di Foundry/dnd5e, senza la concentrazione gestita a parte). */
function conditionChoices(actor) {
  return CONFIG.statusEffects
    .filter(s => s.id && s.hud !== false && (!s.hud?.actorTypes || s.hud.actorTypes.includes(actor.type)))
    .filter(s => s.id !== "concentrating" && s.id !== "dead")
    .map(s => ({ id: s.id, label: L(s.name ?? s.label ?? s.id), img: s.img ?? s.icon, active: actor.statuses?.has(s.id) }))
    .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
}

/** Slot incantesimo come gettoni (stile BG3): pieni = disponibili. */
function slotTokens(actor) {
  const sp = actor.system?.spells ?? {};
  const out = [];
  for (let lvl = 1; lvl <= 9; lvl++) {
    const s = sp[`spell${lvl}`];
    const max = Number(s?.max) || 0;
    if (!max) continue;
    const value = Math.clamp(Number(s.value) || 0, 0, max);
    out.push({ key: `spell${lvl}`, label: `${lvl}°`, value, max, pips: Array.from({ length: max }, (_, i) => ({ used: i >= value })) });
  }
  const p = sp.pact;
  if (Number(p?.max) > 0) {
    const value = Math.clamp(Number(p.value) || 0, 0, Number(p.max));
    out.push({ key: "pact", label: `${L("FVEE.GM.Pact")} ${p.level ?? ""}°`, value, max: Number(p.max), pips: Array.from({ length: Number(p.max) }, (_, i) => ({ used: i >= value })) });
  }
  return out;
}

const LOG_LABEL = { action: "FVEE.Economy.Action", bonus: "FVEE.Economy.Bonus", reaction: "FVEE.Economy.Reaction", legendary: "FVEE.Economy.LegendaryShort" };

/** Dettaglio del combattente scelto. */
function selectedDetail(c) {
  const actor = c?.actor;
  if (!actor) return null;
  const isPC = actor.type === "character";
  const v = getVitals(actor);
  const base = {
    id: c.id, name: c.name, img: c.img || actor.img, isPC, isNPC: !isPC,
    hp: v.hp, ac: v.ac, speed: v.speed,
    conditions: v.conditions, concentrating: v.concentrating, death: v.death,
    choices: conditionChoices(actor).filter(x => !x.active),
    eco: getEconomy(c),
    conc: getConcentration(actor),
    canEdit: actor.isOwner
  };
  base.slotTokens = slotTokens(actor);
  base.legres = isPC ? null : legres(actor);
  base.timed = timedEffects(actor);
  base.tok = tokenControls(c);
  base.cover = actor.isOwner ? coverChoices(actor) : null;
  base.log = (base.eco?.log ?? []).map(e => ({ ...e, keyLabel: LOG_LABEL[e.key] ? L(LOG_LABEL[e.key]) : "",
    shape: ECONOMY_SHAPES[e.key] ?? null,
    hasRefund: !!(e.deltas?.actor?.length || e.deltas?.deleted?.length || Object.values(e.deltas?.item ?? {}).some(l => l?.length)),
    // Cosa rimette a posto «Annulla»: PF degli altri, effetti applicati
    undoes: [
      ...(e.hits ?? []).map(h => game.i18n.format(h.hp + h.temp < 0 ? "FVEE.Economy.UndoesDamage" : "FVEE.Economy.UndoesHeal",
        { n: Math.abs(h.hp + h.temp), name: h.name })),
      ...(e.effects ?? []).map(x => game.i18n.format("FVEE.Economy.UndoesEffect", { name: x.name, on: x.on })),
      ...ammoBack(e).map(name => game.i18n.format("FVEE.Economy.UndoesAmmo", { name })),
      ...(e.templates?.length ? [L("FVEE.Economy.UndoesTemplate")] : [])
    ].join(" · ") }));
  if (!isPC) {
    // «Cosa posso fare»: solo per i mostri, solo per chi può usarli
    if (!actor.isOwner) return base;
    const last = combatState.last?.combatantId === c.id ? combatState.last : null;
    const targets = targetChoices(c);
    // Copertura del bersaglio scelto: si cambia da qui senza lasciare il mostro
    const tgtActor = game.combats.active?.combatants.get(combatState.target)?.actor;
    const targetCover = tgtActor?.isOwner ? { id: combatState.target, name: tgtActor.token?.name ?? tgtActor.name,
      choices: coverChoices(tgtActor), total: tgtActor.statuses?.has("coverTotal") } : null;
    if (last?.area) {
      // Chi è nell'area: scelto a mano o trovato con la sagoma; per ognuno Intero / Metà / Niente
      const sides = new Map(targets.flatMap(g => g.options).map(o => [o.id, o.ally]));
      last.areaPick = (game.combats.active?.turns ?? []).filter(x => x.id !== c.id && x.actor && !x.isDefeated).map(x => ({
        id: x.id, name: x.token?.name ?? x.name, ally: !!sides.get(x.id), in: last.areaIds.includes(x.id),
        done: last.areaDone[x.id] ?? null }));
      last.areaIn = last.areaPick.filter(x => x.in);
    }
    const groups = monsterKit(actor, base.eco, { open: combatState.open });
    // Ricarica 5–6: stato (pronta / in ricarica) ed esito di questo turno su ogni riga
    // Azioni preparate: «Prepara» sulle azioni e sugli incantesimi da 1 Azione, riga da scatenare con la Reazione
    const ready = getReady(c);
    const rel = combatState.release?.combatantId === c.id ? combatState.release : null;
    const actionFree = !base.eco?.action?.used;
    for (const g of groups) for (const e of g.entries) {
      e.canPrepare = (g.key === "action" || (g.key === "spell" && e.cost === "action")) && !ready && actionFree && !e.empty;
      e.releasing = !!rel && rel.itemId === e.itemId && rel.activityId === e.activityId;
    }
    for (const g of groups) for (const e of g.entries) {
      const item = actor.items.get(e.itemId);
      const rc = item ? rechargeState(actor, item, item.system.activities?.get(e.activityId)) : null;
      if (rc) { e.recharge = rc; e.rechargeUuid = rc.uuid; }
    }
    const filter = groups.some(g => g.key === combatState.filter) ? combatState.filter : "all";
    // Gettoni filtranti: lo stato vive nei gettoni stessi (una sola fonte di verità)
    if (base.eco) for (const sl of base.eco.slots) sl.filtered = filter === sl.key;
    return { ...base, kit: {
      filter, filtered: filter !== "all",
      filterLabel: groups.find(g => g.key === filter)?.label ?? "",
      spellFilter: filter === "spell", hasSpells: groups.some(g => g.key === "spell"),
      legFilter: filter === "legendary",
      groups: groups.map(g => ({ ...g, shown: filter === "all" || filter === g.key })),
      caster: casterInfo(actor),
      tactics: tactics(actor),
      targets, targetCover,
      targetAlly: targets.some(g => g.options.some(o => o.selected && o.ally)),
      last, busy: combatState.busy,
      ready, readyPick: combatState.readyPick === c.id, releasing: rel ? rel.name : null
    } };
  }
  const m = getPartyMember(actor);
  const res = getResources(actor);
  return {
    ...base,
    passives: m.passives, saves: m.saves, slots: m.slots.filter(s => s.max > 0), spellDc: m.spellDc,
    resources: res.list.map(r => ({ name: r.name, value: r.uses?.value ?? 0, max: r.uses?.max ?? 0 })),
    hitDice: res.hitDice, inspiration: m.inspiration, exhaustion: m.exhaustion ?? 0,
    player: m.player
  };
}

/**
 * Bersagli possibili, in gruppi: nemici che vede, nemici che non vede, altri (neutrali e alleati).
 * Il Master può sempre scegliere chiunque: il gruppo serve a ricordare cosa il mostro sa.
 * Di base: il bersaglio scelto prima, poi quello marcato su Foundry, poi il nemico visibile più vicino.
 */
function targetChoices(self) {
  const combat = game.combats.active;
  const list = (combat?.turns ?? []).filter(c => c.id !== self.id && c.actor && !c.isDefeated);
  const me = sideOf(self);
  const unit = canvas.scene?.grid?.units || "";
  const rows = list.map(c => {
    const side = sideOf(c);
    const enemy = me !== 0 && side !== 0 ? side !== me : (me === 0 ? c.actor.type === "character" : side === 0);
    return { c, enemy, seen: canSee(self, c), dist: distanceBetween(self, c) };
  });
  const near = (a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9);
  const seenEnemies = rows.filter(r => r.enemy && r.seen).sort(near);
  const hiddenEnemies = rows.filter(r => r.enemy && !r.seen).sort(near);
  const others = rows.filter(r => !r.enemy).sort(near);
  const mine = [...(game.user.targets ?? [])].map(t => t.document?.id ?? t.id);
  const chosen = list.find(c => c.id === combatState.target)?.id
    ?? list.find(c => mine.includes(c.tokenId))?.id
    ?? seenEnemies[0]?.c.id ?? hiddenEnemies[0]?.c.id ?? list[0]?.id ?? null;
  combatState.target = chosen;
  const opt = r => ({ id: r.c.id, name: r.c.name, ac: r.c.actor.system.attributes?.ac?.value ?? "—", cover: coverOf(r.c.actor)?.short || (r.c.actor.statuses?.has("coverTotal") ? L("FVEE.Cover.Total") : ""),
    dist: r.dist != null ? `${r.dist} ${unit}`.trim() : "", selected: r.c.id === chosen, ally: !r.enemy });
  return [
    { label: L("FVEE.Monster.TargetSeen"), options: seenEnemies.map(opt) },
    { label: L("FVEE.Monster.TargetUnseen"), options: hiddenEnemies.map(opt) },
    { label: L("FVEE.Monster.TargetOthers"), options: others.map(opt) }
  ].filter(g => g.options.length);
}

const readTarget = app => {
  const id = app.element.querySelector("[name=kitTarget]")?.value || combatState.target;
  combatState.target = id || null;
  return game.combats.active?.combatants.get(id) ?? null;
};

/** Munizioni o armi da lancio che «Annulla» ridarà: gli attacchi nati dall'uso registrato. */
function ammoBack(entry) {
  const ids = new Set(entry.messageIds ?? []);
  if (!ids.size) return [];
  const out = [];
  for (const m of game.messages?.contents ?? []) {
    const f = m.flags?.dnd5e;
    if (!ids.has(f?.originatingMessage) || f?.roll?.type !== "attack") continue;
    if (f.roll.ammunition) out.push(f.roll.ammunitionData?.name ?? m.speakerActor?.items?.get(f.roll.ammunition)?.name ?? "?");
    else if (String(f.roll.attackMode ?? "").startsWith("thrown")) out.push(fromUuidSync(f.item?.uuid ?? "", { strict: false })?.name ?? "?");
  }
  return out;
}

/** Contesto della parte "combat". */
/** Avvisi per il Master (una sola fascia): resistenze leggendarie, effetti scaduti, ricarica del turno. */
export function noticesFor(combat) {
  const resists = combat ? pendingResists(combat) : [];
  const expired = expiredEffects(watchedActors(combat));
  const cur = combat?.started ? combat.combatant : null;
  const list = cur?.actor && game.user.isGM ? rechargeNews(cur.actor) : [];
  const recharge = list.length ? { who: cur.token?.name ?? cur.name, list } : null;
  const cover = game.user.isGM ? coverNews.map(n => ({ ...n, moved: n.kind === "moved", text: game.i18n.format(n.kind === "moved" ? "FVEE.Cover.NewsMoved" : "FVEE.Cover.NewsSet", n) })) : [];
  const count = resists.length + expired.length + (recharge ? 1 : 0) + cover.length;
  // Piegata dal Master: resta piegata finché non arriva un avviso in più (controllo qui sotto, con le preparate)
  const ready = combat ? readyList(combat, combatState.release?.combatantId ?? null) : [];
  for (const r of ready) if (r.releasing) {
    // Il bersaglio della tendina del mostro (si cambia lì): qui solo il nome, per tirare subito
    const t = combat.combatants.get(combatState.target);
    r.target = t ? (t.token?.name ?? t.name) : null;
  }
  const all = count + ready.length;
  if (combatState.noticesFolded !== null && all > combatState.noticesFolded) combatState.noticesFolded = null;
  return { resists, expired, recharge, ready, cover, count: all, folded: combatState.noticesFolded !== null };
}

export function combatContext(combat = game.combats?.active) {
  if (!combat) return { exists: false, turns: [], notices: noticesFor(null) };
  const current = combat.combatant;
  // Quando cambia il turno, la scheda segue il combattente di turno
  if (current?.id !== combatState.lastTurnId) {
    combatState.lastTurnId = current?.id ?? null; combatState.selected = null; combatState.last = null;
    combatState.filter = "all"; combatState.open = null; combatState.readyPick = null; combatState.release = null;
  }
  const selId = combatState.selected ?? current?.id ?? combat.turns?.[0]?.id;
  const sel = combat.combatants.get(selId);
  const ctx = {
    exists: true,
    started: combat.started,
    roundLabel: game.i18n.format("FVEE.Table.Round", { n: combat.round }),
    rolls: rollFeed(12),
    rollsAll: combatState.rollsAll,
    moveTools: combatState.moveTools,
    turns: (combat.turns ?? []).map((c, i, all) => {
      const hp = c.actor ? hpBrief(c.actor) : null;
      // v0.71.2: stesso aspetto del tracker dei turni (anello del lato, già agito, chi viene dopo)
      const curIdx = all.findIndex(x => x.id === current?.id);
      const nextC = combat.started ? [...all.slice(curIdx + 1), ...all.slice(0, curIdx)].find(x => !x.isDefeated) : null;
      return {
        id: c.id, name: c.name, img: imageOf(c) || "icons/svg/mystery-man.svg",
        side: trackerSide(c), done: combat.started && curIdx >= 0 && i < curIdx, next: !!nextC && c.id === nextC.id,
        init: c.initiative, hasInit: Number.isFinite(c.initiative),
        current: combat.started && c.id === current?.id, selected: c.id === selId,
        hidden: c.hidden, defeated: c.isDefeated ?? c.defeated, hasToken: !!c.token?.object,
        isPC: c.actor?.type === "character", hp, ac: hp?.ac,
        eco: c.actor ? getEconomy(c) : null
      };
    }),
    sel: selectedDetail(sel)
  };
  ctx.rollsMore = Math.max(0, (ctx.rolls?.length ?? 0) - 1);   // v0.77.0: a vista solo l'ultimo tiro
  // Dopo la scheda: il bersaglio del mostro che scatena è già calcolato
  ctx.notices = noticesFor(combat);
  return ctx;
}

/**
 * I comandi del menu del token (tasto destro) che servono davvero durante il combattimento,
 * qui nella scheda: visibile/nascosto, bersaglio, elevazione, miniatura fisica, impostazioni.
 */
/** Altezza come la mostra la mappa: valore salvato (durante l'animazione Foundry scrive nel documento i valori
 *  intermedi, es. 0,38 a metà strada verso 1) e relativo alla base del livello visto (v14: Token#_getTooltipText). */
function levelBase(doc) {
  return (doc.parent === canvas.scene && Number.isFinite(canvas.level?.elevation?.base)) ? canvas.level.elevation.base : 0;
}
function storedElevation(doc) { return Number(doc._source?.elevation ?? doc.elevation) || 0; }
function shownElevation(doc) { return storedElevation(doc) - levelBase(doc); }

function tokenControls(c) {
  const doc = c.token;
  if (!game.user.isGM || !doc) return null;
  const { step, unit: stepUnit } = cellStep(doc.parent ?? canvas.scene);   // la scena del token, non quella che si guarda
  const unit = String((doc.parent ?? canvas.scene)?.grid?.units ?? "").trim();   // come la mappa: senza unità se la scena non ne ha
  return {
    hidden: !!doc.hidden,
    targeted: !!doc.object && game.user.targets.has(doc.object),
    onCanvas: !!doc.object,
    elevation: `${Math.round(shownElevation(doc) * 100) / 100} ${unit}`.trim(),
    elevStep: `${step} ${unit || stepUnit}`,
    physical: isPhysical(doc)
  };
}

/* ------------------------------ Operazioni rapide ------------------------------ */

async function changeHp(actor, { set, damage, heal, temp }) {
  const hp = actor.system.attributes?.hp;
  if (!hp) return;
  const max = Number(hp.max) || 0;
  let value = Number(hp.value) || 0;
  let t = Number(hp.temp) || 0;
  if (Number.isFinite(set)) value = Math.clamp(set, 0, max);
  if (damage > 0) {
    const fromTemp = Math.min(t, damage);
    t -= fromTemp;
    value = Math.max(0, value - (damage - fromTemp));
  }
  if (heal > 0) value = Math.min(max, value + heal);
  if (temp > 0) t = Math.max(t, temp);
  Economy.manualHp(actor);   // messo a mano: non appartiene a nessuna azione
  await actor.update({ "system.attributes.hp.value": value, "system.attributes.hp.temp": t });
}

/** Quantità scritta; se manca, il campo si illumina e chiede «quanto?» (i pulsanti restano sempre leggibili). */
const amountOf = (app) => {
  const input = app.element.querySelector("[name=hpAmount]");
  const n = Math.abs(Math.trunc(Number(input?.value) || 0));
  if (!n && input) askAmount(input);
  return n;
};
function askAmount(input) {
  input.classList.add("is-need");
  input.placeholder = game.i18n.localize("FVEE.GM.AmountNeed");
  input.focus();
  input.addEventListener("input", () => { input.classList.remove("is-need"); input.placeholder = game.i18n.localize("FVEE.GM.Amount"); }, { once: true });
}

export const COMBAT_ACTIONS = {
  /** v0.77.0: «Ultimi tiri» mostra solo l'ultimo; questo apre o chiude gli altri */
  rollsToggle() { combatState.rollsAll = !combatState.rollsAll; rerender(this); },
  /** v0.77.0: tocco sulla barra del movimento → −1 / +1 / Scatto */
  ecoMoveTools() { combatState.moveTools = !combatState.moveTools; rerender(this); },
  concRoll(event, target) { return Concentration.roll(combatantFrom(target)?.actor); },
  concEnd(event, target) { return Concentration.end(combatantFrom(target)?.actor); },
  concKeep(event, target) { return Concentration.dismiss(combatantFrom(target)?.actor); },
  /** Clic su una riga: la scelgo, la seleziono sulla mappa e porto lì la mia vista. */
  combatFocus(event, target) {
    const c = combatantFrom(target);
    if (!c) return;
    if (combatState.selected !== c.id) { combatState.filter = "all"; combatState.open = null; }
    combatState.selected = c.id;
    const t = c.token?.object;
    if (t) {
      t.control({ releaseOthers: true });
      canvas.animatePan({ x: t.center.x, y: t.center.y, duration: 300 });
    }
    rerender(this);
  },
  async hpSet(event, target) {
    const c = combatantFrom(target);
    const raw = this.element.querySelector("[name=hpAmount]")?.value;
    const v = raw === "" || raw == null ? NaN : Number(raw);
    if (!Number.isFinite(v)) { const i = this.element.querySelector("[name=hpAmount]"); if (i) askAmount(i); return; }
    if (c?.actor) await changeHp(c.actor, { set: Math.trunc(v) });
  },
  async hpDamage(event, target) { const c = combatantFrom(target); const n = amountOf(this); if (c?.actor && n) await changeHp(c.actor, { damage: n }); },
  async hpHeal(event, target) { const c = combatantFrom(target); const n = amountOf(this); if (c?.actor && n) await changeHp(c.actor, { heal: n }); },
  async hpTemp(event, target) { const c = combatantFrom(target); const n = amountOf(this); if (c?.actor && n) await changeHp(c.actor, { temp: n }); },
  async condAdd(event, target) {
    const c = combatantFrom(target);
    const id = this.element.querySelector("[name=condAdd]")?.value;
    if (c?.actor && id) await c.actor.toggleStatusEffect(id, { active: true });
  },
  async condRemove(event, target) {
    const c = combatantFrom(target);
    if (c?.actor) await removeStatus(c.actor, target.dataset.cond);
  },
  async deathMark(event, target) {
    const c = combatantFrom(target);
    const kind = target.dataset.kind; // success | failure
    const d = c?.actor?.system.attributes?.death;
    if (!d || !["success", "failure"].includes(kind)) return;
    const n = Math.clamp((Number(d[kind]) || 0) + Number(target.dataset.step || 1), 0, 3);
    await c.actor.update({ [`system.attributes.death.${kind}`]: n });
  },
  async toggleInspiration(event, target) {
    const c = combatantFrom(target);
    if (c?.actor) await c.actor.update({ "system.attributes.inspiration": !c.actor.system.attributes?.inspiration });
  },
  async exhaustion(event, target) {
    const c = combatantFrom(target);
    if (!c?.actor) return;
    const n = Math.clamp((Number(c.actor.system.attributes?.exhaustion) || 0) + Number(target.dataset.step || 1), 0, 6);
    await c.actor.update({ "system.attributes.exhaustion": n });
  },
  async tokHide(event, target) { const d = combatantFrom(target)?.token; if (d && game.user.isGM) await d.update({ hidden: !d.hidden }); },
  tokTarget(event, target) {
    const t = combatantFrom(target)?.token?.object;
    if (!t) return;
    t.setTarget(!game.user.targets.has(t), { releaseOthers: false });
  },
  async tokElev(event, target) {
    const d = combatantFrom(target)?.token;
    if (!d || !game.user.isGM) return;
    // Una casella intera della scena del token (anche senza griglia: 5 ft / 1,5 m), vedi rules/grid-step.js
    const { step } = cellStep(d.parent ?? canvas.scene);
    const base = levelBase(d);
    await d.update({ elevation: snapElevation(storedElevation(d) - base, Number(target.dataset.step) || 0, step) + base });
  },
  async tokPhysical(event, target) {
    const d = combatantFrom(target)?.token;
    if (d && game.user.isGM) await d.setFlag(MODULE_ID, "physical", !isPhysical(d));
  },
  tokConfig(event, target) { combatantFrom(target)?.token?.sheet?.render(true); },
  openSheet(event, target) { combatantFrom(target)?.actor?.sheet?.render(true); },
  ecoToggle(event, target) { return Economy.toggle(combatantFrom(target), target.dataset.key); },
  /** Clic su Azione / Bonus / Reazione / Leggendarie: per un mostro apre la lista di quel tipo, per un PG segna o libera. */
  ecoChip(event, target) {
    const c = combatantFrom(target);
    const key = target.dataset.key;
    if (c?.actor?.type !== "character" && c?.actor?.isOwner) {
      combatState.filter = combatState.filter === key ? "all" : key;
      combatState.open = null;
      return rerender(this);
    }
    if (key !== "legendary") return Economy.use(c, key);
  },
  /** ↺ sul gettone: ridà un'azione (o una leggendaria). */
  ecoRelease(event, target) {
    const c = combatantFrom(target);
    const key = target.dataset.key;
    return key === "legendary" ? Economy.legendary(c, -1) : Economy.release(c, key);
  },
  ecoExtra(event, target) { return Economy.extra(combatantFrom(target), target.dataset.key, Number(target.dataset.step) || 1); },
  ecoMode(event, target) { return Economy.setMode(combatantFrom(target), target.dataset.mode); },
  ecoStand(event, target) { return Economy.standUp(combatantFrom(target)); },
  /** Annulla una voce del registro: azione, slot, usi e messaggi tornano come prima. */
  async ecoUndo(event, target) {
    const c = combatantFrom(target);
    await Economy.undo(c, target.dataset.entry);
    if (combatState.last?.entryId === target.dataset.entry) combatState.last = null;
    rerender(this);
  },
  kitFilter(event, target) { combatState.filter = target.dataset.key; combatState.open = null; rerender(this); },
  /** Apre (o chiude) una capacità: lì si sceglie se segnarla o tirarla. */
  kitOpen(event, target) {
    const row = target.closest("[data-item-id]");
    const key = `${row.dataset.itemId}:${row.dataset.activityId}`;
    combatState.open = combatState.open === key ? null : key;
    rerender(this);
  },
  /** Azioni comuni (Scatto, Disimpegno...) e attacco di opportunità: solo da segnare. */
  async kitCommon(event, target) {
    const c = combatantFrom(target);
    if (!c) return;
    const name = target.dataset.label;
    if (target.dataset.common === "ready") {
      // «Preparare»: si sceglie quale azione (riga aperta → «Prepara»)
      combatState.readyPick = combatState.readyPick === c.id ? null : c.id;
      combatState.filter = "all";
      return rerender(this);
    }
    if (target.dataset.common === "dash") {
      await Economy.dash(c);
      await Economy.record(c, { name, key: "action", dash: true });
    } else await Economy.useAndRecord(c, { name, key: target.dataset.group === "reaction" ? "reaction" : "action" });
    combatState.last = { combatantId: c.id, name, marked: true, entryId: Economy.lastEntryId(c) };
    rerender(this);
  },

  ecoMove(event, target) { return Economy.move(combatantFrom(target), Number(target.dataset.step) || 0); },
  ecoDash(event, target) { return Economy.dash(combatantFrom(target)); },
  ecoUndoMove(event, target) { return Economy.undoMove(combatantFrom(target)); },
  ecoReset(event, target) { return Economy.reset(combatantFrom(target)); },
  ecoLegendary(event, target) { return Economy.legendary(combatantFrom(target), Number(target.dataset.step) || 0); },

  /* ---- Colonna «Cosa posso fare» (mostri) ---- */
  async kitRoll(event, target) {
    const c = combatantFrom(target);
    const row = target.closest("[data-item-id]");
    if (!c?.actor || !row || combatState.busy) return;
    combatState.busy = true;
    try {
      const rel = releasingRow(c, row);
      const res = await rollActivity(c, row.dataset.itemId, row.dataset.activityId, readTarget(this), target.dataset.mode || "normal", { key: rel ? "reaction" : null });
      combatState.last = res && !res.cancelled ? { ...res, combatantId: c.id } : null;
      if (rel && res && !res.cancelled) await releaseDone(c);
      if (res && !res.cancelled) combatState.open = null;
    } catch (err) {
      console.error("dnd-foundryvtt-ee | kitRoll", err);
      ui.notifications.error(L("FVEE.Monster.RollError"));
    } finally { combatState.busy = false; }
    rerender(this);
  },
  async kitMark(event, target) {
    const c = combatantFrom(target);
    const row = target.closest("[data-item-id]");
    if (!c?.actor || !row) return;
    try {
      const rel = releasingRow(c, row);
      const res = await markOnly(c, row.dataset.itemId, row.dataset.activityId, { key: rel ? "reaction" : null });
      combatState.last = res ? { ...res, combatantId: c.id } : null;
      if (rel && res) await releaseDone(c);
      combatState.open = null;
    } catch (err) {
      console.error("dnd-foundryvtt-ee | kitMark", err);
      ui.notifications.error(L("FVEE.Monster.RollError"));
    }
    rerender(this);
  },
  /** Ricarica: tira adesso (in segreto) per questa capacità. */
  async kitRecharge(event, target) {
    const c = combatantFrom(target);
    const uuid = target.closest("[data-recharge]")?.dataset.recharge;
    if (!c?.actor || !uuid) return;
    await rollRecharges(c.actor, { only: uuid });
    rerender(this);
  },
  /** Ricarica col dado vero: «Ricaricata» rimette gli usi senza tirare. */
  async kitRecharged(event, target) {
    const c = combatantFrom(target);
    const uuid = target.closest("[data-recharge]")?.dataset.recharge;
    if (!c?.actor || !uuid) return;
    await markRecharged(c.actor, uuid);
    rerender(this);
  },
  /** «Prepara»: spende l'Azione e tiene pronta questa azione fino al prossimo turno. */
  async kitPrepare(event, target) {
    const c = combatantFrom(target);
    const row = target.closest("[data-item-id]");
    const item = c?.actor?.items.get(row?.dataset.itemId);
    if (!item) return;
    const act = item.system.activities?.get(row.dataset.activityId) ?? null;
    // Incantesimo: si lancia subito trattenuto (slot scelto nella finestra di dnd5e, concentrazione)
    let spell = null;
    if (item.type === "spell") {
      try { spell = await holdSpell(c.actor, item, act); }
      catch (err) { console.error("dnd-foundryvtt-ee | incantesimo trattenuto", err); ui.notifications.error(L("FVEE.Ready.SpellError")); }
      if (!spell) return rerender(this);
    }
    if (await prepareReady(c, item, act, spell)) {
      combatState.readyPick = null; combatState.open = null;
      combatState.last = { combatantId: c.id, name: game.i18n.format("FVEE.Ready.Prepared", { name: item.name }), marked: true, entryId: Economy.lastEntryId(c) };
    }
    rerender(this);
  },
  readyPickCancel() { combatState.readyPick = null; rerender(this); },
  /** Avvisi → «Scatena»: apre l'azione preparata nel kit; tirarla o segnarla usa la Reazione. */
  async readyRelease(event, target) {
    const c = game.combats.active?.combatants.get(target.closest("[data-ready-id]")?.dataset.readyId);
    const r = getReady(c);
    if (!r) return;
    if (!canRelease(c)) return ui.notifications.warn(L("FVEE.Ready.NoReaction"));
    // Personaggio: tira il giocatore dalla sua scheda (o il Master segna, dadi veri)
    if (c.actor?.type === "character") { await markReleasing(c, true); return rerender(this); }
    if (combatState.selected !== c.id) combatState.target = null;   // bersaglio ricalcolato per QUESTO mostro
    combatState.selected = c.id; combatState.filter = "all";
    combatState.open = `${r.itemId}:${r.activityId}`;
    combatState.release = { combatantId: c.id, itemId: r.itemId, activityId: r.activityId, name: r.name };
    await rerender(this);
    // Porta la vista sulla riga da tirare, con il focus sul pulsante principale
    // Tira / Segna soltanto sono nell'avviso stesso: il focus va lì (la riga resta aperta anche nella colonna)
    const note = this.element?.querySelector(".fvee-gm-notice.is-ready[data-item-id]");
    const btn = note?.querySelector("[data-action=kitRoll]") ?? note?.querySelector("[data-action=kitMark]");
    note?.scrollIntoView({ block: "nearest" });
    btn?.focus({ preventScroll: true });
  },
  /** «Lascia»: l'azione preparata non si usa più. */
  async readyDrop(event, target) {
    const c = game.combats.active?.combatants.get(target.closest("[data-ready-id]")?.dataset.readyId) ?? combatantFrom(target);
    if (!c) return;
    await clearReady(c);
    if (combatState.release?.combatantId === c.id) combatState.release = null;
    rerender(this);
  },
  async releaseCancel(event, target) {
    const c = game.combats.active?.combatants.get(target?.closest?.("[data-ready-id]")?.dataset.readyId);
    if (c && getReady(c)?.releasing) await markReleasing(c, false);
    combatState.release = null; combatState.open = null; rerender(this);
  },
  /** Effetto scaduto: «Togli» lo cancella, «Tieni» lo lascia attivo senza durata. */
  async effExpiredRemove(event, target) {
    const uuid = target.closest("[data-effect]")?.dataset.effect;
    if (uuid) await removeExpired(uuid);
    rerender(this);
  },
  /** Copertura: «Nessuna · ½ · ¾ · Totale» sul combattente scelto o sul bersaglio del mostro. */
  async coverSet(event, target) {
    const c = combatantFrom(target);
    if (c?.actor) await setCover(c.actor, target.dataset.cover || "");
  },
  coverNewsOk(event, target) {
    dismissNews(target.closest("[data-cover-news]")?.dataset.coverNews);
    rerender(this);
  },
  async effExpiredKeep(event, target) {
    const uuid = target.closest("[data-effect]")?.dataset.effect;
    if (uuid) await keepExpired(uuid);
    rerender(this);
  },
  /** Resistenza leggendaria sul TS fallito: «Usa» (dnd5e: scala 1, il tiro diventa riuscito) o «No». */
  async legresUse(event, target) {
    const id = target.closest("[data-message-id]")?.dataset.messageId;
    if (id && await useResist(id)) ui.notifications.info(L("FVEE.LegRes.Used"));
    rerender(this);
  },
  async legresNo(event, target) {
    const id = target.closest("[data-message-id]")?.dataset.messageId;
    if (id) await skipResist(id);
    rerender(this);
  },
  /** v0.80.6: rombo delle leggendarie: pieno = usa, vuoto = rimetti */
  legPip(event, target) { return Economy.legendary(combatantFrom(target), target.dataset.used === "1" ? -1 : 1); },
  /** v0.80.6: esagono di uno slot: pieno = usa lo slot, vuoto = rimettilo */
  async slotPip(event, target) {
    const actor = combatantFrom(target)?.actor;
    const key = target.dataset.key;
    const s = actor?.system?.spells?.[key];
    if (!actor?.isOwner || !s) return;
    const max = Number(s.max) || 0;
    const value = Math.clamp((Number(s.value) || 0) + (target.dataset.used === "1" ? 1 : -1), 0, max);
    if (value !== Number(s.value)) await actor.update({ [`system.spells.${key}.value`]: value });
    rerender(this);
  },
  /** Contatore a mano (dado vero): data-delta 1 = usata, -1 = rimessa. */
  async legresSpend(event, target) {
    const c = combatantFrom(target);
    if (c?.actor) await spendManual(c.actor, Number(target.dataset.delta) || 0);
    rerender(this);
  },
  /** Tendina del bersaglio cambiata: la scelta resta, e il ridisegno mostra subito avvisi (alleato) e distanza giusti. */
  kitTarget(event, target) {
    const before = combatState.target;
    readTarget(this);
    if (combatState.target !== before) rerender(this);
  },
  async kitDamage(event, target) {
    const c = combatantFrom(target);
    const last = combatState.last;
    if (!c?.actor || !last || last.combatantId !== c.id) return;
    last.damage = await rollDamageFor(c, last);
    rerender(this);
  },
  async kitApply(event, target) {
    const last = combatState.last;
    const t = game.combats.active?.combatants.get(last?.targetId);
    if (!t?.actor || !last?.damage) return;
    await applyDamageTo(t.actor, last.damage, target.dataset.half === "1",
      last.entryId ? { combatantId: last.combatantId, entryId: last.entryId } : null);
    last.applied = true;
    rerender(this);
  },
  kitClear() { combatState.last = null; rerender(this); },
  /** Area: chi è dentro, a mano. */
  kitAreaToggle(event, target) {
    const last = combatState.last;
    if (!last?.area) return;
    const id = target.dataset.id;
    last.areaIds = last.areaIds.includes(id) ? last.areaIds.filter(x => x !== id) : [...last.areaIds, id];
    rerender(this);
  },
  /** Area: piazza la sagoma sulla mappa (lo schermo si abbassa e torna su) e prende chi c'è dentro. */
  async kitAreaPlace(event, target) {
    const c = combatantFrom(target);
    const last = combatState.last;
    if (!c || !last?.area) return;
    const screen = this.constructor;
    screen.toggle?.(false);
    ui.notifications.info(L("FVEE.Area.PlaceHint"));
    try {
      const res = await placeArea(c, last);
      if (res) {
        last.areaIds = res.ids;
        // La sagoma fa parte dell'azione: «Annulla» la toglie
        if (last.entryId) await Economy.addTemplates(c, last.entryId, res.templateUuids);
      }
    } finally { await screen.toggle?.(true); }
    rerender(this);
  },
  /** Area: danno a uno (intero, metà se ha superato il tiro salvezza, niente). */
  async kitAreaApply(event, target) {
    const last = combatState.last;
    const t = game.combats.active?.combatants.get(target.dataset.id);
    if (!t?.actor || !last?.damage) return;
    const how = target.dataset.how;
    if (how !== "none") await applyDamageTo(t.actor, last.damage, how === "half",
      last.entryId ? { combatantId: last.combatantId, entryId: last.entryId } : null);
    last.areaDone = { ...last.areaDone, [t.id]: how };
    rerender(this);
  }
};

/** Il combattimento va ridisegnato quando cambia un attore in lotta. */
export function isCombatActor(doc) {
  const actor = doc?.documentName === "Actor" ? doc : (doc?.parent?.documentName === "Actor" ? doc.parent : doc?.actor);
  const combat = game.combats?.active;
  if (!combat || !actor) return false;
  return combat.combatants.some(c => c.actor === actor || c.actorId === actor.id);
}
