/**
 * Economia del turno (Il Mind Flayer) — stile Baldur's Gate 3.
 * Regole 5e 2024: Azione, Azione bonus, movimento e Reazione si recuperano all'inizio del PROPRIO turno.
 * Stato: flag del Combatant (flags.dnd-foundryvtt-ee.economy), MAI sui dati dell'attore (decisione "B ibrida").
 *   used  {action, bonus, reaction}: quante ne ha usate nel turno
 *   extra {action, bonus, reaction}: quante in più ne ha in questo turno (Azione impetuosa, Velocità...)
 *   move: costo di movimento speso (unità della scena); mode: tipo di movimento in uso; dash: Scatto
 *   log: ultime azioni del turno, annullabili (consumi di dnd5e compresi)
 * Azioni leggendarie: campo di dnd5e system.resources.legact {max, spent}; dnd5e le consuma e le azzera da solo.
 * Scrive solo il Master (i giocatori vedono, in sola lettura, nella loro scheda).
 *
 * Movimento automatico: hook "moveToken" (Foundry v14). movement.passed.cost contiene già i costi doppi
 * calcolati da Foundry e dnd5e (terreno difficile, strisciare, scalare/nuotare senza velocità apposita).
 * Il tipo è l'azione dell'ultimo waypoint (walk, fly, swim, climb, burrow, crawl, jump): regola 2024, cambiando
 * tipo si sottrae quanto già percorso dalla velocità del nuovo tipo. Le pedine fisiche restano a mano.
 *
 * Uso automatico: il messaggio "usage" di dnd5e (flags.dnd5e.{activity,item}, system.deltas) dice cosa è stato
 * usato e cosa ha consumato: il Master attivo segna l'azione e la mette nel registro per poterla annullare.
 */
import { MODULE_ID } from "../constants.js";
import { isPhysical } from "../table/table-minis.js";

const FLAG = "economy";
const LOG_MAX = 12;

/** Forme stile BG3 (le stesse della scheda): cerchio = Azione, triangolo = Bonus, rombo = Reazione. */
export const ECONOMY_SHAPES = {
  action: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z",
  bonus: "M12 3l10 18H2z",
  reaction: "M12 2l10 10-10 10L2 12z"
};
export const ECONOMY_KEYS = ["action", "bonus", "reaction"];
const LABEL = { action: "FVEE.Economy.Action", bonus: "FVEE.Economy.Bonus", reaction: "FVEE.Economy.Reaction" };

/** Tipi di movimento di dnd5e con una velocità propria; gli altri (crawl, jump) usano quella a piedi. */
export const MOVE_MODES = ["walk", "fly", "swim", "climb", "burrow"];
const MODE_ICON = { walk: "fa-person-walking", fly: "fa-dove", swim: "fa-person-swimming", climb: "fa-person-hiking", burrow: "fa-mound" };

/** Passo del movimento: una casella. */
export function moveStep() {
  return canvas.scene?.grid?.distance || 1.5;
}

/** Stato salvato, anche nel vecchio formato (booleani della v0.20–0.23). */
function read(combatant) {
  const raw = combatant?.getFlag(MODULE_ID, FLAG) ?? {};
  const used = {};
  for (const k of ECONOMY_KEYS) used[k] = Number(raw.used?.[k] ?? (raw[k] === true ? 1 : 0)) || 0;
  const extra = {};
  for (const k of ECONOMY_KEYS) extra[k] = Number(raw.extra?.[k]) || 0;
  return { used, extra, move: Number(raw.move) || 0, mode: raw.mode || "walk", dash: !!raw.dash, atk: Number(raw.atk) || 0, log: Array.isArray(raw.log) ? raw.log : [],
    moves: Array.isArray(raw.moves) ? raw.moves : [] };
}

const EMPTY = () => ({ used: { action: 0, bonus: 0, reaction: 0 }, extra: { action: 0, bonus: 0, reaction: 0 }, move: 0, mode: "walk", dash: false, atk: 0, log: [], moves: [] });

/* ---------------- v0.66.0: Attacco extra ----------------
 * Regola 5e: l'azione di Attacco con Attacco extra permette più attacchi con arma. Il primo attacco spende l'Azione,
 * i successivi (fino al numero concesso) fanno parte della stessa Azione e non ne spendono un'altra.
 * Lo stato «atk» conta gli attacchi già fatti nell'Azione di Attacco in corso (si azzera a inizio turno). */
const EXTRA_ATTACK_IDS = { "extra-attack": 1, "attacco-extra": 1, "two-extra-attacks": 2, "three-extra-attacks": 3 };

/** Attacchi per ogni Azione di Attacco: 1 + Attacco extra (identificatore di dnd5e, o nome «Extra Attack (2)»). */
export function attacksPerAction(actor) {
  let extra = 0;
  for (const i of actor?.items ?? []) {
    if (i.type !== "feat") continue;
    let n = EXTRA_ATTACK_IDS[i.identifier ?? i.system?.identifier ?? ""] ?? 0;
    if (!n) {
      const m = /^(?:extra attack|attacco extra)\b(?:\s*\((\d)\))?/i.exec(String(i.name ?? "").trim());
      if (m) n = m[1] ? Number(m[1]) : 1;
    }
    extra = Math.max(extra, n);
  }
  return 1 + Math.min(extra, 3);
}

/** Attacco con arma che usa l'Azione: è quello che Attacco extra moltiplica (non gli incantesimi). */
export function isAttackAction(item, activity) {
  return !!item && item.type === "weapon" && activity?.type === "attack" && activity?.activation?.type === "action";
}

/** Attacchi rimasti nell'Azione di Attacco in corso: {per, done, left}. left > 0 = il prossimo attacco con arma è gratis. */
export function attackChain(actor, combat = game.combats?.active) {
  const c = combatantOf(actor, combat);
  if (!c) return null;
  const per = attacksPerAction(c.actor ?? actor);
  const done = read(c).atk;
  return { per, done, left: done > 0 ? Math.max(0, per - done) : 0 };
}

