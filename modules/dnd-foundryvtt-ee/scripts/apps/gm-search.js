/**
 * Ricerca veloce del Master: incantesimi, mostri, oggetti, privilegi e diari,
 * nei compendi visibili E nei contenuti del mondo. Solo lettura (nessuna modifica ai documenti).
 * L'indice usa i dati leggeri dei compendi (getIndex); il documento completo si carica solo al clic.
 */
import { describeItem, describeActor, describeJournal } from "../compat/dnd5e-adapter.js";

const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const L = k => game.i18n.localize(k);

/** Categorie mostrate come filtri. */
export const SEARCH_KINDS = ["all", "spell", "monster", "item", "feature", "journal"];

const ITEM_PHYSICAL = new Set(["weapon", "equipment", "consumable", "tool", "container", "loot"]);
function kindOf(docName, type) {
  if (docName === "JournalEntry") return "journal";
  if (docName === "Actor") return type === "npc" ? "monster" : null;
  if (type === "spell") return "spell";
  if (ITEM_PHYSICAL.has(type)) return "item";
  if (["feat", "class", "subclass", "background", "race"].includes(type)) return "feature";
  return null;
}

function spellLevelLabel(lvl) {
  const n = Number(lvl);
  if (!Number.isFinite(n)) return "";
  return n === 0 ? L("FVEE.GM.Cantrip") : game.i18n.format("FVEE.Sheet.SpellLevel", { level: n });
}
function crLabel(cr) {
  const n = Number(cr);
  if (!Number.isFinite(n)) return "";
  const f = { 0.125: "1/8", 0.25: "1/4", 0.5: "1/2" }[n] ?? String(n);
  return game.i18n.format("FVEE.Sheet.CR", { cr: f });
}

let INDEX = null;
let BUILDING = null;

/* ---------------- v0.68.0: ricerca approfondita (modello: Asset Librarian, codice nostro) ----------------
 * Ogni voce ha: nome (tradotto) e nome originale (Babele), testo della descrizione (normalizzato e no),
 * e «faccette» (gruppo → valori) per i filtri: incantesimi, oggetti, privilegi, mostri, fonte. */
const TEXT_MAX = 1500;
const plain = html => String(html ?? "")
  .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1").replace(/@\w+\[([^\]]*)\]/g, "$1").replace(/\[\[[^\]]*\]\]/g, " ")
  .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim().slice(0, TEXT_MAX);
const arr = v => v == null || v === "" ? [] : v instanceof Set ? [...v] : Array.isArray(v) ? v : [v];
const get = (o, p) => foundry.utils.getProperty(o, p);

/** Classi la cui lista contiene l'incantesimo (registro di dnd5e). */
function spellClasses(uuid) {
  try {
    return [...(globalThis.dnd5e?.registry?.spellLists?.forSpell?.(uuid) ?? [])]
      .filter(l => l.metadata?.type === "class").map(l => ({ id: l.metadata.identifier, name: l.name }));
  } catch { return []; }
}
/** Etichette dei valori di classe (identificatore → nome), riempite durante l'indice. */
export const CLASS_NAMES = {};

/** Faccette di una voce (solo valori presenti). */
function facetsOf(kind, docName, e, uuid) {
  const f = {};
  const put = (g, vals) => { const a = arr(vals).map(String).filter(Boolean); if (a.length) f[g] = a; };
  put("book", get(e, "system.source.book"));
  if (kind === "spell") {
    const lvl = get(e, "system.level");
    put("level", lvl == null ? null : String(lvl));
    put("school", get(e, "system.school"));
    put("act", get(e, "system.activation.type"));
    const props = arr(get(e, "system.properties"));
    put("tags", props.filter(p => p === "concentration" || p === "ritual"));
    const cls = spellClasses(uuid);
    for (const c of cls) CLASS_NAMES[c.id] = c.name;
    put("cls", cls.map(c => c.id));
  } else if (kind === "item") {
    put("itype", e.type);
    put("sub", get(e, "system.type.value"));
    put("rarity", get(e, "system.rarity"));
    const att = get(e, "system.attunement");
    put("attune", att ? String(att) : "none");
    put("prop", arr(get(e, "system.properties")).filter(p => p !== "concentration" && p !== "ritual"));
    put("mastery", get(e, "system.mastery"));
  } else if (kind === "feature") {
    put("ftype", e.type);
    if (e.type === "feat") put("fsub", get(e, "system.type.value"));
  } else if (kind === "monster") {
    const cr = Number(get(e, "system.details.cr"));
    if (Number.isFinite(cr)) f.cr = [String(cr)];
    put("ctype", get(e, "system.details.type.value"));
    put("size", get(e, "system.traits.size"));
    const hab = get(e, "system.details.habitat.value");
    put("habitat", arr(hab).map(h => (typeof h === "object" ? h?.type : h)));
  }
  return f;
}

