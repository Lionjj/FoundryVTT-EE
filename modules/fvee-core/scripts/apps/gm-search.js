/**
 * Ricerca veloce del Master: incantesimi, mostri, oggetti, privilegi e diari,
 * nei compendi visibili E nei contenuti del mondo. Solo lettura (nessuna modifica ai documenti).
 * L'indice usa i dati leggeri dei compendi (getIndex); il documento completo si carica solo al clic.
 */
import { describeItem, describeActor, describeJournal, describePage, pageHtml, enrich, readable } from "../compat/dnd5e-adapter.js";
import { italianNames, italianText, almost } from "./search-names.js";
import { RULES_IT } from "../data/rules-it.js";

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

/* ---------------- v0.68.0: ricerca approfondita (modello: Asset Librarian, codice nostro) ----------------
 * Ogni voce ha: nome (tradotto) e nome originale (Babele), testo della descrizione (normalizzato e no),
 * e «faccette» (gruppo → valori) per i filtri: incantesimi, oggetti, privilegi, mostri, fonte. */
const TEXT_MAX = 1500;
const plain = html => String(html ?? "")
  .replace(/<section[^>]*class="[^"]*\bsecret\b[\s\S]*?<\/section>/g, " ")   // i segreti del Master non finiscono mai nell'indice
  .replace(/@Embed\[[^\]]*\]/g, " ").replace(/&(?:amp;)?Reference\[([^\]=]+?)(?:\s+\w+=[^\]]*)?\](?:\{([^}]*)\})?/g, (m, a, t) => t ?? a)
  .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, "$1").replace(/@\w+\[([^\]]*)\]/g, "$1").replace(/\[\[[^\]]*\]\]/g, " ")
  .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&([aeiouAEIOU])(?:grave|acute|circ|uml);/g, (m, v) => ({ a: "à", e: "è", i: "ì", o: "ò", u: "ù", A: "À", E: "È", I: "Ì", O: "Ò", U: "Ù" })[v])
  .replace(/&(?:rsquo|lsquo|#39);/g, "’").replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim().slice(0, TEXT_MAX);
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

/** Edizione delle regole del mondo: "2024" o "2014". */
export const worldEdition = () => { try { return game.settings.get("dnd5e", "rulesVersion") === "legacy" ? "2014" : "2024"; } catch { return "2024"; } };
const isSystem = id => !!id?.startsWith("dnd5e.");

/** Una voce dell'indice; `it` = nome e testo italiani (v0.93.0). null se è di un tipo che non si cerca. */
function entryOf(docName, e, { source = "", rank = 0, packId = null, it = null, folder = "", ed = null } = {}) {
  const kind = kindOf(docName, e.type);
  if (!kind) return null;
  const level = get(e, "system.level");
  const meta = kind === "spell" ? spellLevelLabel(level ?? undefined)
    : kind === "monster" ? crLabel(get(e, "system.details.cr") ?? undefined)
    : kind === "item" ? [typeLabel(e.type), get(e, "system.rarity") ? facetLabel("rarity", get(e, "system.rarity")) : ""].filter(Boolean).join(" · ")
    : kind === "feature" ? [typeLabel(e.type), folder].filter(Boolean).join(" · ") : "";
  // nome tradotto + originale (inglese), per cercare in entrambe le lingue: Babele oppure il modulo di traduzione
  const orig = e.originalName ?? e.flags?.babele?.originalName ?? null;
  const name = it?.name ?? e.name;
  const original = it ? e.name : orig && orig !== e.name ? orig : null;
  const en = plain(get(e, "system.description.value") ?? get(e, "system.details.biography.value") ?? "");
  const raw = it?.html ? `${plain(it.html)} · ${en}` : en;
  const f = facetsOf(kind, docName, e, e._stats?.compendiumSource ?? e.uuid);
  if (ed) f.ed = [ed];
  return { uuid: e.uuid, docName, name, original, img: e.img || (kind === "journal" ? "icons/svg/book.svg" : ""),
    kind, type: e.type, meta, source, rank, packId, ed, own: !isSystem(packId), key: norm(name), okey: original ? norm(original) : "", raw, text: norm(raw), f };
}
/** Una pagina di diario o delle regole (v0.93.0): si cercano le pagine, non solo i titoli dei capitoli. */
function pageOf(j, p, opts) {
  const e = { uuid: `${j.uuid}.JournalEntryPage.${p._id ?? p.id}`, name: p.name, type: "journal" };
  const x = entryOf("JournalEntry", e, opts);
  x.docName = "JournalEntryPage";
  x.type = p.type;
  x.meta = j.name === p.name ? "" : j.name;
  x.chapter = j._id ?? j.id;
  x.f.jtype = [p.type === "rule" ? "rule" : ["class", "subclass", "spells"].includes(p.type) ? p.type : "text"];
  x.raw = plain(p.text?.content ?? "");
  x.text = norm(x.raw);
  return x;
}
/** Pagina riservata: `ownership.default` esplicito sotto «Osservatore» (−1 = come il diario). Il Master vede tutto. */
const pageHidden = p => { const o = p.ownership?.default; return !game.user.isGM && o != null && o >= 0 && o < 2 && !((p.ownership?.[game.user.id] ?? 0) >= 2); };

// Campi leggeri + descrizione (per cercare nel testo) + campi dei filtri
const FIELDS = {
  Item: ["type", "system.level", "system.school", "system.activation.type", "system.properties", "system.rarity", "system.attunement",
    "system.type.value", "system.type.subtype", "system.mastery", "system.source.book", "system.description.value", "flags.babele"],
  Actor: ["type", "system.details.cr", "system.details.type.value", "system.traits.size", "system.details.habitat", "system.source.book",
    "system.details.biography.value", "flags.babele"],
  JournalEntry: ["pages.name", "pages.type", "pages._id", "pages.ownership", "pages.text.content"]
};

/** Cartella che distingue i privilegi con lo stesso nome («Extra Attack» del Guerriero o del Monaco): il nome della classe. */
function folderName(pack, id) {
  let f = id && pack.folders?.get?.(id);
  while (f?.folder && /^(class features|features|traits|actions)$/i.test(f.name)) f = f.folder;
  return f && !/^(class features|features)$/i.test(f.name) ? f.name.replace(/ Features$/, "") : "";
}

const searchable = () => [...(game.packs ?? [])].filter(p => p.documentName in FIELDS && p.visible);
/* v0.94.0 — Righe già lette di ogni compendio; `CHANGED` = modificato dopo la lettura: si rilegge solo quello. */
const LISTS = new WeakMap(), CHANGED = new WeakSet();
async function packRows(pack) {
  if (LISTS.has(pack)) return LISTS.get(pack);
  const fields = FIELDS[pack.documentName], v = VERSION;
  // getIndex riusa ciò che ha: dopo una modifica (o un diario aperto, che perde le pagine dall'indice) si chiede di nuovo al server
  const again = async () => (await pack.documentClass.database.get(pack.documentClass, { query: {}, index: true, indexFields: [...new Set([...pack.indexFields, ...fields])], pack: pack.collection }, game.user))
    .map(e => ({ ...e, uuid: pack.getUuid(e._id) }));
  let rows = CHANGED.has(pack) ? await again() : [...await pack.getIndex({ fields })];
  if (rows.some(e => e.pages && !Array.isArray(e.pages))) rows = await again();
  if (v === VERSION) { LISTS.set(pack, rows); CHANGED.delete(pack); }
  return rows;
}

/** Voci dei compendi. `light`: solo i nomi che Foundry ha già sul dispositivo (nessuna richiesta sul canale dati, utile sul telefono). */
async function packEntries(light, itOf) {
  const out = [], modern = worldEdition() === "2024";
  const packs = searchable();
  const lists = await Promise.all(packs.map(async pack => {
    if (light) return pack.index ? [...pack.index] : [];
    try { return await packRows(pack); } catch { return pack.index ? [...pack.index] : []; }
  }));
  packs.forEach((pack, n) => {
    const packId = pack.collection ?? null, is24 = /24$/.test(pack.metadata.name) || pack.metadata.flags?.dnd5e?.sourceBook?.includes?.("2024");
    const base = { source: pack.metadata.label, rank: !!is24 === modern ? 1 : 2, packId, ed: isSystem(packId) ? (is24 ? "2024" : "2014") : null };
    for (const e of lists[n]) {
      if (pack.documentName === "JournalEntry") {
        const pages = (Array.isArray(e.pages) ? e.pages : []).filter(p => p?.name && !pageHidden(p));
        for (const p of pages) out.push(pageOf(e, p, base));
        if (!pages.length && !e.pages?.length) out.push(entryOf("JournalEntry", { ...e, type: "journal" }, base));
        continue;
      }
      const x = entryOf(pack.documentName, e, { ...base, it: itOf(packId, e), folder: folderName(pack, e.folder) });
      if (x) out.push(x);
    }
  });
  markTwins(out);
  addSummaries(out);
  return out;
}

/** Doppioni nei compendi di dnd5e: `twins` = compendi che hanno la voce da preferire (questa si nasconde se uno di loro è visibile). */
function markTwins(list) {
  const want = worldEdition(), groups = new Map();
  for (const e of list) if (!e.own) { const k = `${e.kind}|${e.okey || e.key}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(e); }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const good = g.filter(e => e.ed === want);
    for (const e of g) if (e.ed !== want && good.length) e.twins = [...new Set(good.map(x => x.packId))];
    for (const ed of ["2024", "2014"]) {
      const same = g.filter(e => e.ed === ed);
      // «Rule References» ripete le voci del glossario e dei capitoli
      if (same.length > 1 && same[0].kind === "journal") {
        const isRef = e => /^Appendix D\b/.test(e.meta);
        const refs = same.filter(isRef), rest = same.filter(e => !isRef(e));
        for (const e of rest.length ? refs : refs.slice(1)) e.twins ??= [e.packId];
      }
      // stessa voce ripetuta nello stesso compendio (es. «Potion of Healing»)
      else if (same.length > 1 && ["item", "spell"].includes(same[0].kind)) {
        const seen = new Set();
        for (const e of same) { const k = `${e.packId}|${e.type}`; if (seen.has(k)) e.twins ??= [e.packId]; else seen.add(k); }
      }
    }
  }
}

/** I nostri riassunti italiani: attaccati alla pagina inglese, oppure voci a sé se la pagina non c'è. Solo regole 2024 e lingua italiana. */
function addSummaries(list) {
  if (game.i18n?.lang !== "it" || worldEdition() !== "2024") return;
  const pages = new Map();
  for (const e of list) if (e.docName === "JournalEntryPage" && !e.own && e.ed === "2024") {
    const old = pages.get(e.key), rank = x => (x.twins ? 2 : 0) + (x.type === "rule" ? 0 : 1);
    if (!old || rank(e) < rank(old)) pages.set(e.key, e);
  }
  for (const sec of RULES_IT) for (const r of sec.entries) {
    let e = r.en ? pages.get(norm(r.en)) : null;
    if (!e) {
      e = { uuid: `fvee-rule:${r.title}`, docName: null, name: r.title, original: null, img: "", kind: "journal", type: "rule", source: "", rank: 0, packId: null,
        ed: "2024", own: false, key: "", okey: "", raw: "", text: "", f: { ed: ["2024"], jtype: ["rule"] } };
      list.push(e);
    } else { delete e.twins; e.original = e.name; e.okey = e.key; e.name = r.title; }
    e.key = norm(r.title);
    e.rule = r.title;
    e.icon = sec.icon;
    e.meta = sec.title;
    e.sum = r.text;
    e.raw = [r.text.join(" "), e.raw].filter(Boolean).join(" · ");
    e.text = norm(e.raw);
  }
}

/** Contenuti del mondo (rango 0: i tuoi vengono prima). I giocatori trovano solo ciò che possono vedere. */
function worldEntries() {
  const out = [], opts = { source: L("FVEE.GM.World"), rank: 0 }, gm = game.user.isGM;
  const flat = d => (d.toObject ? { ...d.toObject(), uuid: d.uuid } : d);
  for (const a of game.actors) if (a.type === "npc" && (gm || a.visible)) out.push(entryOf("Actor", flat(a), opts));
  for (const i of game.items) if (gm || i.visible) out.push(entryOf("Item", flat(i), opts));
  for (const j of game.journal) {
    if (!j.visible) continue;
    const pages = (j.pages?.contents ?? []).filter(p => gm || (p.testUserPermission?.(game.user, "OBSERVER") ?? true));
    for (const p of pages) out.push(pageOf(j, p, opts));
    if (!pages.length) out.push(entryOf("JournalEntry", { uuid: j.uuid, name: j.name, type: "journal" }, opts));
  }
  return out.filter(Boolean);
}

/* L'indice dei compendi si costruisce una volta (alla prima ricerca); quello del mondo si rifà quando cambia qualcosa. */
let PACKS = null, BUILDING = null, LIGHT = null, NAMES = null, WORLD = null;
const names = () => (NAMES ??= italianNames([...(game.packs ?? [])].filter(p => p.visible).map(p => p.collection ?? "")).catch(() => () => null));
let VERSION = 0, SEEN = [];   // SEEN = compendi compresi nell'indice (uno nuovo, tolto o nascosto lo fa rifare)
const samePacks = () => { const now = searchable(); return now.length === SEEN.length && now.every((p, i) => p === SEEN[i]); };
const buildPacks = () => (BUILDING ??= names().then(it => { const v = VERSION; SEEN = searchable(); return packEntries(false, it).then(r => { if (v === VERSION) PACKS = r; return r; }); })
  .then(r => { LIGHT = null; NAMES = null; Hooks.callAll("fveeSearchReady"); return r; }).finally(() => { BUILDING = null; }));

/** `quick`: se l'indice completo tarda, bastano per ora i nomi (`partial`); quando è pronto arriva l'avviso «fveeSearchReady». */
export async function searchIndex({ quick = false } = {}) {
  if (PACKS && !samePacks()) PACKS = LIGHT = null;
  let list = PACKS, partial = false;
  if (!list) {
    const full = buildPacks();
    list = quick ? await Promise.race([full, new Promise(r => setTimeout(() => r(null), 350))]) : await full;
    if (!list) { list = LIGHT ??= await packEntries(true, await names()); partial = !PACKS; if (PACKS) list = PACKS; }
  }
  WORLD ??= worldEntries();
  const all = [...WORLD, ...list];
  all.partial = partial;
  return all;
}
const invalidate = () => { WORLD = null; };
const packChanged = pack => { if (!(pack?.documentName in FIELDS)) return; VERSION++; PACKS = LIGHT = null; LISTS.delete(pack); CHANGED.add(pack); };
Hooks.on("updateCompendium", packChanged);
for (const h of ["createActor", "deleteActor", "createItem", "deleteItem", "createJournalEntry", "deleteJournalEntry", "updateActor", "updateItem", "updateJournalEntry"]) {
  Hooks.on(h, doc => { if (!doc.parent) invalidate(); });
}
for (const h of ["createJournalEntryPage", "updateJournalEntryPage", "deleteJournalEntryPage"]) Hooks.on(h, doc => { if (doc.pack) packChanged(game.packs.get?.(doc.pack)); else invalidate(); });

/** Gruppi di filtri per categoria (ordine di visualizzazione). */
export const FACET_GROUPS = {
  spell: ["level", "school", "cls", "act", "tags"],
  item: ["itype", "sub", "rarity", "attune", "prop", "mastery"],
  feature: ["ftype", "fsub"],
  monster: ["ctype", "size", "habitat"],
  journal: ["jtype"],
  common: ["ed", "book"]
};

/**
 * Ricerca con filtri. text: parole (nome, nome originale, poi descrizione). filters: {gruppo: {valore: 1 | -1}}.
 * Stessi gruppi in «o», gruppi diversi in «e»; -1 esclude. cr: {min, max}.
 * Restituisce i risultati (dove è stata trovata la parola) e, per ogni gruppo, i valori con il conteggio.
 */
export async function query({ text = "", kind = "all", kinds = null, filters = {}, cr = null, limit = 60, sort = "relevance", packsOff = null, perKind = 0, quick = false } = {}) {
  const all = await searchIndex({ quick });
  const words = norm(text).split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const active = Object.entries(filters ?? {}).map(([g, vals]) => [g, Object.entries(vals).filter(([, s]) => s)]).filter(([, v]) => v.length);
  const browsing = !words.length && (active.length || (cr && (cr.min != null || cr.max != null)) || kind !== "all");
  if (!words.length && !browsing) return { results: [], facets: {}, total: 0, kinds: {}, partial: all.partial };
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
  // Doppioni (altra edizione, voci ripetute): nascosti, tranne quando si sceglie l'edizione nei filtri
  const anyEd = active.some(([g, vals]) => g === "ed" && vals.some(([, st]) => st > 0));
  const isTwin = e => !!e.twins?.some(p => !packsOff?.has(p));
  // 1) testo e categoria
  const pool = all.filter(e => !(kinds && !kinds.includes(e.kind)) && !(packsOff?.size && e.packId && packsOff.has(e.packId)));
  const base = [], perKindTotal = {};
  const squash = words.join("");
  // nel testo la parola deve iniziare lì («ascia» non trova «lascia»)
  const starts = words.map(w => new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[^\p{L}\p{N}]/gu, "\\$&")}`, "u"));
  const inText = (e, i) => e.text.includes(words[i]) && starts[i].test(e.text);
  const nameHit = e => {
    if (words.every(w => e.key.includes(w))) return "name";
    if (e.okey && words.every(w => e.okey.includes(w) || e.key.includes(w))) return "orig";
    return squash.length > 4 && (e.key.replace(/[\s-]/g, "").startsWith(squash) || e.okey.replace(/[\s-]/g, "").startsWith(squash)) ? "near" : null;
  };
  let found = false;
  for (const e of pool) {
    let where = "name";
    if (words.length) {
      where = nameHit(e) ?? (words.every((w, i) => e.key.includes(w) || e.okey.includes(w) || inText(e, i)) ? "text" : null);
      if (!where) continue;
      if (where !== "text" && !isTwin(e)) found = true;
    }
    if (crOk(e)) base.push({ e, where });
  }
  // Nessun nome giusto: forse c'è un errore di battitura
  if (words.length && !found) {
    const have = new Set(base.map(x => x.e));
    for (const e of pool) {
      const tk = (e.tk ??= `${e.key} ${e.okey}`.split(/[^\p{L}\p{N}]+/u).filter(Boolean));
      if (!words.every(w => almost(w, tk)) || !crOk(e)) continue;
      if (have.has(e)) base.find(x => x.e === e).where = "near"; else base.push({ e, where: "near" });
    }
  }
  // conteggio per categoria (con i filtri), poi solo la categoria scelta
  for (const { e } of base) if ((anyEd || !isTwin(e)) && active.every(([g, vals]) => groupOk(e, g, vals))) perKindTotal[e.kind] = (perKindTotal[e.kind] ?? 0) + 1;
  if (kind !== "all") for (let i = base.length - 1; i >= 0; i--) if (base[i].e.kind !== kind) base.splice(i, 1);
  // 2) conteggi per gruppo (con tutti gli ALTRI filtri applicati) e risultati (con tutti)
  const facets = {};
  const groups = new Set([...active.map(([g]) => g)]);
  for (const { e } of base) for (const g of Object.keys(e.f)) if (g !== "cr") groups.add(g);
  for (const g of groups) {
    const counts = {};
    for (const x of base) {
      if (g !== "ed" && !anyEd && isTwin(x.e)) continue;
      if (!active.every(([og, vals]) => og === g || groupOk(x.e, og, vals))) continue;
      for (const v of x.e.f[g] ?? []) counts[v] = (counts[v] ?? 0) + 1;
    }
    facets[g] = counts;
  }
  const hits = base.filter(x => (anyEd || !isTwin(x.e)) && active.every(([g, vals]) => groupOk(x.e, g, vals)));
  // nome esatto → inizia con → parola intera → contiene → simile → testo (prima i nostri riassunti)
  const full = words.join(" ");
  const nameScore = k => (!k || !words.length ? 9 : k === full ? 0 : k.startsWith(full) ? 1 : k.startsWith(first) ? 2 : ` ${k}`.includes(` ${first}`) ? 3 : 4);
  const score = x => (x.s ??= x.where === "text" ? (x.e.sum ? 6 : 7) : x.where === "near" ? 5 + Math.min(0.9, Math.min(Math.abs(x.e.key.length - full.length), x.e.okey ? Math.abs(x.e.okey.length - full.length) : 99) / 50)
    : Math.min(nameScore(x.e.key), x.e.okey ? nameScore(x.e.okey) + 0.1 : 9) - (x.e.sum ? 0.3 : 0));
  hits.sort(sorter(sort, score));
  // «Tutto»: poche voci per categoria, le categorie con la voce più vicina prima
  let shown = hits;
  if (perKind && kind === "all") {
    const by = new Map();
    for (const h of hits) { const l = by.get(h.e.kind) ?? by.set(h.e.kind, []).get(h.e.kind); if (l.length < perKind) l.push(h); }
    shown = [...by.values()].flat();
  }
  const results = shown.slice(0, perKind && kind === "all" ? Infinity : limit).map(x => {
    const { e, where } = x;
    const out = { ...e, where, exact: words.length > 0 && score(x) < 1 };
    if (where === "text" && words.length) {
      // pezzo di testo intorno alla prima parola trovata (stesse posizioni: norm non cambia la lunghezza delle lettere comuni)
      const n = words.findIndex((w, k) => inText(e, k)), i = n < 0 ? -1 : e.text.search(starts[n]);
      if (i >= 0) out.snippet = (i > 40 ? "…" : "") + e.raw.slice(Math.max(0, i - 40), i + 80).trim() + "…";
    }
    delete out.text; delete out.raw; delete out.tk;
    return out;
  });
  return { results, facets, total: hits.length, kinds: perKindTotal, partial: all.partial };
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
  return { uuid: e.uuid, docName: e.docName, name: e.name, original: e.original, img: e.img, kind: e.kind, meta: e.meta, source: e.source, icon: e.icon, ed: e.ed, own: e.own };
}
/** v0.93.0 — Voce di un nostro riassunto («Regole al volo» della pagina iniziale). */
export async function ruleEntry(title, { quick = true } = {}) {
  return (await searchIndex({ quick })).find(e => e.rule === title) ?? null;
}

/** Parole in qualsiasi ordine, senza accenti; prima chi inizia con la ricerca, poi mondo → regole del mondo → altro. */
export async function search(q, kind = "all", limit = 40, { kinds = null, quick = false, packsOff = excludedPacks() } = {}) {
  if (!norm(q).trim()) return [];
  const res = await query({ text: q, kind, kinds, limit, quick, packsOff });
  res.results.partial = res.partial;
  return res.results;
}

/** Nome italiano nostro, se c'è (dnd5e è solo in inglese): FVEE.PSearch.V.<gruppo>.<valore>. */
const ownLabel = (group, value) => { const k = `FVEE.PSearch.V.${group}.${value}`, t = L(k); return t === k ? null : t; };
const typeLabel = t => ownLabel("type", t) ?? L(CONFIG.Item?.typeLabels?.[t] ?? t);

/** Nome leggibile di un valore di filtro. */
export function facetLabel(group, value) {
  const mine = ownLabel({ itype: "type", ftype: "type" }[group] ?? group, value);
  if (mine) return mine;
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
/** Compendi fuori dalla ricerca: quelli esclusi dal Master per tutti (`searchPacks`) e, per i giocatori, anche quelli nascosti a loro (`playerSearchPacks`). */
export function excludedPacks(user = game.user) {
  const off = new Set();
  for (const key of user?.isGM ? ["searchPacks"] : ["searchPacks", "playerSearchPacks"]) {
    let cfg = {};
    try { cfg = game.settings.get("fvee-core", key) ?? {}; } catch { cfg = {}; }
    for (const [id, on] of Object.entries(cfg)) if (on === false) off.add(id);
  }
  return off;
}

export function allowedKinds(user = game.user) {
  if (user?.isGM) return SEARCH_KINDS.filter(k => k !== "all");
  return PLAYER_KINDS.filter(k => { try { return !!game.settings.get("fvee-core", PLAYER_KIND_SETTING(k)); } catch { return k !== "monster"; } });
}

/** Valori brevi di dnd5e in inglese («1 Minute», «20 ft sphere», «8d6 fire») → italiano. Il resto non cambia. */
const WORDS = { "bonus action": "Azione bonus", reaction: "Reazione", action: "Azione", instantaneous: "Istantanea", touch: "Contatto", self: "Sé stesso", special: "Speciale", "until dispelled": "Finché non viene dissolto",
  "up to": "fino a", concentration: "Concentrazione", creatures: "creature", creature: "creatura", objects: "oggetti", object: "oggetto", unlimited: "Illimitata", any: "qualsiasi", ally: "alleato", enemy: "nemico",
  acid: "acido", bludgeoning: "contundente", cold: "freddo", fire: "fuoco", force: "forza", lightning: "fulmine", necrotic: "necrotico", piercing: "perforante", poison: "veleno", psychic: "psichico", radiant: "radioso", slashing: "tagliente", thunder: "tuono", healing: "cura" };
const SHAPES = { sphere: "sfera", cube: "cubo", cone: "cono", cylinder: "cilindro", line: "linea", radius: "raggio", emanation: "emanazione", square: "quadrato", wall: "muro" };
const TIMES = { minute: ["minuto", "minuti"], hour: ["ora", "ore"], day: ["giorno", "giorni"], round: ["round", "round"], turn: ["turno", "turni"] };
const WORD_RE = new RegExp(`\\b(${Object.keys(WORDS).join("|")})\\b`, "gi");
export const italianValue = v => (typeof v !== "string" ? v : v
  .replace(/([\d./]+ ?(?:ft|m|mi|km)\b\.?)[ -](sphere|cube|cone|cylinder|line|radius|emanation|square|wall)\b/gi, (m, n, k) => `${SHAPES[k.toLowerCase()]} di ${n}`)
  .replace(/\b(\d+) (minute|hour|day|round|turn)s?\b/gi, (m, n, u) => `${n} ${TIMES[u.toLowerCase()][n === "1" ? 0 : 1]}`)
  .replace(WORD_RE, w => WORDS[w.toLowerCase()]));

const sumHtml = sum => `<ul class="fvee-rule-sum">${sum.map(t => `<li>${foundry.utils.escapeHTML(t)}</li>`).join("")}</ul>`;

/** Carica il documento e prepara il riassunto da mostrare (v0.93.0: nome e testo italiani, pagine, riassunti nostri). */
export async function describe(uuid) {
  const all = await searchIndex({ quick: true });
  const title = uuid?.startsWith("fvee-rule:") ? uuid.slice(10) : null;
  const e = all.find(x => x.uuid === uuid) ?? (title ? all.find(x => x.rule === title) : null) ?? null;
  if (title && e && e.uuid !== uuid) return describe(e.uuid);   // intanto la pagina inglese è arrivata
  if (title) return e && { uuid, name: e.name, img: "", icon: e.icon, subtitle: e.meta, facts: [], summary: sumHtml(e.sum), description: "", kind: "journal" };
  const doc = await fromUuid(uuid);
  if (!doc) return null;
  let data;
  if (doc.documentName === "Actor") data = await describeActor(doc);
  else if (doc.documentName === "JournalEntry") data = await describeJournal(doc);
  else if (doc.documentName === "JournalEntryPage") data = await describePage(doc);
  else if (doc.documentName === "Item") data = await describeItem(doc, null);
  if (!data) return null;
  data.uuid = uuid;
  data.documentName = doc.documentName;
  if (game.i18n?.lang === "it") for (const f of data.facts ?? []) f.value = italianValue(f.value);
  if (!e) return data;
  data.kind = e.kind;
  data.original = e.original;
  data.name = e.name;
  if (e.sum) { data.summary = sumHtml(e.sum); data.icon = e.icon; }
  if (e.kind === "spell") data.subtitle = [e.meta, ...(e.f.school ?? []).map(v => facetLabel("school", v))].filter(Boolean).join(" · ");
  else if (["item", "feature", "journal"].includes(e.kind) && e.meta) data.subtitle = e.meta;
  const it = e.original ? await italianText(uuid, e.original) : "";
  if (it) { data.descriptionOriginal = data.description; data.description = await enrich(it, doc); }
  return data;
}

/** Apre la scheda completa; una pagina si apre dentro il suo diario. */
export async function openFull(uuid) {
  const doc = uuid?.startsWith("fvee-rule:") ? null : await fromUuid(uuid);
  if (doc?.documentName === "JournalEntryPage") return doc.parent?.sheet?.render(true, { pageId: doc.id });
  return doc?.sheet?.render(true);
}

/** Mostra il riassunto in chat a tutti (testo già arricchito, nessun dato segreto: i segreti sono esclusi). */
export async function sendToChat(uuid) {
  const mine = uuid?.startsWith("fvee-rule:");
  const doc = mine ? null : await fromUuid(uuid);
  const data = await describe(uuid);
  if (!data || (!doc && !mine)) return;
  const it = data.original && doc ? await italianText(uuid, data.original) : "";
  const TE = foundry.applications.ux.TextEditor.implementation;
  const raw = mine ? "" : it ? it : doc.documentName === "JournalEntryPage" ? pageHtml(doc) : doc.documentName === "JournalEntry"
    ? (doc.pages?.contents ?? []).filter(p => p.type === "text").map(p => p.text?.content ?? "").join("")
    : (doc.system?.description?.value ?? doc.system?.details?.biography?.value ?? "");
  const esc = foundry.utils.escapeHTML;
  const facts = (data.facts ?? []).map(f => `<li><strong>${esc(L(f.label))}:</strong> ${esc(String(f.value))}</li>`).join("");
  const raw_card = `<div class="fvee-chat-card">
    <header>${data.img ? `<img src="${esc(data.img)}" alt="" width="36" height="36">` : ""}
      <div><h3>${esc(data.name)}</h3>${data.subtitle ? `<p>${esc(data.subtitle)}</p>` : ""}</div></header>
    ${facts ? `<ul>${facts}</ul>` : ""}
    <div class="fvee-chat-card__body">${data.summary ?? ""}${raw}</div>
    ${mine ? "" : `<p class="fvee-chat-card__link">@UUID[${uuid}]{${esc(data.name)}}</p>`}
  </div>`;
  // Arricchito UNA volta senza segreti: ciò che è marcato come segreto non arriva ai giocatori
  const enrichedLink = readable(await TE.enrichHTML(raw_card, { secrets: false, relativeTo: doc ?? undefined }));
  return ChatMessage.implementation.create({ content: enrichedLink, speaker: ChatMessage.implementation.getSpeaker({ alias: game.user.name }) });
}
