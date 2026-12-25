/**
 * v0.82.0 — Diario: collegamenti con «@».
 * Nell'editor delle pagine dei diari, scrivendo «@» seguito da qualche lettera compare un menu con personaggi e PNG,
 * luoghi (scene), oggetti e diari che l'utente può vedere. Scegliendo una voce (Invio, Tab o clic) il testo diventa un
 * collegamento di Foundry «@UUID[…]{Nome}», lo stesso che si ottiene trascinando il documento nella pagina.
 * Usa il menu di completamento di Foundry (frecce, Invio, Tab, Esc già gestiti da Foundry).
 * Preferenza del singolo giocatore (`diaryLinks`, accesa di base). Nessun dato salvato oltre al testo della pagina.
 * Il Golem di Ferro: lavora solo mentre si scrive, niente controlli continui.
 */
import { MODULE_ID, flag, hostPref } from "./constants.js";
import { localEntries, addLocal, classify, diary as findDiary } from "./diary-index.js";

const MAX = 8;
/** «@» a inizio riga o dopo uno spazio/parentesi, poi fino a tre parole (senza i segni dei collegamenti). */
const TRIGGER = /(?:^|[\s(«"'])@([^\s@[\]{}]{0,30}(?: [^\s@[\]{}]{1,30}){0,2})$/u;

export const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Voci da proporre: solo i documenti che l'utente può vedere. */
export function candidates(user = game.user) {
  const L = k => game.i18n.localize(k);
  const can = d => d?.testUserPermission?.(user, "LIMITED") ?? false;
  const out = [];
  const add = (docs, kind, order) => { for (const d of docs ?? []) if (d?.name && can(d)) out.push({ uuid: d.uuid, name: d.name, kind, order, pc: d.type === "character" }); };
  for (const d of game.actors ?? []) if (d?.name && can(d)) {
    const pc = d.type === "character";
    out.push({ uuid: d.uuid, name: d.name, kind: L(pc ? "FVEE.Mention.Character" : "FVEE.Mention.Npc"), order: 0, pc });
  }
  // v0.83.0: NPC e luoghi che esistono solo nell'indice del diario
  try { for (const e of localEntries()) out.push({ uuid: e.uuid, name: e.name, kind: L(e.kind === "npc" ? "FVEE.Mention.Npc" : "FVEE.Mention.Place"), order: e.kind === "npc" ? 0 : 1, pc: false }); } catch { /* niente diario */ }
  add(game.scenes, L("FVEE.Mention.Place"), 1);
  add(game.items, L("FVEE.Mention.Item"), 2);
  add(game.journal, L("FVEE.Mention.Journal"), 3);
  return out;
}

/** Le voci migliori per ciò che è stato scritto: prima chi inizia così (anche una parola del nome), poi chi lo contiene. */
export function match(query, list) {
  const q = norm(query).trim();
  const score = c => {
    const n = norm(c.name);
    if (!q) return c.pc ? 0 : 1;
    if (n.startsWith(q)) return 0;
    if (n.split(/[\s'(-]+/).some(w => w.startsWith(q))) return 1;
    if (n.includes(q)) return 2;
    return -1;
  };
  return list.map(c => ({ c, s: score(c) })).filter(x => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.c.order - b.c.order || a.c.name.localeCompare(b.c.name))
    .slice(0, MAX).map(x => x.c);
}

/** v0.83.0 — «Nuovo NPC: Nome» e «Nuovo luogo: Nome» in fondo al menu, se il nome non c'è già e si può scrivere nel diario. */
export function newChoices(query, found, journal) {
  const raw = String(query ?? "").trim().replace(/[{}[\]#]/g, "");
  const name = raw.charAt(0).toLocaleUpperCase() + raw.slice(1);
  if (name.length < 2) return [];
  try { journal ??= findDiary(); } catch { journal = null; }
  if (!journal?.isOwner) return [];
  if (found.some(c => norm(c.name) === norm(name))) return [];
  const L = k => game.i18n.localize(k);
  return [
    { uuid: `fvee-new-npc:${name}`, name, kind: L("FVEE.Mention.NewNpc"), create: "npc" },
    { uuid: `fvee-new-places:${name}`, name, kind: L("FVEE.Mention.NewPlace"), create: "places" }
  ];
}

/** Testo del collegamento di Foundry; i segni che lo romperebbero vengono tolti dal nome. */
export function linkText(uuid, name) {
  return `@UUID[${uuid}]{${String(name).replace(/[{}[\]]/g, "")}}`;
}

export const enabled = () => { try { return game.settings.get(MODULE_ID, "diaryLinks"); } catch { return false; } };

function mentionPlugin() {
  const { Plugin } = foundry.prosemirror;
  let ac = null;        // menu di Foundry, creato alla prima occorrenza
  let range = null;     // {from, to} del testo «@…» da sostituire
  let byUuid = new Map();
  let lastQuery = null;
  const ours = () => ac && ui.autocomplete === ac && ac.element;
  const close = () => { if (ours()) ac.dismiss(); range = null; lastQuery = null; };

  return new Plugin({
    view(view) {
      ac = new foundry.applications.ux.Autocomplete({
        onSelect: async (uuid) => {
          const c = byUuid.get(uuid);
          if (!c || !range) return;
          const r = range;
          range = null; lastQuery = null;
          let target = c.uuid;
          // «Nuovo NPC / Nuovo luogo»: prima si crea la voce nell'indice, poi il collegamento
          if (c.create) {
            target = await addLocal(c.create, c.name).catch(err => { console.warn(`${MODULE_ID} | indice`, err); return null; });
            if (!target) return ui.notifications.warn(game.i18n.localize("FVEE.Mention.NoIndex"));
          }
          const to = view.state.selection.from;
          view.dispatch(view.state.tr.insertText(linkText(target, c.name) + " ", r.from, Math.max(to, r.to)));
          setTimeout(() => view.focus(), 0);
        }
      });
      return {
        update(v, prev) {
          if (prev && prev.doc.eq(v.state.doc) && prev.selection.eq(v.state.selection)) return;
          const sel = v.state.selection;
          if (!sel.empty || !v.hasFocus()) return close();
          const $from = sel.$from;
          const before = $from.parent.textBetween(Math.max(0, $from.parentOffset - 80), $from.parentOffset, null, "￼");
          const m = before.match(TRIGGER);
          if (!m) return close();
          const query = m[1];
          if (query === lastQuery && ours()) return;
          const found = match(query, candidates());
          found.push(...newChoices(query, found));
          if (!found.length) return close();
          lastQuery = query;
          range = { from: sel.from - query.length - 1, to: sel.from };
          byUuid = new Map(found.map(c => [c.uuid, c]));
          const at = v.coordsAtPos(range.from);
          ac.activate(v.dom, found.map(c => ({ identifier: c.uuid, label: c.create ? `${c.kind}: ${c.name}` : `${c.name} · ${c.kind}` })),
            { prefix: query, position: { top: at.bottom + 4, left: at.left } });
          ac.element?.classList.add("fvee-mention");
          ac.select(0);
        },
        destroy() { close(); }
      };
    },
    props: {
      handleDOMEvents: { blur(view, event) { if (!event.relatedTarget?.closest?.("#autocomplete")) setTimeout(() => { if (!view.hasFocus()) close(); }, 150); return false; } }
    }
  });
}

/* ---------------- v0.82.1: il collegamento si vede come un nome, non come codice ---------------- */
const LINK = /@UUID\[([^\]\s]+)\]\{([^}]*)\}/g;

/** Collegamenti presenti in un testo: [{from, to, nameFrom, nameTo, uuid}] (posizioni relative al testo). */
export function findLinks(text) {
  const out = [];
  for (const m of String(text).matchAll(LINK)) {
    if (!m[2]) continue;
    const from = m.index, to = from + m[0].length;
    out.push({ from, to, nameFrom: to - 1 - m[2].length, nameTo: to - 1, uuid: m[1] });
  }
  return out;
}

/** Tipo del documento dal suo uuid (per l'icona): Actor, Scene, Item, JournalEntry… */
export const uuidType = uuid => { const parts = String(uuid).replace(/^Compendium\.[^.]+\.[^.]+\./, "").split("."); return parts.length >= 2 ? parts[parts.length - 2] : parts[0]; };

/**
 * ProseMirror non è esposto con le sue «decorazioni» da Foundry: le classi si ricavano dalla vista stessa
 * (la decorazione del documento e l'insieme vuoto che ogni vista possiede). Se non ci sono, niente aspetto speciale.
 */
function decoClasses(view) {
  try {
    const Decoration = view.docView?.outerDeco?.[0]?.constructor;
    const DecorationSet = view.docView?.innerDeco?.constructor;
    if (typeof Decoration?.inline === "function" && typeof DecorationSet?.create === "function") return { Decoration, DecorationSet };
  } catch { /* niente */ }
  return null;
}

/** Icona: gli NPC e i luoghi solo-indice si mostrano come NPC e luoghi, non come pagine. */
function linkType(uuid) {
  if (String(uuid).includes("#")) { try { const c = classify(uuid); if (c?.local) return c.kind === "npc" ? "Actor" : "Scene"; } catch { /* niente */ } }
  return uuidType(String(uuid).split("#")[0]);
}

function docLinks(doc) {
  const out = [];
  doc.descendants((node, pos) => {
    if (!node.isText) return;
    for (const l of findLinks(node.text)) out.push({ from: pos + l.from, to: pos + l.to, nameFrom: pos + l.nameFrom, nameTo: pos + l.nameTo, uuid: l.uuid });
  });
  return out;
}

function linkLookPlugin() {
  const { Plugin, TextSelection } = foundry.prosemirror;
  let D = null;
  const at = (state, pos) => docLinks(state.doc).find(l => pos > l.from && pos < l.to);
  return new Plugin({
    view(view) { D = decoClasses(view); if (D) setTimeout(() => { if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta("fveeLinks", true)); }, 0); return {}; },
    props: {
      decorations(state) {
        if (!D) return null;
        const decos = [];
        for (const l of docLinks(state.doc)) {
          decos.push(D.Decoration.inline(l.from, l.nameFrom, { class: "fvee-mlink-hide" }));
          decos.push(D.Decoration.inline(l.nameFrom, l.nameTo, { class: "fvee-mlink", "data-type": linkType(l.uuid), "data-uuid": l.uuid, title: game.i18n.localize("FVEE.Mention.Open") }));
          decos.push(D.Decoration.inline(l.nameTo, l.to, { class: "fvee-mlink-hide" }));
        }
        return D.DecorationSet.create(state.doc, decos);
      },
      /** Testo scritto subito prima o dopo un collegamento: lo inseriamo noi, fuori dal codice nascosto. */
      handleTextInput(view, from, to, text) {
        if (!D || from !== to) return false;
        const { TextSelection } = foundry.prosemirror;
        const l = docLinks(view.state.doc).find(k => from >= k.from && from <= k.to);
        if (!l) return false;
        // dopo il nome (anche se il browser ha messo il cursore alla fine del nome) → dopo il collegamento; prima → prima
        const at = from >= l.nameTo ? l.to : from <= l.nameFrom ? l.from : null;
        if (at === null) return false;
        const tr = view.state.tr.insertText(text, at, at);
        tr.setSelection(TextSelection.create(tr.doc, at + text.length));
        view.dispatch(tr);
        return true;
      },
      /** Clic sul nome: apre il documento (come un collegamento vero). */
      handleClick(view, pos, event) {
        const el = event.target?.closest?.(".fvee-mlink");
        if (!D || !el) return false;
        const [base, anchor] = String(el.dataset.uuid).split("#");
        fromUuid(base).then(doc => {
          if (!doc) return ui.notifications.warn(game.i18n.localize("FVEE.Mention.Missing"));
          if (doc.documentName === "JournalEntryPage") doc.parent?.sheet?.render(true, { pageId: doc.id, anchor });
          else if (typeof doc._onClickDocumentLink === "function") doc._onClickDocumentLink(event);
          else doc.sheet?.render(true);
        });
        return true;
      },
      /** Il collegamento si comporta come un blocco unico: frecce lo saltano, Canc/Backspace lo tolgono tutto. */
      handleKeyDown(view, event) {
        if (!D) return false;
        const sel = view.state.selection;
        if (!sel.empty) return false;
        const pos = sel.from, links = docLinks(view.state.doc);
        const ending = links.find(l => l.to === pos), starting = links.find(l => l.from === pos);
        const go = p => { view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, p))); return true; };
        if (event.key === "Backspace" && ending) { view.dispatch(view.state.tr.delete(ending.from, ending.to)); return true; }
        if (event.key === "Delete" && starting) { view.dispatch(view.state.tr.delete(starting.from, starting.to)); return true; }
        // accanto al codice nascosto il browser sbaglia cosa cancellare: lo facciamo noi
        if (event.key === "Backspace" && links.some(l => l.to === pos - 1 || l.from === pos)) { view.dispatch(view.state.tr.delete(pos - 1, pos)); return true; }
        if (event.key === "Delete" && links.some(l => l.from === pos + 1 || l.to === pos)) { view.dispatch(view.state.tr.delete(pos, pos + 1)); return true; }
        if (event.key === "ArrowLeft" && !event.shiftKey && ending) return go(ending.from);
        if (event.key === "ArrowRight" && !event.shiftKey && starting) return go(starting.to);
        return false;
      }
    },
    /** Il cursore non resta mai «dentro» il codice nascosto: va alla fine del collegamento. */
    appendTransaction(trs, oldState, state) {
      if (!D || !trs.some(t => t.selectionSet || t.docChanged)) return null;
      const sel = state.selection;
      if (!sel.empty) return null;
      const l = at(state, sel.from);
      return l ? state.tr.setSelection(TextSelection.create(state.doc, l.to)) : null;
    }
  });
}

export const MentionLinks = {
  register() {
    Hooks.on("createProseMirrorEditor", (uuid, plugins) => {
      if (!enabled()) return;
      if (!/JournalEntryPage/.test(String(uuid ?? ""))) return;   // solo le pagine dei diari
      try {
        // il nostro prima dei tasti di Foundry (così Backspace/Canc tolgono il collegamento intero)
        const rest = Object.entries(plugins);
        for (const [k] of rest) delete plugins[k];
        plugins.fveeLinkLook = linkLookPlugin();
        for (const [k, v] of rest) plugins[k] = v;
        plugins.fveeMentions = mentionPlugin();
      } catch (err) { console.warn(`${MODULE_ID} | collegamenti @`, err); }
    });
  }
};
