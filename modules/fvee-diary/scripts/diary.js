/**
 * Fase 7, passo 5 — Aiuti per il diario dei riassunti, dentro il Diario nativo di Foundry.
 * Lettura (v0.64.0): il diario «Riassunti» in lettura diventa più scorrevole (solo aspetto, niente cambia nei dati).
 * Aiuto 2 (v0.63.0): «Nota veloce» — una riga con l'ora (e il round, in combattimento) in fondo alla pagina di oggi.
 * Aiuto 1 (v0.62.0): «Sessione di oggi». Un diario di gruppo «Riassunti» (uno per mondo, condiviso con tutti
 * come Proprietari) e una pagina per sessione già pronta: data, numero, presenti, Luoghi · Persone ·
 * Cosa è successo · Da ricordare. Se la pagina di oggi c'è già, si apre quella (mai doppioni).
 *
 * Ogni aiuto è una preferenza del singolo giocatore (scope "client", spenta di base).
 * Un giocatore di base non può creare diari (permesso JOURNAL_CREATE dal ruolo Fidato): la prima volta
 * lo chiede al Master collegato con una query di Foundry; il Master lo crea una volta sola.
 */
import { MODULE_ID, flag, hostPref } from "./constants.js";
import { DiaryView } from "./diary-view.js";

const QUERY = `${MODULE_ID}.diaryCreate`;
const L = k => game.i18n.localize(k);
const esc = s => Handlebars.Utils.escapeExpression(String(s ?? ""));