/** Velocità per un tipo di movimento (le azioni senza velocità propria ripiegano su quella a piedi). */
function speedFor(actor, mode) {
  const m = actor?.system?.attributes?.movement ?? {};
  const own = Number(m[mode]) || 0;
  return own || Number(m.walk) || 0;
}

/** Il combattente di un attore nel combattimento attivo (anche token non collegati). */
export function combatantOf(actor, combat = game.combats?.active) {
  if (!actor || !combat) return null;
  return combat.combatants.find(x => x.actor && (x.actor === actor || x.actor.uuid === actor.uuid)) ?? null;
}

/**
 * Perché questa capacità ora non si può usare (chiave di traduzione) o null.
 * Regole 5e: Azione e Azione bonus solo nel proprio turno; ognuna (e la Reazione) finché ne resta una.
 * Più azioni (Azione impetuosa, Velocità…) = gettoni in più: si blocca solo quando sono finite tutte.
 */
export function blockReason(actor, type, combat = game.combats?.active, activity = null) {
  if (!ECONOMY_KEYS.includes(type) || !combat?.started) return null;
  const c = combatantOf(actor, combat);
  if (!c) return null;
  const slot = getEconomy(c)?.[type];
  // Attacco extra: l'attacco con arma dopo il primo fa parte della stessa Azione di Attacco
  const freeAttack = type === "action" && activity && isAttackAction(activity.item, activity) && (attackChain(actor, combat)?.left ?? 0) > 0;
  if (slot && slot.left <= 0 && !freeAttack) return `FVEE.Economy.BlockUsed.${type}`;
  if (type !== "reaction" && combat.combatant?.id !== c.id) return "FVEE.Economy.BlockNotTurn";
  return null;
}

/** Capacità che danno un'azione in più in questo turno: Item5e#identifier (campo, oppure il nome in forma di identificatore). */
const EXTRA_ACTION_IDS = new Set(["action-surge", "azione-impetuosa"]);

/**
 * Movimento finito = il token non va oltre (hook preMoveToken, sul client di chi trascina).
 * Solo il token di turno, solo token sulla mappa (le pedine fisiche si segnano a mano).
 * Non blocca: annullamenti, incolla, spostamenti istantanei (teletrasporto, «displace»).
 * Il Master supera il limite con «Movimento senza vincoli» di Foundry (core.unconstrainedMovement).
 */
function moveGuard(doc, movement, options) {
  const combat = game.combats?.active;
  const c = combat?.started ? combat.combatant : null;
  if (!c || c.tokenId !== doc.id || c.sceneId !== doc.parent?.id || isPhysical(doc)) return;
  if (["undo", "paste", "config"].includes(movement?.method)) return;
  if (game.user.isGM && game.settings.get("core", "unconstrainedMovement")) return;
  const all = [...(movement?.passed?.waypoints ?? []), ...(movement?.pending?.waypoints ?? [])];
  if (!all.some(w => w.action !== "displace" && !CONFIG.Token?.movement?.actions?.[w.action]?.teleport)) return;
  const cost = (Number(movement?.passed?.cost) || 0) + (Number(movement?.pending?.cost) || 0);
  if (!Number.isFinite(cost) || cost <= 0) return;
  const s = read(c);
  const mode = MOVE_MODES.includes(all.at(-1)?.action) ? all.at(-1).action : (MOVE_MODES.includes(s.mode) ? s.mode : "walk");
  const left = speedFor(c.actor, mode) * (s.dash ? 2 : 1) - s.move;
  if (cost <= left + 0.01) return;
  const unit = c.actor?.system?.attributes?.movement?.units || doc.parent?.grid?.units || "ft";
  // Movimento quasi finito: si va avanti lungo lo stesso percorso finché basta, poi ci si ferma lì
  const stop = left > 0.01 ? truncatePath(doc, movement.origin ?? doc._source, all, left) : null;
  if (stop?.length) {
    ui.notifications.info(game.i18n.format("FVEE.Economy.MoveTruncated", { left: nice(left, unit), unit }));
    // Dopo il rifiuto di questo spostamento (stesso ciclo) parte quello accorciato
    setTimeout(() => doc.move(stop, { constrainOptions: movement.constrainOptions }).catch(e => console.warn("FVEE | move", e)), 0);
  } else {
    ui.notifications.warn(game.i18n.format("FVEE.Economy.MoveBlocked", {
      left: nice(Math.max(0, left), unit), cost: nice(cost, unit), unit }));
  }
  return false;
}

/**
 * Il punto più lontano lungo il percorso (origine → tappe) che costa al massimo `budget`.
 * Ricerca binaria sulla lunghezza del percorso, misurando con TokenDocument#measureMovementPath;
 * su una scena con griglia il punto si aggancia alla casella (getSnappedPosition) senza superare il budget.
 * Restituisce le tappe da dare a TokenDocument#move (quelle intere già fatte + il punto finale), o null.
 */