async function buildIndex() {
  const out = [];
  const modern = (() => { try { return game.settings.get("dnd5e", "rulesVersion") !== "legacy"; } catch { return true; } })();
  const push = (docName, e, source, rank, packId = null) => {
    const kind = kindOf(docName, e.type);
    if (!kind) return;
    const meta = kind === "spell" ? spellLevelLabel(get(e, "system.level"))
      : kind === "monster" ? crLabel(get(e, "system.details.cr"))
      : (docName === "Item" ? L(CONFIG.Item.typeLabels?.[e.type] ?? e.type) : "");
    // Babele: nome tradotto + originale (inglese) per cercare in entrambe le lingue
    const orig = e.originalName ?? e.flags?.babele?.originalName ?? null;
    const original = orig && orig !== e.name ? orig : null;
    const raw = plain(get(e, "system.description.value") ?? get(e, "system.details.biography.value") ?? "");
    const sourceUuid = e._stats?.compendiumSource ?? e.uuid;
    out.push({ uuid: e.uuid, docName, name: e.name, original, img: e.img || (kind === "journal" ? "icons/svg/book.svg" : ""),
      kind, meta, source, rank, packId, key: norm(e.name), okey: original ? norm(original) : "",
      raw, text: norm(raw), f: facetsOf(kind, docName, e, sourceUuid) });
  };
  // Mondo (rango 0: i tuoi contenuti vengono prima)
  const world = L("FVEE.GM.World");
  // v0.67.0: anche i giocatori usano questo indice → solo ciò che possono vedere
  const gm = game.user.isGM;
  for (const a of game.actors) if (a.type === "npc" && (gm || a.visible)) push("Actor", a.toObject ? { ...a.toObject(), uuid: a.uuid } : a, world, 0);
  for (const i of game.items) if (gm || i.visible) push("Item", i.toObject ? { ...i.toObject(), uuid: i.uuid } : i, world, 0);
  for (const j of game.journal) if (j.visible) push("JournalEntry", j, world, 0);
  // Compendi: campi leggeri + descrizione (per cercare nel testo) + campi dei filtri
  const FIELDS = {
    Item: ["type", "system.level", "system.school", "system.activation.type", "system.properties", "system.rarity", "system.attunement",
      "system.type.value", "system.type.subtype", "system.mastery", "system.source.book", "system.description.value", "flags.babele"],
    Actor: ["type", "system.details.cr", "system.details.type.value", "system.traits.size", "system.details.habitat", "system.source.book",
      "system.details.biography.value", "flags.babele"],
    JournalEntry: []
  };
  for (const pack of game.packs) {
    if (!(pack.documentName in FIELDS) || !pack.visible) continue;
    let index;
    try { index = await pack.getIndex({ fields: FIELDS[pack.documentName] }); } catch { continue; }
    const is2024 = /24$/.test(pack.metadata.name) || pack.metadata.flags?.dnd5e?.sourceBook?.includes?.("2024");
    const rank = is2024 === modern ? 1 : 2;
    for (const e of index) push(pack.documentName, pack.documentName === "JournalEntry" ? { ...e, type: "journal" } : e, pack.metadata.label, rank, pack.collection);
  }
  return out;
}

