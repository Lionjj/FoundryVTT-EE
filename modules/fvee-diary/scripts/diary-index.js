/**
 * v0.83.0 — Diario «Riassunti»: pagine «NPC» e «Luoghi» che si aggiornano da sole (v0.85.0: anche «Linea del tempo»).
 * Raccolgono chi e cosa è citato con «@» nelle pagine delle sessioni, con le sessioni in cui compare.
 * Gli NPC e i luoghi che non esistono in Foundry («Nuovo NPC: Nome» nel menu «@») vivono solo qui: il collegamento
 * punta al loro titolo nella pagina dell'indice (@UUID[pagina#titolo]{Nome}).
 * Scrive solo il client che ha appena salvato una sessione (ed è Proprietario del diario): niente doppioni, niente controlli continui.
 */
import { MODULE_ID, flag, hostPref } from "./constants.js";
import { findLinks } from "./mention-links.js";

const L = k => game.i18n.localize(k);
const esc = s => Handlebars.Utils.escapeExpression(String(s ?? ""));
export const KINDS = ["npc", "places"];
const NAME_KEY = { npc: "FVEE.Diary.IndexNpc", places: "FVEE.Diary.IndexPlaces", timeline: "FVEE.Diary.Timeline" };
const SORT_STEP = { timeline: 3, npc: 2, places: 1 };

export const diary = () => game.journal?.find(j => flag(j, "diary")) ?? null;
export const indexPage = (journal, kind) => journal?.pages.find(p => flag(p, "index") === kind) ?? null;
export const slugOf = name => foundry.documents.JournalEntryPage.slugifyHeading(String(name));

/** Che cosa è un collegamento: NPC, luogo o niente (personaggi dei giocatori, oggetti, diari restano fuori). */
export function classify(uuid, journal = diary()) {
  const [base, anchor] = String(uuid).split("#");
  for (const kind of KINDS) {
    const p = indexPage(journal, kind);
    if (p && base === p.uuid && anchor) return { kind, local: true, key: `${kind}#${anchor}` };
  }
  const doc = fromUuidSync(base, { strict: false });
  if (doc?.documentName === "Actor") return doc.type === "character" ? null : { kind: "npc", local: false, key: base, name: doc.name };
  if (doc?.documentName === "Scene") return { kind: "places", local: false, key: base, name: doc.name };
  return null;
}

/** Citazioni nelle pagine delle sessioni, per tipo: Map(key → {name, uuid, local, sessions:[{n, uuid, name}]}). */
export function collect(journal = diary()) {
  const out = { npc: new Map(), places: new Map(), sessions: [] };
  const sessions = journal ? journal.pages.filter(p => flag(p, "session")).sort((a, b) => (flag(a, "session") ?? 0) - (flag(b, "session") ?? 0)) : [];
  for (const page of sessions) {
    const text = page.text?.content ?? "";
    const row = { n: flag(page, "session"), uuid: page.uuid, name: page.name, present: presentOf(text), npc: [], places: [] };
    out.sessions.push(row);
    for (const l of findLinks(text)) {
      const c = classify(l.uuid, journal);
      if (!c) continue;
      const label = text.slice(l.nameFrom, l.nameTo);
      const e = out[c.kind].get(c.key) ?? { name: c.name ?? label, uuid: l.uuid.split("#")[0], local: c.local, sessions: [] };
      if (!e.sessions.some(s => s.uuid === page.uuid)) e.sessions.push({ n: flag(page, "session"), uuid: page.uuid, name: page.name });
      out[c.kind].set(c.key, e);
      if (!row[c.kind].some(x => x.key === c.key)) row[c.kind].push({ key: c.key, uuid: l.uuid, name: e.name });
    }
  }
  return out;
}

/** «Presenti: …» della pagina di sessione, come testo semplice. */
export function presentOf(html) {
  const label = String(L("FVEE.Diary.Present")).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = String(html ?? "").match(new RegExp(`<strong>\\s*${label}\\s*:?\\s*</strong>\\s*:?\\s*([^<]*)`, "i"));
  const t = (m?.[1] ?? "").replace(/&nbsp;/g, " ").trim().replace(/^—\s*·\s*/, "");
  return t && t !== "—" ? t : "";   // già testo HTML sicuro (senza tag): non va riscappato
}

const clean = n => String(n).replace(/[{}[\]]/g, "");
/** v0.85.0 — Linea del tempo: una riga per sessione, dalla prima all'ultima. */
export function renderTimeline(sessions) {
  const head = `<p><em>${esc(L("FVEE.Diary.TimelineHint"))}</em></p>`;
  if (!sessions.length) return head + `<p>${esc(L("FVEE.Diary.TimelineEmpty"))}</p>`;
  const links = list => list.map(x => `@UUID[${x.uuid}]{${clean(x.name)}}`).join(", ");
  return head + "<ol>" + sessions.map(r => {
    const lines = [`<p><strong>@UUID[${r.uuid}]{${clean(r.name)}}</strong></p>`];
    if (r.present) lines.push(`<p>${esc(L("FVEE.Diary.Present"))}: ${r.present}</p>`);
    if (r.places.length) lines.push(`<p>${esc(L("FVEE.Diary.IndexPlaces"))}: ${links(r.places)}</p>`);
    if (r.npc.length) lines.push(`<p>${esc(L("FVEE.Diary.IndexNpc"))}: ${links(r.npc)}</p>`);
    return `<li>${lines.join("")}</li>`;
  }).join("") + "</ol>";
}