export function truncatePath(doc, origin, waypoints, budget) {
  const pts = [origin, ...waypoints].map(w => ({ ...w, x: Number(w.x), y: Number(w.y), elevation: Number(w.elevation ?? origin.elevation ?? 0) }));
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y, (pts[i].elevation - pts[i - 1].elevation) * ((doc.parent?.grid?.size || 100) / (doc.parent?.grid?.distance || 5)));
    segs.push({ a: pts[i - 1], b: pts[i], from: total, len, i });
    total += len;
  }
  if (!(total > 0)) return null;
  const gridless = doc.parent?.grid?.isGridless ?? (doc.parent?.grid?.type === (globalThis.CONST?.GRID_TYPES?.GRIDLESS ?? 0));
  const at = d => {
    const sg = segs.find(s => d <= s.from + s.len) ?? segs.at(-1);
    const t = sg.len ? Math.min(1, Math.max(0, (d - sg.from) / sg.len)) : 1;
    let p = { x: sg.a.x + (sg.b.x - sg.a.x) * t, y: sg.a.y + (sg.b.y - sg.a.y) * t,
      elevation: Math.round((sg.a.elevation + (sg.b.elevation - sg.a.elevation) * t) * 100) / 100, action: sg.b.action };
    if (!gridless && doc.getSnappedPosition) { const s = doc.getSnappedPosition(p); p = { ...p, x: s.x, y: s.y }; }
    p.x = Math.round(p.x); p.y = Math.round(p.y);   // si misura proprio la posizione che verrà inviata
    const path = [...pts.slice(1, sg.i), p];
    return { path, cost: Number(doc.measureMovementPath([origin, ...path]).cost) };
  };
  let lo = 0, hi = total, best = null;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    const r = at(mid);
    if (r.cost <= budget + 1e-6) { best = r; lo = mid; } else hi = mid;
  }
  if (!best) return null;
  const end = best.path.at(-1);
  if (Math.hypot(end.x - origin.x, end.y - origin.y) < 1 && Math.abs(end.elevation - (origin.elevation ?? 0)) < 0.01) return null;
  return best.path.map(w => ({ x: Math.round(w.x), y: Math.round(w.y), elevation: w.elevation, action: w.action }));
  // (le tappe intere precedenti sono quelle originali, già sul percorso approvato)
}

/** Misura da mostrare: intera in piedi, un decimale in metri. */
const nice = (v, unit) => (/^m/i.test(String(unit ?? "")) ? Math.round(Number(v) * 10) / 10 : Math.round(Number(v)));

/** Stato leggibile per l'interfaccia. */
export function getEconomy(combatant) {
  if (!combatant) return null;
  const s = read(combatant);
  const actor = combatant.actor;
  const mv = actor?.system?.attributes?.movement ?? {};
  const unit = mv.units || canvas.scene?.grid?.units || "m";
  const mode = MOVE_MODES.includes(s.mode) ? s.mode : "walk";
  const speed = speedFor(actor, mode);
  const moveMax = speed * (s.dash ? 2 : 1);
  const moveLeft = Math.max(0, Math.round((moveMax - s.move) * 100) / 100);
  const leg = actor?.system?.resources?.legact;
  const legMax = Number(leg?.max) || 0;
  const legSpent = Math.clamp(Number(leg?.spent) || 0, 0, legMax);
  const slots = ECONOMY_KEYS.map(k => {
    const max = 1 + s.extra[k];
    const used = Math.min(s.used[k], max);
    return { key: k, shape: ECONOMY_SHAPES[k], label: LABEL[k], max, usedCount: used, left: max - used,
      used: used >= max, some: used > 0, multi: max > 1,
      pips: max > 1 ? Array.from({ length: max }, (_, i) => ({ used: i < used })) : null };
  });
  const byKey = Object.fromEntries(slots.map(x => [x.key, x]));
  return {
    slots,
    action: byKey.action, bonus: byKey.bonus, reaction: byKey.reaction,
    move: {
      // Senza griglia Foundry misura anche frazioni (24,08 ft): a schermo numeri tondi (metri: un decimale)
      used: nice(s.move, unit), max: moveMax, left: nice(moveLeft, unit), unit, mode, dash: s.dash,
      pct: moveMax ? Math.round((moveLeft / moveMax) * 100) : 0,
      auto: !!combatant.token && !isPhysical(combatant.token),
      // Ultimo spostamento registrato (token sulla mappa): si può annullare
      canUndo: !!combatant.token && !isPhysical(combatant.token) && s.moves.length > 0,
      lastMove: s.moves.length ? nice(s.moves.at(-1).cost, unit) : 0,
      modes: MOVE_MODES.filter(k => Number(mv[k]) > 0).map(k => ({
        key: k, icon: MODE_ICON[k], speed: Number(mv[k]), active: k === mode, label: `FVEE.Economy.Mode.${k}`,
        // Un solo percorso per turno (regola 5e): quanto resta se si passa a questo tipo
        left: Math.max(0, nice(Number(mv[k]) * (s.dash ? 2 : 1) - s.move, unit))
      })),
      multiMode: MOVE_MODES.filter(k => Number(mv[k]) > 0).length > 1,
      prone: !!actor?.statuses?.has?.("prone")
    },
    attacks: (() => { const per = attacksPerAction(actor); return per > 1 ? { per, done: s.atk, left: s.atk > 0 ? Math.max(0, per - s.atk) : 0 } : null; })(),
    legendary: legMax ? { max: legMax, spent: legSpent, left: legMax - legSpent, pips: Array.from({ length: legMax }, (_, i) => ({ used: i < legSpent })) } : null,
    log: s.log.slice().reverse()
  };
}

const canWrite = () => game.user.isGM;

/** Usi annullati dal giocatore prima che il Master li registrasse. */
const pendingCancel = new Set();
/** Uso mai avvenuto: consumi ridati e messaggio tolto (senza toccare il registro). */
async function dropUsage(message) {
  const f = message?.flags?.dnd5e;
  const actor = f?.item?.uuid ? fromUuidSync(f.item.uuid, { strict: false })?.actor : null;
  restoring++;
  try {
    if (actor) await revertDeltas(actor, message.system?.deltas?.toObject?.() ?? message.system?.deltas ?? null);
    if (game.messages?.get(message.id)) await message.delete();
  } finally { restoring--; }
}

const CANCEL_QUERY = `${MODULE_ID}.cancelUse`;
/** Attività che dopo l'uso aprono subito la finestra dei dadi (dnd5e: _triggerSubsequentActions). */
const AUTO_ROLL = new Set(["attack", "damage", "heal"]);