export async function searchIndex() {
  if (INDEX) return INDEX;
  BUILDING ??= buildIndex().then(r => { INDEX = r; BUILDING = null; return r; });
  return BUILDING;
}
const invalidate = () => { INDEX = null; };
for (const h of ["createActor", "deleteActor", "createItem", "deleteItem", "createJournalEntry", "deleteJournalEntry"]) {
  Hooks.on(h, doc => { if (!doc.parent) invalidate(); });
}

/** Gruppi di filtri per categoria (ordine di visualizzazione). */
export const FACET_GROUPS = {
  spell: ["level", "school", "cls", "act", "tags"],
  item: ["itype", "sub", "rarity", "attune", "prop", "mastery"],
  feature: ["ftype", "fsub"],
  monster: ["ctype", "size", "habitat"],
  journal: [],
  common: ["book"]
};

/**
 * Ricerca con filtri. text: parole (nome, nome originale, poi descrizione). filters: {gruppo: {valore: 1 | -1}}.
 * Stessi gruppi in «o», gruppi diversi in «e»; -1 esclude. cr: {min, max}.
 * Restituisce i risultati (dove è stata trovata la parola) e, per ogni gruppo, i valori con il conteggio.
 */
export async function query({ text = "", kind = "all", kinds = null, filters = {}, cr = null, limit = 60, sort = "relevance", packsOff = null } = {}) {
  const all = await searchIndex();
  const words = norm(text).split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const active = Object.entries(filters ?? {}).map(([g, vals]) => [g, Object.entries(vals).filter(([, s]) => s)]).filter(([, v]) => v.length);
  const browsing = !words.length && (active.length || (cr && (cr.min != null || cr.max != null)) || kind !== "all");
  if (!words.length && !browsing) return { results: [], facets: {}, total: 0 };
  const groupOk = (e, g, vals) => {
    const have = e.f[g] ?? [];
    const inc = vals.filter(([, s]) => s > 0).map(([v]) => v), exc = vals.filter(([, s]) => s < 0).map(([v]) => v);
    if (inc.length && !inc.some(v => have.includes(v))) return false;
    if (exc.some(v => have.includes(v))) return false;
    return true;
  };
  const crOk = e => {
    if (!cr || (cr.min == null && cr.max == null)) return true;
    if (e.kind !== "monster") return false;
    const n = Number(e.f.cr?.[0]);
    return Number.isFinite(n) && (cr.min == null || n >= cr.min) && (cr.max == null || n <= cr.max);
  };
  // 1) testo e categoria
  const base = [];
  for (const e of all) {
    if (kinds && !kinds.includes(e.kind)) continue;
    if (packsOff?.size && e.packId && packsOff.has(e.packId)) continue;
    if (kind !== "all" && e.kind !== kind) continue;
    let where = "name";
    if (words.length) {
      if (words.every(w => e.key.includes(w))) where = "name";
      else if (e.okey && words.every(w => e.okey.includes(w) || e.key.includes(w))) where = "orig";
      else if (words.every(w => e.key.includes(w) || e.okey.includes(w) || e.text.includes(w))) where = "text";
      else continue;
    }
    if (!crOk(e)) continue;
    base.push({ e, where });
  }
  // 2) conteggi per gruppo (con tutti gli ALTRI filtri applicati) e risultati (con tutti)
  const facets = {};
  const groups = new Set([...active.map(([g]) => g)]);
  for (const { e } of base) for (const g of Object.keys(e.f)) if (g !== "cr") groups.add(g);
  for (const g of groups) {
    const counts = {};
    for (const x of base) {
      if (!active.every(([og, vals]) => og === g || groupOk(x.e, og, vals))) continue;
      for (const v of x.e.f[g] ?? []) counts[v] = (counts[v] ?? 0) + 1;
    }
    facets[g] = counts;
  }
  const hits = base.filter(x => active.every(([g, vals]) => groupOk(x.e, g, vals)));
  const score = x => (x.where === "name" ? (x.e.key.startsWith(first) ? 0 : 1) : x.where === "orig" ? (x.e.okey.startsWith(first) ? 1 : 2) : 3);
  hits.sort(sorter(sort, score));
  const results = hits.slice(0, limit).map(({ e, where }) => {
    const out = { ...e, where };
    if (where === "text" && words.length) {
      // pezzo di testo intorno alla prima parola trovata (stesse posizioni: norm non cambia la lunghezza delle lettere comuni)
      const i = e.text.indexOf(words.find(w => e.text.includes(w)) ?? "");
      if (i >= 0) out.snippet = (i > 40 ? "…" : "") + e.raw.slice(Math.max(0, i - 40), i + 80).trim() + "…";
    }
    delete out.text; delete out.raw;
    return out;
  });
  return { results, facets, total: hits.length };
}