/** Testo della pagina dell'indice. */
export function render(kind, entries) {
  const list = [...entries.values()].sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
  const head = `<p><em>${esc(L("FVEE.Diary.IndexHint"))}</em></p>`;
  if (!list.length) return head + `<p>${esc(L(kind === "npc" ? "FVEE.Diary.IndexEmptyNpc" : "FVEE.Diary.IndexEmptyPlaces"))}</p>`;
  return head + list.map(e => {
    const where = e.sessions.map(s => `@UUID[${s.uuid}]{${L("FVEE.Diary.SessionShort")} ${s.n}}`).join(", ");
    const open = e.local ? "" : `@UUID[${e.uuid}]{${e.name.replace(/[{}[\]]/g, "")}} · `;
    return `<h3>${esc(e.name)}</h3><p>${open}${esc(L("FVEE.Diary.MentionedIn"))}: ${where}</p>`;
  }).join("");
}

/** Nomi solo-indice (per il menu «@»): [{uuid, name, kind}]. */
export function localEntries(journal = diary()) {
  const out = [];
  for (const kind of KINDS) {
    const p = indexPage(journal, kind);
    for (const e of flag(p, "entries") ?? []) out.push({ uuid: `${p.uuid}#${e.slug}`, name: e.name, kind });
  }
  return out;
}

/** La pagina dell'indice: c'è o si crea (in cima al diario). */
export async function ensureIndexPage(journal, kind) {
  const found = indexPage(journal, kind);
  if (found || !journal?.isOwner) return found;
  const sort = Math.min(0, ...journal.pages.map(p => p.sort)) - CONST.SORT_INTEGER_DENSITY * SORT_STEP[kind];
  const [page] = await journal.createEmbeddedDocuments("JournalEntryPage", [{
    name: L(NAME_KEY[kind]), type: "text", sort,
    text: { content: kind === "timeline" ? renderTimeline([]) : render(kind, new Map()) },
    flags: { [MODULE_ID]: { index: kind, entries: [] } }
  }]);
  return page;
}

/** Aggiunge subito un nome solo-indice (così il menu «@» lo propone già). */
export async function addLocal(kind, name) {
  const journal = diary();
  const page = await ensureIndexPage(journal, kind);
  if (!page) return null;
  const slug = slugOf(name);
  const entries = flag(page, "entries") ?? [];
  if (!entries.some(e => e.slug === slug)) await page.setFlag(MODULE_ID, "entries", [...entries, { name, slug }]);
  return `${page.uuid}#${slug}`;
}

/** Rifà le pagine NPC e Luoghi; scrive solo se qualcosa è cambiato. */
export async function rebuild(journal = diary()) {
  if (!journal?.isOwner) return;
  const all = collect(journal);
  for (const kind of KINDS) {
    const entries = all[kind];
    let page = indexPage(journal, kind);
    if (!page && !entries.size) continue;
    page ??= await ensureIndexPage(journal, kind);
    if (!page) continue;
    const content = render(kind, entries);
    const keep = (flag(page, "entries") ?? []);
    const locals = [...entries.values()].filter(e => e.local).map(e => ({ name: e.name, slug: slugOf(e.name) }));
    // i nomi appena creati e non ancora salvati in una sessione restano proposti nel menu
    for (const k of keep) if (!locals.some(e => e.slug === k.slug)) locals.push(k);
    const changes = {};
    if (page.text?.content !== content) changes["text.content"] = content;
    if (JSON.stringify(keep) !== JSON.stringify(locals)) changes[`flags.${MODULE_ID}.entries`] = locals;
    if (Object.keys(changes).length) await page.update(changes);
  }
  // Linea del tempo: c'è appena esiste una sessione
  if (all.sessions.length) {
    const page = indexPage(journal, "timeline") ?? await ensureIndexPage(journal, "timeline");
    const content = renderTimeline(all.sessions);
    if (page && page.text?.content !== content) await page.update({ "text.content": content });
  }
}

let timer = null;
export const DiaryIndex = {
  register() {
    const touch = (page, userId) => {
      if (userId !== game.user.id || !flag(page?.parent, "diary") || !flag(page, "session")) return;
      clearTimeout(timer);
      timer = setTimeout(() => rebuild(page.parent).catch(err => console.warn(`${MODULE_ID} | indice del diario`, err)), 1200);
    };
    Hooks.on("updateJournalEntryPage", (page, change, opts, userId) => { if ("text" in change || "name" in change) touch(page, userId); });
    Hooks.on("createJournalEntryPage", (page, opts, userId) => touch(page, userId));
    Hooks.on("deleteJournalEntryPage", (page, opts, userId) => touch(page, userId));
  }
};