/** Data locale «AAAA-MM-GG»: identifica la sessione di oggi. */
export function dayKey(d = new Date()) {
  const p = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Chi c'è adesso: giocatori collegati con il loro personaggio, poi il Master. */
export function attendees(users = game.users) {
  const on = [...users].filter(u => u.active);
  const players = on.filter(u => !u.isGM).map(u => u.character ? `${u.name} (${u.character.name})` : u.name);
  const gms = on.filter(u => u.isGM).map(u => u.name);
  return { players, gms };
}

/** Contenuto della pagina pronta (HTML del Diario di Foundry; tutto testo scappato). */
export function sessionContent({ dateText, players, gms }) {
  const empty = "<ul><li><p></p></li></ul>";
  const who = [players.length ? players.map(esc).join(", ") : "—", gms.length ? `${esc(L("FVEE.Diary.Master"))}: ${gms.map(esc).join(", ")}` : ""]
    .filter(Boolean).join(" · ");
  return [
    `<p><strong>${esc(L("FVEE.Diary.Date"))}:</strong> ${esc(dateText)}</p>`,
    `<p><strong>${esc(L("FVEE.Diary.Present"))}:</strong> ${who}</p>`,
    `<h2>${esc(L("FVEE.Diary.Places"))}</h2>${empty}`,
    `<h2>${esc(L("FVEE.Diary.People"))}</h2>${empty}`,
    `<h2>${esc(L("FVEE.Diary.Happened"))}</h2><p></p>`,
    `<h2>${esc(L("FVEE.Diary.Remember"))}</h2>${empty}`
  ].join("");
}

/** Riga della nota veloce: «21:14 · Round 3 — testo» (testo scappato). */
export function noteLine(text, { time, round } = {}) {
  const stamp = [time, round ? game.i18n.format("FVEE.Diary.Round", { n: round }) : ""].filter(Boolean).join(" · ");
  return `<p><strong>${esc(stamp)}</strong> — ${esc(text)}</p>`;
}

/** Aggiunge la riga sotto «Note veloci» (in fondo alla pagina; il titolo si crea la prima volta). */
export function appendNote(content, line) {
  const head = `<h2>${esc(L("FVEE.Diary.QuickNotes"))}</h2>`;
  const html = String(content ?? "");
  return html.includes(head) ? html + line : html + head + line;
}

/** Numero della prossima sessione: dopo la più alta già scritta. */
export function nextNumber(pages) {
  return Math.max(0, ...[...pages].map(p => Number(flag(p, "session")) || 0)) + 1;
}

/** Diario «Riassunti» creato da chi può (Master o Fidato): tutti i giocatori Proprietari, così aggiungono pagine. */
async function createDiary() {
  return getDocumentClass("JournalEntry").create({
    name: L("FVEE.Diary.JournalName"),
    ownership: { default: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER },
    flags: { [MODULE_ID]: { diary: true } }
  });
}

/** Il diario appena creato dal Master arriva a questo client poco dopo: lo aspettiamo (al massimo 5 s, senza controlli continui). */
function arrival(id) {
  const now = game.journal.get(id);
  if (now) return Promise.resolve(now);
  return new Promise(resolve => {
    const hook = Hooks.on("createJournalEntry", doc => { if (doc.id === id) { Hooks.off("createJournalEntry", hook); clearTimeout(t); resolve(doc); } });
    const t = setTimeout(() => { Hooks.off("createJournalEntry", hook); resolve(game.journal.get(id) ?? null); }, 5000);
  });
}

/** Sezioni riconosciute dal titolo (italiano e inglese): chiave per colore e icona. */
const SECTIONS = {
  places: ["Luoghi", "Places"], people: ["NPC", "NPCs", "Persone", "People"], happened: ["Cosa è successo", "What happened"],
  remember: ["Da ricordare", "To remember"], notes: ["Note veloci", "Quick notes"]
};
const sectionOf = text => Object.keys(SECTIONS).find(k => SECTIONS[k].includes(String(text ?? "").trim())) ?? null;

/**
 * Solo aspetto, solo in lettura: segna sezioni, riga di data/presenti e note veloci con delle classi.
 * Il contenuto salvato non cambia (in modifica si vede l'editor normale di Foundry).
 */
export function decorateContent(content) {
  if (!content || content.dataset.fveeDiary) return;
  content.dataset.fveeDiary = "1";
  let current = null;
  for (const el of [...content.children]) {
    if (el.tagName === "H2" || el.tagName === "H3") {
      current = sectionOf(el.textContent);
      el.classList.add("fvee-dsec");
      if (current) el.classList.add(`fvee-dsec--${current}`);
      continue;
    }
    const lead = el.tagName === "P" && el.firstElementChild?.tagName === "STRONG" && el.firstChild === el.firstElementChild;
    if (!current && lead) el.classList.add("fvee-dmeta");                      // «Data: …», «Presenti: …» in cima
    else if (current === "notes" && lead) el.classList.add("fvee-dnote");      // «21:14 · Round 3 — …»
    else if (current) el.classList.add(`fvee-dbody--${current}`);
  }
}

/**
 * v0.84.0 — «La volta scorsa»: le voci di «Da ricordare» di una pagina (HTML), senza le righe vuote.
 * Restituisce l'HTML delle voci (lista o paragrafi) oppure "" se non c'è nulla.
 */
export function rememberHtml(html) {
  const box = document.createElement("div");
  box.innerHTML = String(html ?? "");
  const out = [];
  let inside = false;
  for (const el of [...box.children]) {
    if (el.tagName === "H2" || el.tagName === "H3") { if (inside) break; inside = sectionOf(el.textContent) === "remember"; continue; }
    if (!inside) continue;
    if (el.tagName === "UL" || el.tagName === "OL") for (const li of [...el.querySelectorAll(":scope > li")]) { if (li.textContent.trim()) out.push(`<li>${li.innerHTML}</li>`); }
    else if (el.textContent.trim()) out.push(`<li>${el.innerHTML}</li>`);
  }
  return out.length ? `<ul>${out.join("")}</ul>` : "";
}

/** La sessione prima di questa (numero più alto sotto il suo). */
export function previousSession(page) {
  const n = Number(flag(page, "session")) || 0;
  if (!n || !page.parent) return null;
  let best = null;
  for (const p of page.parent.pages) {
    const k = Number(flag(p, "session")) || 0;
    if (k && k < n && (!best || k > best.k)) best = { k, p };
  }
  return best?.p ?? null;
}

/** Riquadro in cima alla pagina, solo in lettura (il testo salvato non cambia). */
export async function lastTimeBox(content, page) {
  content.querySelector(":scope > .fvee-lasttime")?.remove();
  const prev = previousSession(page);
  const items = prev && prev.testUserPermission?.(game.user, "OBSERVER") ? rememberHtml(prev.text?.content) : "";
  if (!items) return;
  const enriched = await foundry.applications.ux.TextEditor.implementation.enrichHTML(items, { relativeTo: prev, secrets: prev.isOwner });
  if (!content.isConnected || content.querySelector(":scope > .fvee-lasttime")) return;
  const box = document.createElement("aside");
  box.className = "fvee-lasttime";
  box.setAttribute("aria-label", L("FVEE.Diary.LastTime"));
  box.innerHTML = `<p class="fvee-lasttime__head"><i class="fa-solid fa-hourglass-half" aria-hidden="true"></i> <strong>${esc(L("FVEE.Diary.LastTime"))}</strong>
    <button type="button" class="fvee-lasttime__open" data-tooltip="${esc(L("FVEE.Diary.LastTimeOpen"))}" aria-label="${esc(L("FVEE.Diary.LastTimeOpen"))}">${esc(game.i18n.format("FVEE.Diary.LastTimeFrom", { name: prev.name }))}</button></p>${enriched}`;
  box.querySelector(".fvee-lasttime__open").addEventListener("click", () => prev.parent.sheet.render(true, { pageId: prev.id }));
  content.prepend(box);
}

const NARROW_REM = 40;
const narrowMq = typeof matchMedia === "function" ? matchMedia(`(max-width: ${NARROW_REM}rem)`) : null;
/** Stretta se lo è lo schermo o la finestra (Foundry impone 680 px minimi al Diario: sul telefono si tolgono). */
function narrowCheck(root) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const on = root.classList.contains("fvee-diary") && (!!narrowMq?.matches || root.offsetWidth < NARROW_REM * rem);
  root.classList.toggle("fvee-diary--narrow", on);
}
narrowMq?.addEventListener?.("change", () => document.querySelectorAll(".fvee-diary").forEach(narrowCheck));