/** v0.69.0 — Ordinamenti: pertinenza (di base), nome, livello o GS, rarità, fonte. Le voci senza il valore vanno in fondo. */
export const SORTS = ["relevance", "name", "level", "rarity", "source"];
function sorter(sort, score) {
  const byName = (a, b) => a.e.name.localeCompare(b.e.name, game.i18n.lang);
  const rel = (a, b) => (score(a) - score(b)) || (a.e.rank - b.e.rank) || byName(a, b);
  const num = fn => (a, b) => {
    const va = fn(a.e), vb = fn(b.e);
    if (va == null || vb == null) return (va == null) - (vb == null) || byName(a, b);
    return (va - vb) || byName(a, b);
  };
  switch (sort) {
    case "name": return byName;
    case "level": return num(e => (e.f.level ? Number(e.f.level[0]) : e.f.cr ? Number(e.f.cr[0]) : null));
    case "rarity": {
      const order = Object.keys(CONFIG.DND5E?.itemRarity ?? {});
      return num(e => { const i = order.indexOf(e.f.rarity?.[0]); return i < 0 ? null : i; });
    }
    case "source": return (a, b) => {
      const sa = a.e.f.book?.[0] ?? a.e.source ?? "", sb = b.e.f.book?.[0] ?? b.e.source ?? "";
      return sa.localeCompare(sb, game.i18n.lang) || byName(a, b);
    };
    default: return rel;
  }
}

/** Voce dell'indice per uuid (per preferiti e recenti). */
export async function indexEntry(uuid) {
  const e = (await searchIndex()).find(x => x.uuid === uuid);
  if (!e) return null;
  return { uuid: e.uuid, docName: e.docName, name: e.name, original: e.original, img: e.img, kind: e.kind, meta: e.meta, source: e.source };
}

/** Parole in qualsiasi ordine, senza accenti; prima chi inizia con la ricerca, poi mondo → regole del mondo → altro. */
export async function search(q, kind = "all", limit = 40, { kinds = null } = {}) {
  if (!norm(q).trim()) return [];
  return (await query({ text: q, kind, kinds, limit })).results;
}

/** Nome leggibile di un valore di filtro. */
export function facetLabel(group, value) {
  const D = CONFIG.DND5E ?? {};
  const lab = x => (typeof x === "string" ? L(x) : L(x?.label ?? x?.name ?? ""));
  const pick = (...tables) => { for (const t of tables) if (t && value in t) return lab(t[value]); return null; };
  switch (group) {
    case "level": return spellLevelLabel(value) || `${value}°`;
    case "school": return pick(D.spellSchools) ?? value;
    case "act": return pick(D.activityActivationTypes, D.abilityActivationTypes) ?? value;
    case "tags": case "prop": return pick(D.itemProperties) ?? value;
    case "cls": return CLASS_NAMES[value] ?? value;
    case "itype": case "ftype": return L(CONFIG.Item?.typeLabels?.[value] ?? value);
    case "sub": return pick(D.weaponTypes, D.equipmentTypes, D.armorTypes, D.consumableTypes, D.toolTypes, D.lootTypes, D.containerTypes, D.featureTypes) ?? value;
    case "fsub": return pick(D.featureTypes) ?? value;
    case "rarity": return pick(D.itemRarity) ?? value;
    case "attune": return value === "none" ? L("FVEE.PSearch.NoAttune") : (pick(D.attunementTypes) ?? value);
    case "mastery": return pick(D.weaponMasteries) ?? value;
    case "ctype": return pick(D.creatureTypes) ?? value;
    case "size": return pick(D.actorSizes) ?? value;
    case "habitat": return pick(D.habitats) ?? value;
    case "book": return pick(D.sourceBooks) ?? value;
    default: return value;
  }
}