/**
 * Sul client di chi usa: in combattimento il tiro che segue l'uso lo facciamo partire noi (come dnd5e) per sapere
 * se la finestra dei dadi viene chiusa. Chiusa senza tirare = uso annullato (azione ridata).
 */
async function rollOrCancel(activity, usageConfig, results) {
  const message = results.message;
  try {
    const deltas = message.system?.deltas ?? null;
    const consumed = activity.createConsumedFlag?.(activity.actor ?? activity.item?.actor, deltas);
    if (consumed) activity.item.updateSource({ "flags.dnd5e.consumed": consumed });
  } catch (e) { console.warn("FVEE | consumo", e); }
  const msgCfg = { data: { "flags.dnd5e.originatingMessage": message.id } };
  let rolls;
  try {
    rolls = activity.type === "attack" ? await activity.rollAttack({ event: usageConfig.event }, {}, msgCfg)
      : await activity.rollDamage({ event: usageConfig.event }, {}, msgCfg);
  } catch (e) { console.warn("FVEE | tiro dopo l'uso", e); return; }
  if (rolls) return;
  const ok = game.user.isGM ? await Economy.cancelUse(message.id)
    : game.users.activeGM ? await game.users.activeGM.query(CANCEL_QUERY, { messageId: message.id, userId: game.user.id }, { timeout: 10000 }).catch(() => false)
    : false;
  if (!ok && !game.users.activeGM) await dropUsage(message);   // nessun Master: niente registro, si ridanno i consumi
  ui.notifications.info(game.i18n.format("FVEE.Economy.UseCancelled", { name: activity.item?.name ?? "" }));
}

async function write(combatant, s) {
  if (!canWrite() || !combatant) return;
  await combatant.setFlag(MODULE_ID, FLAG, s);
}

async function change(combatant, fn) {
  if (!canWrite() || !combatant) return;
  const s = read(combatant);
  fn(s);
  return write(combatant, s);
}

/** Annulla i consumi registrati da dnd5e (system.deltas del messaggio di uso). */
async function revertDeltas(actor, deltas) {
  if (!actor || !deltas) return;
  const aUpd = {};
  for (const { keyPath, delta } of deltas.actor ?? []) {
    const cur = Number(foundry.utils.getProperty(actor, keyPath));
    if (Number.isFinite(cur)) aUpd[keyPath] = cur - delta;
  }
  if (!foundry.utils.isEmpty(aUpd)) await actor.update(aUpd);
  for (const [id, list] of Object.entries(deltas.item ?? {})) {
    const item = actor.items.get(id);
    if (!item) continue;
    const iUpd = {};
    for (const { keyPath, delta } of list) {
      let cur;
      if (keyPath.startsWith("system.activities.")) {
        const [aid, ...kp] = keyPath.slice(18).split(".");
        cur = Number(foundry.utils.getProperty(item.system.activities?.get(aid) ?? {}, kp.join(".")));
      } else cur = Number(foundry.utils.getProperty(item, keyPath));
      if (Number.isFinite(cur)) iUpd[keyPath] = cur - delta;
    }
    if (!foundry.utils.isEmpty(iUpd)) await item.update(iUpd);
  }
  // Come Activity#refund di dnd5e: oggetti consumati fino a sparire (ultima pozione, ultima freccia) tornano uguali,
  // quelli creati dall'uso vengono tolti
  const gone = (deltas.deleted ?? []).filter(d => d?._id && !actor.items.get(d._id));
  if (gone.length) await actor.createEmbeddedDocuments("Item", gone, { keepId: true });
  const made = (deltas.created ?? []).map(d => (typeof d === "string" ? d : d?._id)).filter(id => id && actor.items.get(id));
  if (made.length) await actor.deleteEmbeddedDocuments("Item", made);
}

/* ---------- Conseguenze sugli altri: PF tolti o dati, effetti applicati (per «Annulla») ---------- */

/** Finestra in cui un danno o un effetto si collega all'ultima azione registrata. */
const LINK_MS = 3 * 60 * 1000;
let restoring = 0;                     // durante un annullamento non si registra nulla
const recentEffects = [];              // effetti appena creati (la concentrazione nasce prima del messaggio d'uso)

/** L'ultima voce registrata in tutto il combattimento (anche la reazione di un altro). */
function latestEntry(combat = game.combats?.active) {
  let best = null;
  for (const c of combat?.turns ?? []) {
    const e = read(c).log.at(-1);
    if (e && (!best || e.at > best.e.at)) best = { c, e };
  }
  return best && Date.now() - best.e.at < LINK_MS ? best : null;
}

function attach(c, entryId, fn) {
  return change(c, s => { const e = s.log.find(x => x.id === entryId); if (e) fn(e); });
}

const originMatches = (effect, itemUuid) => !!itemUuid && typeof effect?.origin === "string" && effect.origin.startsWith(itemUuid);

/** La voce a cui appartiene un messaggio (l'uso stesso o un tiro nato da quell'uso). */
function entryOfMessage(message, combat = game.combats?.active) {
  const ids = new Set([message?.id, message?.flags?.dnd5e?.originatingMessage].filter(Boolean));
  if (!ids.size) return null;
  for (const c of combat?.turns ?? []) {
    const e = read(c).log.findLast(x => (x.messageIds ?? []).some(id => ids.has(id)));
    if (e) return { c, e };
  }
  return null;
}

/** Danno in arrivo (dnd5e.preApplyDamage): da dove viene? Il messaggio del danno o la voce del kit. */
const pendingSource = new Map();       // actor.uuid → { c, e } | "none" (vale per il prossimo cambio di PF, pochi secondi)
function setSource(uuid, src) {
  pendingSource.set(uuid, src);
  setTimeout(() => { if (pendingSource.get(uuid) === src) pendingSource.delete(uuid); }, 5000);
}
function onPreApplyDamage(actor, amount, updates, options) {
  if (restoring || !game.combats?.active?.started) return;
  let src = null;
  if (options?.fveeEntry) {
    const c = game.combats.active.combatants.get(options.fveeEntry.combatantId);
    const e = c && read(c).log.find(x => x.id === options.fveeEntry.entryId);
    if (e) src = { c, e };
  } else {
    const msg = options?.originatingMessage ?? options?.origin;
    if (msg) src = entryOfMessage(typeof msg === "string" ? game.messages?.get(msg) : msg) ?? "none";
  }
  if (src) setSource(actor.uuid, src);
}

