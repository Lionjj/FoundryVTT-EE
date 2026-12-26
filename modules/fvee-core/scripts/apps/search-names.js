/**
 * v0.93.0 — Nomi e testi italiani per la ricerca, letti dal modulo «dnd5e-it-translation» se è INSTALLATO
 * (anche se è spento: i suoi file sono serviti lo stesso). Solo lettura: niente viene copiato né acceso nel mondo.
 * Senza quel modulo, o con un file che non si legge, resta tutto in inglese.
 */
const MOD = "dnd5e-it-translation";
/** Compendio → file da consultare: prima il suo (per id), poi quello dell'altra edizione (per nome inglese). */
const FILES = {
  spells24: ["spells24", "spells"], spells: ["spells"], equipment24: ["equipment24", "items"], items: ["items"], tradegoods: ["tradegoods"],
  classes24: ["classes24", "classfeatures", "classes", "subclasses"], classes: ["classes"], subclasses: ["subclasses"], classfeatures: ["classfeatures"],
  origins24: ["origins24", "races", "backgrounds"], races: ["races"], backgrounds: ["backgrounds"], feats24: ["feats24"],
  actors24: ["actors24", "monsters"], monsters: ["monsters"], heroes: ["heroes"]
};
/** La lingua è l'italiano e il modulo di traduzione c'è (con Babele acceso i nomi arrivano già tradotti). */
export function hasItalianSource() {
  try { return game.i18n?.lang === "it" && !!game.modules?.get?.(MOD) && !game.modules.get("babele")?.active; } catch { return false; }
}
async function load(file) {
  try {
    const path = `modules/${MOD}/compendium/dnd5e.${file}.json`;
    const r = await fetch(foundry.utils.getRoute?.(path) ?? path);
    return r.ok ? ((await r.json())?.entries ?? {}) : {};
  } catch { return {}; }
}
const isIt = (x, en) => typeof x?.name === "string" && x.name.trim() && x.name.trim() !== en;
const lower = o => { const m = new Map(); for (const [k, v] of Object.entries(o)) m.set(k.toLowerCase(), v); return m; };

/** Funzione (compendio, voce) → {name, html} | null. I file grandi non restano in memoria: si tiene solo ciò che serve all'indice. */
export async function italianNames(packIds) {
  if (!hasItalianSource()) return () => null;
  const need = new Set(packIds.filter(p => p.startsWith("dnd5e.")).flatMap(p => FILES[p.slice(6)] ?? []));
  const data = new Map(await Promise.all([...need].map(async f => [f, await load(f)])));
  const byName = new Map();
  const names = f => { if (!byName.has(f)) byName.set(f, lower(data.get(f) ?? {})); return byName.get(f); };
  return (packId, e) => {
    const [own, ...others] = FILES[packId?.slice(6)] ?? [];
    if (!own || !packId.startsWith("dnd5e.")) return null;
    const x = data.get(own)?.[e._id] ?? names(own).get(e.name.toLowerCase());
    if (isIt(x, e.name)) return { name: x.name.trim(), html: typeof x.description === "string" ? x.description : "" };
    // dall'altra edizione solo il nome: le regole possono essere cambiate
    for (const f of others) { const y = names(f).get(e.name.toLowerCase()); if (isIt(y, e.name)) return { name: y.name.trim(), html: "" }; }
    return null;
  };
}

/** L'ultimo file aperto resta pronto: si leggono spesso più voci dello stesso compendio. */
let LAST = { file: null, data: null };
const recent = file => { if (LAST.file !== file) LAST = { file, data: load(file) }; return LAST.data; };

/** Testo italiano di una voce dei compendi di dnd5e (quando la si apre). Stringa vuota se non c'è. */
export async function italianText(uuid, name) {
  const m = /^Compendium\.dnd5e\.(\w+)\.\w+\.(\w+)$/.exec(uuid ?? "");
  const own = m && FILES[m[1]]?.[0];
  if (!own || !hasItalianSource()) return "";
  const all = await recent(own);
  const x = all[m[2]] ?? all[name];
  return isIt(x, name) && typeof x.description === "string" ? x.description : "";
}

/** Distanza tra due parole (lettere cambiate, mancanti, in più o scambiate), fermandosi oltre `max`. */
export function distance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v; if (v < low) low = v;
    }
    if (low > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
/** «firebol» ≈ «fire bolt»: un errore, due se la parola ha più di 7 lettere. Le parole corte devono essere giuste. */
export function almost(word, tokens) {
  if (word.length < 4) return tokens.some(t => t.startsWith(word));
  const max = word.length > 7 ? 2 : 1;
  return tokens.some(t => distance(word, t, max) <= max || (t.length > word.length && distance(word, t.slice(0, word.length), max) <= max));
}