/**
 * v0.67.0 — Cosa possono cercare i giocatori: lo sceglie il Master per ogni mondo (impostazioni del mondo).
 * Di base: incantesimi, oggetti, privilegi e diari sì; mostri no (niente spoiler).
 */
export const PLAYER_KINDS = ["spell", "item", "feature", "journal", "monster"];
export const PLAYER_KIND_SETTING = k => `playerSearch${k[0].toUpperCase()}${k.slice(1)}`;
/** v0.70.0 — Compendi che il Master ha tolto alla ricerca dei giocatori (il Master li vede sempre). Nuovi compendi: accesi. */
export function excludedPacks(user = game.user) {
  if (user?.isGM) return new Set();
  let cfg = {};
  try { cfg = game.settings.get("dnd-foundryvtt-ee", "playerSearchPacks") ?? {}; } catch { cfg = {}; }
  return new Set(Object.entries(cfg).filter(([, on]) => on === false).map(([k]) => k));
}

export function allowedKinds(user = game.user) {
  if (user?.isGM) return SEARCH_KINDS.filter(k => k !== "all");
  return PLAYER_KINDS.filter(k => { try { return !!game.settings.get("dnd-foundryvtt-ee", PLAYER_KIND_SETTING(k)); } catch { return k !== "monster"; } });
}

/** Carica il documento e prepara il riassunto da mostrare. */
export async function describe(uuid) {
  const doc = await fromUuid(uuid);
  if (!doc) return null;
  let data;
  if (doc.documentName === "Actor") data = await describeActor(doc);
  else if (doc.documentName === "JournalEntry") data = await describeJournal(doc);
  else if (doc.documentName === "Item") data = await describeItem(doc, null);
  else return null;
  data.uuid = uuid;
  data.documentName = doc.documentName;
  return data;
}

/** Mostra il riassunto in chat a tutti (testo già arricchito, nessun dato segreto: i segreti sono esclusi). */
export async function sendToChat(uuid) {
  const doc = await fromUuid(uuid);
  if (!doc) return;
  const data = await describe(uuid);
  const TE = foundry.applications.ux.TextEditor.implementation;
  const raw = doc.documentName === "JournalEntry"
    ? (doc.pages?.contents ?? []).filter(p => p.type === "text").map(p => p.text?.content ?? "").join("")
    : (doc.system?.description?.value ?? doc.system?.details?.biography?.value ?? "");
  const esc = foundry.utils.escapeHTML;
  const facts = (data.facts ?? []).map(f => `<li><strong>${esc(L(f.label))}:</strong> ${esc(String(f.value))}</li>`).join("");
  const raw_card = `<div class="fvee-chat-card">
    <header>${data.img ? `<img src="${esc(data.img)}" alt="" width="36" height="36">` : ""}
      <div><h3>${esc(data.name)}</h3>${data.subtitle ? `<p>${esc(data.subtitle)}</p>` : ""}</div></header>
    ${facts ? `<ul>${facts}</ul>` : ""}
    <div class="fvee-chat-card__body">${raw}</div>
    <p class="fvee-chat-card__link">@UUID[${uuid}]{${esc(data.name)}}</p>
  </div>`;
  // Arricchito UNA volta senza segreti: ciò che è marcato come segreto non arriva ai giocatori
  const enrichedLink = await TE.enrichHTML(raw_card, { secrets: false, relativeTo: doc });
  return ChatMessage.implementation.create({ content: enrichedLink, speaker: ChatMessage.implementation.getSpeaker({ alias: game.user.name }) });
}