/** PF cambiati (hook dnd5e.damageActor / healActor: changes.hp = nuovo − vecchio) → sulla voce che li ha causati. */
function onHpChange(actor, changes) {
  const src = pendingSource.get(actor.uuid);
  pendingSource.delete(actor.uuid);
  if (restoring || !game.users.activeGM?.isSelf || !game.combats?.active?.started) return;
  // Danno da un tiro che non è di nessuna azione registrata: non si attacca a caso all'ultima
  if (src === "none") return;
  const hit = src ?? latestEntry();
  if (!hit) return;
  const hp = Number(changes?.hp) || 0, temp = Number(changes?.temp) || 0;
  if (!hp && !temp) return;
  return attach(hit.c, hit.e.id, e => {
    e.hits ??= [];
    const prev = e.hits.find(h => h.uuid === actor.uuid);
    if (prev) { prev.hp += hp; prev.temp += temp; } else e.hits.push({ uuid: actor.uuid, name: actor.name, hp, temp });
  });
}

/** v14: le sagome sono Regioni (flags.core.MeasuredTemplate); un vecchio uuid «MeasuredTemplate» punta alla stessa Regione. */
export const regionUuid = uuid => String(uuid ?? "").replace(".MeasuredTemplate.", ".Region.");
const recentTemplates = [];            // sagome piazzate prima che la voce esista
/** Sagoma d'area nata da un oggetto (flags.dnd5e.item) → sulla voce di quell'oggetto. */
function onRegionCreated(region) {
  if (restoring || !game.users.activeGM?.isSelf || !game.combats?.active?.started) return;
  if (!region?.getFlag?.("core", "MeasuredTemplate")) return;
  const itemUuid = region.getFlag("dnd5e", "item");
  if (!itemUuid) return;
  const hit = latestEntry();
  if (hit && hit.e.itemUuid === itemUuid && Date.now() - hit.e.at < 60000) {
    return attach(hit.c, hit.e.id, e => { e.templates = [...new Set([...(e.templates ?? []), region.uuid])]; });
  }
  recentTemplates.push({ at: Date.now(), uuid: region.uuid, itemUuid });
  while (recentTemplates.length > 10 || (recentTemplates[0] && Date.now() - recentTemplates[0].at > 30000)) recentTemplates.shift();
}

/**
 * Munizioni e armi da lancio: dnd5e le scala al TIRO PER COLPIRE (AttackActivity#rollAttack), non nell'uso,
 * e lo scrive sul messaggio d'attacco: flags.dnd5e.roll.ammunition (id), roll.attackMode ("thrown…"),
 * roll.ammunitionData (copia se l'ultima è sparita). Qui si ridà 1 per ogni attacco annullato.
 */
async function refundAttackAmmo(actor, message) {
  const r = message?.flags?.dnd5e?.roll;
  if (!actor || r?.type !== "attack") return;
  let id = r.ammunition || null;
  if (!id && String(r.attackMode ?? "").startsWith("thrown")) {
    const uuid = message.flags.dnd5e.item?.uuid;
    id = message.flags.dnd5e.item?.id ?? (uuid ? uuid.split(".").pop() : null);
  }
  if (!id) return;
  const item = actor.items.get(id);
  if (item) {
    if (item.system?.properties?.has?.("ret")) return;      // ritorna da sola: dnd5e non l'ha scalata
    return item.update({ "system.quantity": (Number(item.system.quantity) || 0) + 1 });
  }
  const data = r.ammunitionData;
  if (data) return actor.createEmbeddedDocuments("Item", [{ ...data, system: { ...data.system, quantity: 1 } }], { keepId: true });
}

/** Effetto nato da quell'oggetto (origin) → sulla voce; se la voce non c'è ancora, aspetta un momento. */
function onEffectCreated(effect) {
  if (restoring || !game.users.activeGM?.isSelf || !game.combats?.active?.started) return;
  if (effect?.parent?.documentName !== "Actor") return;
  const hit = latestEntry();
  if (hit && originMatches(effect, hit.e.itemUuid) && Date.now() - hit.e.at < 60000) {
    return attach(hit.c, hit.e.id, e => { e.effects = [...(e.effects ?? []), { uuid: effect.uuid, name: effect.name, on: effect.parent.name }]; });
  }
  recentEffects.push({ at: Date.now(), uuid: effect.uuid, name: effect.name, on: effect.parent.name, origin: effect.origin });
  while (recentEffects.length > 20 || (recentEffects[0] && Date.now() - recentEffects[0].at > 15000)) recentEffects.shift();
}