export const Diary = {
  /** Il diario di gruppo, se esiste. */
  find() {
    return game.journal?.find(j => flag(j, "diary")) ?? null;
  },

  /** Esiste o si crea: da sé (Master o Fidato) oppure chiedendolo al Master collegato. */
  async ensure() {
    const found = this.find();
    if (found) return found;
    if (game.user.can("JOURNAL_CREATE")) return createDiary();
    const gm = game.users.activeGM;
    if (!gm) { ui.notifications.warn(L("FVEE.Diary.NeedGm")); return null; }
    try {
      const id = await gm.query(QUERY, {}, { timeout: 15000 });
      return id ? arrival(id) : null;
    } catch (err) {
      console.warn(`${MODULE_ID} | diario`, err);
      ui.notifications.warn(L("FVEE.Diary.NeedGm"));
      return null;
    }
  },

  /** La pagina della sessione di oggi, se c'è già. */
  todayPage(journal = this.find()) {
    const key = dayKey();
    return journal?.pages.find(p => flag(p, "date") === key) ?? null;
  },

  /** v1.1.0 — «Diario» dal menu EE: apre «Riassunti» sulle schede delle sessioni (o com'è, se la vista a schede è spenta). */
  async openHome() {
    const journal = await this.ensure();
    if (!journal) return null;
    const sheet = journal.sheet;
    if (sheet._fveeView) { sheet._fveeView.mode = "home"; sheet._fveeView.keepMode = true; }
    await sheet.render({ force: true });
    if (sheet._fveeView) { sheet._fveeView.mode = "home"; }
    return journal;
  },

  /** «Sessione di oggi»: apre la pagina di oggi o la crea già pronta, poi la mostra nel Diario. */
  async openToday() {
    const page = await this.today();
    if (page) page.parent.sheet.render({ force: true, pageId: page.id });
    return page;
  },

  /** La pagina di oggi: c'è già oppure si crea pronta (senza aprirla). */
  async today() {
    const journal = await this.ensure();
    if (!journal) return null;
    let page = this.todayPage(journal);
    if (!page) {
      if (!journal.isOwner) { ui.notifications.warn(L("FVEE.Diary.NotOwner")); return null; }
      const now = new Date();
      const n = nextNumber(journal.pages.filter(p => flag(p, "session")));
      const dateText = now.toLocaleDateString(game.i18n.lang, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const sort = Math.max(0, ...journal.pages.map(p => p.sort)) + CONST.SORT_INTEGER_DENSITY;
      [page] = await journal.createEmbeddedDocuments("JournalEntryPage", [{
        name: game.i18n.format("FVEE.Diary.PageName", { n, date: now.toLocaleDateString(game.i18n.lang) }),
        type: "text", sort,
        text: { content: sessionContent({ dateText, ...attendees() }) },
        flags: { [MODULE_ID]: { session: n, date: dayKey(now) } }
      }]);
    }
    return page;
  },

  /**
   * «Nota veloce»: una riga, Invio e via. Va in fondo alla pagina di oggi (sotto «Note veloci»), con l'ora e,
   * se c'è un combattimento in corso, il round. Il Diario non si apre: si continua a giocare.
   */
  async quickNote() {
    const now = new Date();
    const combat = game.combats?.active;
    const round = combat?.started ? combat.round : 0;
    const time = now.toLocaleTimeString(game.i18n.lang, { hour: "2-digit", minute: "2-digit" });
    const stamp = [time, round ? game.i18n.format("FVEE.Diary.Round", { n: round }) : ""].filter(Boolean).join(" · ");
    const res = await foundry.applications.api.DialogV2.input({
      window: { title: "FVEE.Diary.QuickNote", icon: "fa-solid fa-feather-pointed" },
      position: { width: Math.min(520, (window.visualViewport?.width ?? window.innerWidth) - 16) },
      classes: ["fvee-mapask", "fvee-quicknote"],
      content: `<label class="fvee-quicknote__label" for="fvee-quicknote-text">${esc(stamp)}</label>
        <input id="fvee-quicknote-text" type="text" name="note" maxlength="500" autocomplete="off" autofocus
          placeholder="${esc(L("FVEE.Diary.QuickNotePlaceholder"))}" aria-describedby="fvee-quicknote-hint">
        <p id="fvee-quicknote-hint" class="hint">${esc(L("FVEE.Diary.QuickNoteHint"))}</p>`,
      ok: { label: "FVEE.Diary.QuickNoteSave", icon: "fa-solid fa-check" },
      rejectClose: false
    });
    const text = String(res?.note ?? "").trim();
    if (!text) return null;   // chiusa o vuota: niente da scrivere
    const page = await this.today();
    if (!page) return null;
    await page.update({ "text.content": appendNote(page.text?.content, noteLine(text, { time, round })) });
    ui.notifications.info(game.i18n.format("FVEE.Diary.QuickNoteDone", { page: page.name }));
    return page;
  },

  /** Pulsanti in cima al Diario: ciascuno solo per chi ha acceso quell'aiuto. */
  decorate(app, element) {
    const root = element instanceof HTMLElement ? element : element?.[0];
    root?.querySelector(".fvee-diary-bar")?.remove();
    const header = root?.querySelector(".directory-header");
    if (!header) return;
    const make = (cls, icon, label, tip, run) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = cls;
      btn.innerHTML = `<i class="${icon}" inert></i> <span>${esc(label)}</span>`;
      btn.dataset.tooltip = tip;
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        try { await run(); } finally { btn.disabled = false; }
      });
      return btn;
    };
    const btns = [];
    if (game.settings.get(MODULE_ID, "diarySessionPage")) btns.push(make("fvee-diary-today", "fa-solid fa-book-open-reader", L("FVEE.Diary.Today"), L("FVEE.Diary.TodayHint"), () => this.openToday()));
    if (game.settings.get(MODULE_ID, "diaryQuickNote")) btns.push(make("fvee-diary-note", "fa-solid fa-feather-pointed", L("FVEE.Diary.QuickNote"), L("FVEE.Diary.QuickNoteTip"), () => this.quickNote()));
    if (!btns.length) return;
    const bar = document.createElement("div");
    bar.className = "fvee-diary-bar";
    bar.append(...btns);
    header.prepend(bar);
  },

  /** Il diario «Riassunti» aperto: classe sul foglio e pagine segnate (solo se il giocatore lo vuole). */
  styleSheet(app, element, context, options = {}) {
    const root = element instanceof HTMLElement ? element : app?.element;
    if (!root) return;
    const on = !!flag(app?.document, "diary") && game.settings.get(MODULE_ID, "diaryReadable") !== false;
    root.classList.toggle("fvee-diary", on);
    // preferenze di accessibilità del giocatore anche qui (alto contrasto, font leggibile, ingrandimento)
    const g = hostPref, a11y = on && !!g("a11yEnabled");   // preferenze del modulo principale, se c'è
    root.classList.toggle("fvee-diary--hc", a11y && !!g("highContrast"));
    root.classList.toggle("fvee-diary--readable", a11y && !!g("readableFont"));
    root.style.setProperty("--fvee-diary-scale", String(a11y ? Math.max(1, Number(g("uiScale")) / 100 || 1) : 1));
    // Finestra o schermo stretti (telefono): l'indice va sopra il foglio. Si misura solo quando cambia (niente controlli continui).
    if (on && !root._fveeDiaryRO && typeof ResizeObserver === "function") {
      root._fveeDiaryRO = new ResizeObserver(() => narrowCheck(root));
      root._fveeDiaryRO.observe(root);
    }
    narrowCheck(root);
    if (!on) { root.classList.remove("fvee-diary--narrow"); DiaryView.remove(root); return; }
    const cards = game.settings.get(MODULE_ID, "diaryCards") !== false;
    // v1.1.0 — sul telefono il diario a schede si apre a tutto schermo (solo la posizione della finestra)
    if (cards && options.isFirstRender && narrowMq?.matches) {
      const vv = window.visualViewport;
      app.setPosition({ left: 0, top: 0, width: Math.round(vv?.width ?? window.innerWidth), height: Math.round(vv?.height ?? window.innerHeight) });
    }
    for (const c of root.querySelectorAll(".journal-entry-page .journal-page-content")) decorateContent(c);
    // pagine fatte dal modulo (Linea del tempo, NPC, Luoghi): aspetto da indice
    for (const art of root.querySelectorAll(".journal-entry-page[data-page-id]")) art.classList.toggle("fvee-dindex", !!flag(app.document.pages.get(art.dataset.pageId), "index"));
    // «La volta scorsa» (preferenza del giocatore)
    if (cards) { DiaryView.apply(app, root, options); return; }
    DiaryView.remove(root);
    if (game.settings.get(MODULE_ID, "diaryLastTime") === false) return;
    for (const art of root.querySelectorAll(".journal-entry-page[data-page-id]")) {
      const page = app.document.pages.get(art.dataset.pageId);
      const c = art.querySelector(".journal-page-content");
      if (flag(page, "session") && c) lastTimeBox(c, page).catch(err => console.warn(`${MODULE_ID} | la volta scorsa`, err));
    }
  },

  register() {
    // Sul Master: crea il diario quando un giocatore lo chiede (una volta sola; se c'è già, lo restituisce)
    CONFIG.queries[QUERY] = async () => {
      if (!game.user.isGM) throw new Error("Only a GM can create the diary");
      return (this.find() ?? await createDiary())?.id ?? null;
    };
    Hooks.on("renderJournalDirectory", (app, element) => this.decorate(app, element));
    // Lettura più scorrevole del diario «Riassunti» (preferenza del giocatore, accesa di base)
    Hooks.on("renderJournalEntrySheet", (app, element, context, options) => this.styleSheet(app, element, context, options));
    // Tasto per la nota veloce (nessun tasto di base: lo sceglie chi vuole, in Configura i comandi)
    game.keybindings.register(MODULE_ID, "diaryQuickNote", {
      name: "FVEE.Diary.QuickNoteKey", hint: "FVEE.Diary.QuickNoteKeyHint", editable: [],
      onDown: () => { if (!game.settings.get(MODULE_ID, "diaryQuickNote")) return false; this.quickNote(); return true; }
    });
  }
};