export const Economy = {
  /** Usa una Azione / Bonus / Reazione (fino al massimo del turno). */
  use(combatant, key) {
    if (!ECONOMY_KEYS.includes(key)) return;
    return change(combatant, s => { s.used[key] = Math.min(s.used[key] + 1, 1 + s.extra[key]); });
  },
  /** Ridà una Azione / Bonus / Reazione (correzione). */
  release(combatant, key) {
    if (!ECONOMY_KEYS.includes(key)) return;
    return change(combatant, s => { s.used[key] = Math.max(0, s.used[key] - 1); });
  },
  /** Vecchia API: segna se libera, libera se tutta usata. */
  toggle(combatant, key) {
    if (!ECONOMY_KEYS.includes(key)) return;
    const s = read(combatant);
    return s.used[key] >= 1 + s.extra[key] ? this.release(combatant, key) : this.use(combatant, key);
  },
  /** Una Azione / Bonus / Reazione in più (o in meno) per questo turno. */
  extra(combatant, key, step = 1) {
    if (!ECONOMY_KEYS.includes(key)) return;
    return change(combatant, s => {
      s.extra[key] = Math.clamp(s.extra[key] + step, 0, 3);
      s.used[key] = Math.min(s.used[key], 1 + s.extra[key]);
    });
  },

  /** Movimento a mano: +caselle o −caselle. */
  move(combatant, squares) {
    return change(combatant, s => { s.move = Math.max(0, Math.round((s.move + squares * moveStep()) * 100) / 100); });
  },
  /**
   * Annulla l'ultimo spostamento del combattente: il token torna indietro (TokenDocument#revertRecordedMovement,
   * permesso a chi possiede il token) e il Master attivo restituisce il movimento (autoMove, metodo "undo").
   */
  async undoMove(combatant) {
    const doc = combatant?.token;
    const last = read(combatant).moves.at(-1);
    if (!doc || !last) return false;
    if (!doc.isOwner) return false;
    const inHistory = (doc._source?._movementHistory ?? []).some(w => w.movementId === last.id);
    let ok = inHistory && await doc.revertRecordedMovement(last.id);
    // Riserva: Foundry non ha più quella cronologia → il token torna alla partenza ricordata dal modulo
    if (!ok && Number.isFinite(Number(last.from?.x))) {
      ok = !!(await doc.move({ x: last.from.x, y: last.from.y, elevation: last.from.elevation ?? doc.elevation, action: "displace" },
        { fveeUndo: last.id }));
    }
    if (!ok) ui.notifications.warn(game.i18n.localize("FVEE.Economy.UndoMoveFail"));
    return ok;
  },

  /** Tipo di movimento in uso (pedine fisiche o correzione). */
  setMode(combatant, mode) {
    if (!MOVE_MODES.includes(mode)) return;
    return change(combatant, s => { s.mode = mode; });
  },
  /** Rialzarsi da prono: costa metà della velocità (regole 2024) e toglie la condizione. */
  async standUp(combatant) {
    const actor = combatant?.actor;
    if (!actor) return;
    const half = Math.ceil(speedFor(actor, "walk") / 2);
    await change(combatant, s => { s.move += half; });
    if (actor.statuses?.has("prone")) await actor.toggleStatusEffect("prone", { active: false });
  },
  /** Scatto: raddoppia il movimento e consuma l'Azione (un secondo clic lo annulla e ridà l'Azione). */
  dash(combatant) {
    return change(combatant, s => {
      if (s.dash) { s.dash = false; s.used.action = Math.max(0, s.used.action - 1); }
      else { s.dash = true; s.used.action = Math.min(s.used.action + 1, 1 + s.extra.action); }
    });
  },

  /** Azioni leggendarie: campo di dnd5e. */
  async legendary(combatant, delta) {
    const actor = combatant?.actor;
    const leg = actor?.system?.resources?.legact;
    if (!canWrite() || !leg?.max) return;
    const spent = Math.clamp((Number(leg.spent) || 0) + delta, 0, Number(leg.max));
    await actor.update({ "system.resources.legact.spent": spent });
  },

  /* ---------------- Registro e annullamento ---------------- */

  /** Aggiunge una voce al registro del turno: {name, key, deltas, messageIds, legendary}. */
  record(combatant, entry) {
    return change(combatant, s => {
      s.log.push({ id: foundry.utils.randomID(), at: Date.now(), ...entry });
      if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
    });
  },
  /** Segna l'azione e la registra in un colpo solo. */
  useAndRecord(combatant, entry) {
    const early = entry.itemUuid ? recentEffects.filter(x => originMatches(x, entry.itemUuid)) : [];
    for (const x of early) recentEffects.splice(recentEffects.indexOf(x), 1);
    const earlyTpl = entry.itemUuid ? recentTemplates.filter(x => x.itemUuid === entry.itemUuid) : [];
    for (const x of earlyTpl) recentTemplates.splice(recentTemplates.indexOf(x), 1);
    return change(combatant, s => {
      if (ECONOMY_KEYS.includes(entry.key)) s.used[entry.key] = Math.min(s.used[entry.key] + 1, 1 + s.extra[entry.key]);
      if (entry.attack) s.atk = 1;   // primo attacco di una nuova Azione di Attacco
      const effects = early.map(({ uuid, name, on }) => ({ uuid, name, on }));
      s.log.push({ id: foundry.utils.randomID(), at: Date.now(), ...entry, ...(effects.length ? { effects } : {}),
        ...(earlyTpl.length ? { templates: earlyTpl.map(x => x.uuid) } : {}) });
      if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
    });
  },
  /** Attacco extra: attacco con arma dentro l'Azione di Attacco già cominciata (nessuna Azione in più). */
  recordFreeAttack(combatant, entry) {
    return change(combatant, s => {
      s.atk = Math.min(s.atk + 1, 4);
      s.log.push({ id: foundry.utils.randomID(), at: Date.now(), ...entry, key: "attack", attack: true, free: true });
      if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
    });
  },
  /** Id dell'ultima voce del registro. */
  lastEntryId(combatant) { return read(combatant).log.at(-1)?.id ?? null; },
  /** Aggiunge messaggi (es. tiro dei danni) a una voce, così «Annulla» toglie anche quelli. */
  addMessages(combatant, entryId, ids) {
    return change(combatant, s => {
      const e = s.log.find(x => x.id === entryId);
      if (e) e.messageIds = [...(e.messageIds ?? []), ...ids];
    });
  },
  /** Sagome d'area piazzate per quella voce. */
  addTemplates(combatant, entryId, uuids) {
    if (!canWrite() || !combatant || !uuids?.length) return;
    return attach(combatant, entryId, e => { e.templates = [...new Set([...(e.templates ?? []), ...uuids.map(regionUuid)])]; });
  },
  /** PF cambiati a mano dallo schermo: non si collegano a nessuna azione. */
  manualHp(actor) { if (actor?.uuid) setSource(actor.uuid, "none"); },
  /** Annulla una voce: ridà l'azione, ripristina slot/usi/leggendarie consumati e toglie i messaggi. */
  async undo(combatant, entryId) {
    if (!canWrite() || !combatant) return;
    const s = read(combatant);
    const entry = s.log.find(e => e.id === entryId);
    if (!entry) return;
    restoring++;
    try {
      await revertDeltas(combatant.actor, entry.deltas);
      // PF ridati (o tolti, se era una cura) a chi è stato colpito
      for (const h of entry.hits ?? []) {
        const a = fromUuidSync(h.uuid, { strict: false });
        const hp = a?.system?.attributes?.hp;
        if (!hp) continue;
        const value = Math.clamp((Number(hp.value) || 0) - h.hp, 0, Number(hp.effectiveMax ?? hp.max) || Infinity);
        const temp = Math.max(0, (Number(hp.temp) || 0) - h.temp);
        await a.update({ "system.attributes.hp.value": value, "system.attributes.hp.temp": temp }, { dnd5e: { concentrationCheck: false } });
      }
      // Effetti applicati da quell'azione (anche la concentrazione di chi l'ha lanciata)
      for (const fx of entry.effects ?? []) await fromUuidSync(fx.uuid, { strict: false })?.delete();
      for (const uuid of entry.templates ?? []) await fromUuidSync(regionUuid(uuid), { strict: false })?.delete();
      // Messaggi: l'uso e i tiri nati da quell'uso (attacco, danno)
      const ids = new Set(entry.messageIds ?? []);
      for (const m of game.messages?.contents ?? []) if (ids.has(m.flags?.dnd5e?.originatingMessage)) ids.add(m.id);
      // Dardi, frecce, armi da lancio: tornano nell'inventario (uno per attacco annullato)
      for (const id of ids) await refundAttackAmmo(combatant.actor, game.messages?.get(id));
      for (const id of ids) await game.messages?.get(id)?.delete();
    } finally { restoring--; }
    return change(combatant, st => {
      if (ECONOMY_KEYS.includes(entry.key)) st.used[entry.key] = Math.max(0, st.used[entry.key] - 1);
      if (entry.attack) st.atk = Math.max(0, st.atk - 1);
      if (entry.dash) { st.dash = false; }
      st.log = st.log.filter(e => e.id !== entryId);
    });
  },

  /* ---------------- Automatismi (solo il Master attivo) ---------------- */

  /** Movimento misurato da Foundry quando un token virtuale si sposta nel suo turno. */
  autoMove(tokenDoc, movement, operation) {
    if (!game.users.activeGM?.isSelf) return;
    const combat = game.combats?.active;
    const c = combat?.started ? combat.combatant : null;
    if (!c || c.tokenId !== tokenDoc.id || c.sceneId !== tokenDoc.parent?.id) return;
    if (isPhysical(tokenDoc)) return;
    // Annullato (Ctrl+Z o «Annulla spostamento» → revertRecordedMovement): Foundry lo segnala come «displace».
    // Si restituisce il costo degli spostamenti registrati che non sono più nella cronologia del token.
    if (movement?.method === "undo" || operation?.fveeUndo) {
      const still = new Set((tokenDoc._source?._movementHistory ?? []).map(w => w.movementId));
      if (operation?.fveeUndo) still.delete(operation.fveeUndo);
      return change(c, s => {
        const gone = s.moves.filter(m => !still.has(m.id));
        if (!gone.length) return;
        const back = gone.reduce((t, m) => t + (Number(m.cost) || 0), 0);
        s.moves = s.moves.filter(m => still.has(m.id));
        s.move = Math.max(0, Math.round((s.move - back) * 100) / 100);
      });
    }
    const counted = (movement?.passed?.waypoints ?? []).filter(w => !CONFIG.Token?.movement?.actions?.[w.action]?.teleport && w.action !== "displace");
    if (!counted.length) return;
    const cost = Number(movement.passed.cost) || 0;
    if (!Number.isFinite(cost)) return;
    const last = counted.at(-1)?.action;
    const mode = MOVE_MODES.includes(last) ? last : null; // crawl/jump: resta il tipo attuale (velocità a piedi)
    return change(c, s => {
      s.move = Math.max(0, Math.round((s.move + cost) * 100) / 100);
      if (mode) s.mode = mode;
      // Uno stesso trascinamento può arrivare a pezzi con lo stesso id: si sommano
      const id = movement.id;
      const prev = s.moves.at(-1);
      if (id && prev?.id === id) prev.cost = Math.round((Number(prev.cost) + cost) * 100) / 100;
      else if (id) {
        const o = movement.origin ?? {};
        s.moves = [...s.moves, { id, cost, from: { x: o.x, y: o.y, elevation: o.elevation } }].slice(-12);
      }
    });
  },

  /** Messaggio di uso di dnd5e → segna l'azione del combattente e la mette nel registro. */
  fromUsageMessage(message) {
    if (!game.users.activeGM?.isSelf) return;
    if (message.type !== "usage") return;
    // Tiro chiuso dal giocatore prima che il Master registrasse l'uso: non si registra, si annulla e basta
    if (pendingCancel.delete(message.id)) return dropUsage(message);
    if (message.getFlag?.(MODULE_ID, "fromKit")) return; // già registrato dalla colonna del mostro
    const f = message.flags?.dnd5e;
    if (!f?.item?.uuid || !f?.activity?.id) return;
    const combat = game.combats?.active;
    if (!combat?.started) return;
    const item = fromUuidSync(f.item.uuid, { strict: false });
    const act = item?.system?.activities?.get?.(f.activity.id);
    const type = act?.activation?.type;
    const c = combatantOf(item?.actor, combat);
    if (!c) return;
    // Azione impetuosa: un'Azione in più in questo turno (si vede come «1/2» sul gettone)
    if (EXTRA_ACTION_IDS.has(item.identifier ?? item.system?.identifier)) this.extra(c, "action", 1);
    // Azione preparata scatenata: conta come Reazione, poi non è più preparata
    const ov = this.usageOverride?.(c, item, act);
    if (ov) {
      return this.useAndRecord(c, { name: item.name, key: ov.key, itemUuid: item.uuid,
        deltas: message.system?.deltas?.toObject?.() ?? message.system?.deltas ?? null, messageIds: [message.id] }).then(() => ov.done?.());
    }
    if (!ECONOMY_KEYS.includes(type) && type !== "legendary") return;
    const deltas = message.system?.deltas?.toObject?.() ?? message.system?.deltas ?? null;
    // Attacco extra: dopo il primo attacco con arma, i successivi (fino al numero concesso) sono nella stessa Azione
    if (isAttackAction(item, act)) {
      const s = read(c);
      if (s.atk > 0 && s.atk < attacksPerAction(c.actor)) return this.recordFreeAttack(c, { name: item.name, itemUuid: item.uuid, deltas, messageIds: [message.id] });
      return this.useAndRecord(c, { name: item.name, key: "action", itemUuid: item.uuid, deltas, messageIds: [message.id], attack: true });
    }
    return this.useAndRecord(c, {
      name: item.name, key: ECONOMY_KEYS.includes(type) ? type : "legendary", itemUuid: item.uuid,
      deltas: message.system?.deltas?.toObject?.() ?? message.system?.deltas ?? null,
      messageIds: [message.id]
    });
  },

  /**
   * v0.66.0: tiro chiuso senza tirare (finestra dei dadi chiusa) → l'uso non è avvenuto: si annulla la voce
   * (azione ridata, consumi ripristinati, messaggio tolto). Solo il Master scrive; il giocatore lo chiede con una query.
   */
  async cancelUse(messageId, userId = game.user.id) {
    const msg = game.messages?.get(messageId);
    if (!msg || !game.user.isGM) return false;
    if (userId && msg.author?.id && msg.author.id !== userId) return false;          // solo il proprio uso
    if (Date.now() - (Number(msg.timestamp) || 0) > 10 * 60 * 1000) return false;   // non un uso vecchio
    for (const c of game.combats?.active?.combatants?.values?.() ?? []) {
      const e = read(c).log.find(x => (x.messageIds ?? []).includes(messageId));
      if (e) { await this.undo(c, e.id); return true; }
    }
    // Non ancora registrato (o non conta per il turno): si toglie e basta
    pendingCancel.add(messageId);
    await dropUsage(msg);
    return true;
  },

  /** Inizio del turno di un combattente: tutto torna disponibile (non le leggendarie, gestite da dnd5e). */
  reset(combatant) {
    if (!canWrite() || !combatant) return;
    const s = read(combatant);
    const fresh = EMPTY();
    fresh.mode = s.mode === "fly" || s.mode === "swim" || s.mode === "burrow" ? s.mode : "walk";
    return write(combatant, fresh);
  },

  /** Solo il Master attivo azzera, al cambio di turno o di round. */
  register() {
    Hooks.on("updateCombat", (combat, changes) => {
      if (!game.users.activeGM?.isSelf) return;
      if (!("turn" in changes) && !("round" in changes)) return;
      if (combat.started && combat.combatant) this.reset(combat.combatant);
    });
    Hooks.on("moveToken", (doc, movement, operation) => this.autoMove(doc, movement, operation));
    Hooks.on("preMoveToken", (doc, movement, options) => moveGuard(doc, movement, options));
    Hooks.on("createChatMessage", message => this.fromUsageMessage(message));
    Hooks.on("dnd5e.preApplyDamage", (actor, amount, updates, options) => { onPreApplyDamage(actor, amount, updates, options); });
    Hooks.on("dnd5e.damageActor", (actor, changes) => onHpChange(actor, changes));
    Hooks.on("dnd5e.healActor", (actor, changes) => onHpChange(actor, changes));
    Hooks.on("createActiveEffect", effect => onEffectCreated(effect));
    Hooks.on("createRegion", region => onRegionCreated(region));
    // Giocatori: niente seconda Azione (o Azione fuori turno) da nessuna scheda. Il Master può sempre forzare.
    // v0.66.0: in combattimento, finestra dei dadi chiusa dopo «Usa» = uso annullato
    if (CONFIG.queries) CONFIG.queries[CANCEL_QUERY] = data => this.cancelUse(data?.messageId, data?.userId);
    Hooks.on("dnd5e.postUseActivity", (activity, usageConfig, results) => {
      if (!AUTO_ROLL.has(activity?.type) || usageConfig?.subsequentActions === false) return;
      // solo un messaggio vero (con id e delete), non i dati di un messaggio non creato
      if (!results?.message?.id || typeof results.message.delete !== "function") return;
      const combat = game.combats?.active;
      if (!combat?.started || !combatantOf(activity.actor ?? activity.item?.actor, combat)) return;
      rollOrCancel(activity, usageConfig, results);
      return false;   // il tiro lo fa partire rollOrCancel, non dnd5e (altrimenti due finestre)
    });
    Hooks.on("dnd5e.preUseActivity", activity => {
      if (game.user.isGM) return;
      if (this.releaseAllowed?.(activity)) return;   // azione preparata scatenata: si usa con la Reazione
      const why = blockReason(activity?.actor ?? activity?.item?.actor, activity?.activation?.type, undefined, activity);
      if (!why) return;
      ui.notifications.warn(game.i18n.localize(why));
      return false;
    });
    Hooks.on("combatStart", combat => {
      if (game.users.activeGM?.isSelf && combat.combatant) this.reset(combat.combatant);
    });
  }
};
