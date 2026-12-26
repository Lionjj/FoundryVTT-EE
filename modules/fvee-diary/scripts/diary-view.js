/**
 * v1.1.0 — «Diario a schede» (F + E + G), solo per chi l'ha acceso (preferenza `diaryCards`, per dispositivo).
 * F: il diario si apre sulle schede delle sessioni, dalla più recente.  E: dentro una sessione il riquadro «In questa pagina».
 * G: NPC e Luoghi come galleria con «visto in» e la frase.  R2: una casella che filtra e, nella pagina, colora le parole trovate.
 * È solo VISTA: si ricostruisce a ogni disegno della finestra; nel mondo non si salva nulla di nuovo.
 * L'indice di Foundry a sinistra resta nel codice della finestra ma è nascosto (CSS): si naviga con le schede in alto.
 */
import { MODULE_ID, flag } from "./constants.js";
import { collect, localEntries, indexPage, addLocal, classify } from "./diary-index.js";
import { findLinks } from "./mention-links.js";
import { plainText, snippet, matches, highlight } from "./diary-search.js";
import { rememberHtml, dayKey, lastTimeBox, Diary } from "./diary.js";

const L = k => game.i18n.localize(k);
const F = (k, d) => game.i18n.format(k, d);
const esc = s => Handlebars.Utils.escapeExpression(String(s ?? ""));
export const TABS = ["sessions", "npc", "places", "timeline"];
const TAB_LABEL = { sessions: "FVEE.Diary.TabSessions", npc: "FVEE.Diary.IndexNpc", places: "FVEE.Diary.IndexPlaces", timeline: "FVEE.Diary.Timeline" };
const SEARCH_DELAY = 180;

/** Stato della vista (in memoria, per finestra): modo «home» (schede) o «page» (una pagina aperta). */
export function viewState(app) {
  return (app._fveeView ??= { mode: "home", tab: "sessions", sel: null, query: "", cur: 0 });
}

const canRead = page => page?.testUserPermission?.(game.user, "OBSERVER") ?? false;
const pageOf = (journal, uuid) => journal.pages.find(p => p.uuid === uuid) ?? null;
const shape = kind => `<span class="fvee-dshape fvee-dshape--${kind}" aria-hidden="true"></span>`;

/** Che tipo di pagina è: sessione, indice (npc/places/timeline) o libera. */
export function pageKind(page) {
  if (flag(page, "session")) return "sessions";
  const idx = flag(page, "index");
  return TABS.includes(idx) ? idx : "other";
}

/** Le voci di «Da ricordare» come testo semplice (per la scheda della sessione). */
export function rememberText(html) {
  const box = rememberHtml(html);
  if (!box) return [];
  return [...box.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => plainText(m[1])).filter(Boolean);
}

/** NPC o Luoghi: citati (con le sessioni) + quelli creati nell'indice e non ancora citati. */
export function entriesOf(data, kind, locals = []) {
  const out = new Map(data[kind]);
  for (const e of locals) {
    if (e.kind !== kind) continue;
    const key = `${kind}#${e.uuid.split("#")[1]}`;
    if (!out.has(key)) out.set(key, { name: e.name, uuid: e.uuid.split("#")[0], local: true, sessions: [] });
  }
  return [...out.entries()].map(([key, e]) => ({ key, ...e }))
    .sort((a, b) => a.name.localeCompare(b.name, game.i18n?.lang ?? "it"));
}

/** La frase della sessione in cui compare quella voce (la prima citazione). */
function phraseIn(page, key, journal) {
  const text = page?.text?.content ?? "";
  for (const l of findLinks(text)) if (classify(l.uuid, journal)?.key === key) return snippet(text, l.from, l.to);
  return "";
}

/** Ritratto dell'attore o immagine della scena, se c'è; altrimenti niente (si mostra l'iniziale). */
function portraitOf(e) {
  if (e.local) return null;
  const doc = fromUuidSync(e.uuid, { strict: false });
  const src = doc?.documentName === "Scene" ? (doc.thumb ?? doc.background?.src) : doc?.img;
  return src && !/mystery-man/.test(src) ? src : null;
}

/* ------------------------------------------------------------------ disegno ------------------------------------------------------------------ */

function bar(app, st) {
  const journal = app.document;
  const tabs = TABS.map(t => {
    const on = st.tab === t;   // anche con una pagina aperta: si vede da dove si viene, e niente si sposta
    return `<button type="button" role="tab" class="fvee-dtab" data-tab="${t}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${t === "sessions" ? "" : shape(t)}<span>${esc(L(TAB_LABEL[t]))}</span></button>`;
  }).join("");
  const today = journal.isOwner ? `<button type="button" class="fvee-dbar__today" data-dact="today"><i class="fa-solid fa-plus" inert></i> <span>${esc(L("FVEE.Diary.TodayShort"))}</span></button>` : "";
  const el = document.createElement("div");
  el.className = "fvee-dbar";
  // v1.1.2: la barra è uguale in ogni scheda e in ogni pagina (niente compare o sparisce): «indietro» sta in cima alla pagina,
  // contatore e frecce della ricerca dentro la casella (regola dell'utente: i comandi non si spostano)
  el.innerHTML = `<div class="fvee-dtabs" role="tablist" aria-label="${esc(L("FVEE.Diary.Sections"))}">${tabs}</div>
    <div class="fvee-dfind" role="search">
      <div class="fvee-dfind__box"><i class="fa-solid fa-magnifying-glass" inert></i>
        <input type="search" class="fvee-dfind__q" value="${esc(st.query)}" autocomplete="off" placeholder="${esc(L("FVEE.Diary.SearchShort"))}" aria-label="${esc(L("FVEE.Diary.SearchPlaceholder"))}">
      <span class="fvee-dfind__count" aria-live="polite"></span>
      <button type="button" class="fvee-dfind__step" data-dact="prev" aria-label="${esc(L("FVEE.Diary.SearchPrev"))}" data-tooltip="${esc(L("FVEE.Diary.SearchPrev"))}" hidden><i class="fa-solid fa-chevron-up" inert></i></button>
      <button type="button" class="fvee-dfind__step" data-dact="next" aria-label="${esc(L("FVEE.Diary.SearchNext"))}" data-tooltip="${esc(L("FVEE.Diary.SearchNext"))}" hidden><i class="fa-solid fa-chevron-down" inert></i></button>
    </div></div>${today}`;
  return el;
}

function chips(list, kind) {
  return list.map(x => `<button type="button" class="fvee-dchip fvee-dchip--${kind}" data-dact="entry" data-kind="${kind}" data-key="${esc(x.key)}">${shape(kind)}${esc(x.name)}</button>`).join("");
}

function sessionCards(app, data, query) {
  const journal = app.document, today = dayKey();
  const rows = [...data.sessions].reverse().map(r => ({ r, page: pageOf(journal, r.uuid) })).filter(x => canRead(x.page));
  const shown = rows.filter(({ page }) => matches(`${page.name} ${plainText(page.text?.content)}`, query));
  const cards = shown.map(({ r, page }) => {
    const rem = rememberText(page.text?.content);
    const isToday = flag(page, "date") === today;
    return `<article class="fvee-dcard${isToday ? " is-today" : ""}">
      <h3 class="fvee-dcard__title"><button type="button" data-dact="open" data-page="${page.id}">${esc(page.name)}</button>${isToday ? `<span class="fvee-dcard__today">${esc(L("FVEE.Diary.TodayBadge"))}</span>` : ""}</h3>
      ${r.present ? `<p class="fvee-dcard__meta">${esc(L("FVEE.Diary.Present"))}: ${r.present}</p>` : ""}
      ${rem.length ? `<p class="fvee-dcard__rem"><strong>${esc(L("FVEE.Diary.Remember"))}:</strong> ${esc(rem.join(" · "))}</p>` : ""}
      ${(r.npc.length || r.places.length) ? `<div class="fvee-dcard__chips">${chips(r.npc, "npc")}${chips(r.places, "places")}</div>` : ""}
    </article>`;
  });
  // le pagine libere (né sessioni né indici) restano raggiungibili anche senza l'indice di Foundry
  const others = journal.pages.contents.filter(p => pageKind(p) === "other" && canRead(p) && matches(`${p.name} ${plainText(p.text?.content)}`, query))
    .sort((a, b) => a.sort - b.sort);
  const add = app.isEditable ? `<button type="button" class="fvee-dbtn" data-dact="newpage"><i class="fa-solid fa-file-circle-plus" inert></i> ${esc(L("FVEE.Diary.NewPage"))}</button>` : "";
  const otherHtml = (others.length || add) ? `<section class="fvee-dother" aria-label="${esc(L("FVEE.Diary.OtherPages"))}"><h3>${esc(L("FVEE.Diary.OtherPages"))}</h3>
      ${others.map(p => `<button type="button" class="fvee-dother__p" data-dact="open" data-page="${p.id}">${esc(p.name)}</button>`).join("")}${add}</section>` : "";
  const empty = !rows.length ? `<p class="fvee-dempty">${esc(L("FVEE.Diary.TimelineEmpty"))}</p>` : (!shown.length ? `<p class="fvee-dempty">${esc(L("FVEE.Diary.SearchNone"))}</p>` : "");
  return { html: `<div class="fvee-dcards">${cards.join("")}</div>${empty}${otherHtml}`, count: shown.length };
}

function gallery(app, data, kind, query) {
  const list = entriesOf(data, kind, localEntries(app.document)).filter(e => matches(e.name, query));
  const items = list.map(e => {
    const img = portraitOf(e);
    const seen = e.sessions.length ? F(e.sessions.length === 1 ? "FVEE.Diary.SeenOne" : "FVEE.Diary.SeenMany", { n: e.sessions.length }) : L("FVEE.Diary.SeenNone");
    return `<button type="button" class="fvee-dent fvee-dent--${kind}" data-dact="entry" data-kind="${kind}" data-key="${esc(e.key)}">
      <span class="fvee-dent__pic">${img ? `<img src="${esc(img)}" alt="">` : `<span aria-hidden="true">${esc(e.name.trim().charAt(0).toUpperCase())}</span>`}</span>
      <strong class="fvee-dent__name">${shape(kind)}${esc(e.name)}</strong><span class="fvee-dent__seen">${esc(seen)}</span></button>`;
  });
  if (app.document.isOwner) items.push(`<button type="button" class="fvee-dent fvee-dent--new" data-dact="newentry" data-kind="${kind}"><i class="fa-solid fa-plus" inert></i> ${esc(L(kind === "npc" ? "FVEE.Mention.NewNpc" : "FVEE.Mention.NewPlace"))}</button>`);
  const empty = !list.length ? `<p class="fvee-dempty">${esc(L(query ? "FVEE.Diary.SearchNone" : (kind === "npc" ? "FVEE.Diary.IndexEmptyNpc" : "FVEE.Diary.IndexEmptyPlaces")))}</p>` : "";
  return { html: `${empty}<div class="fvee-dgallery">${items.join("")}</div>`, count: list.length };
}

function detail(app, data, kind, key) {
  const journal = app.document;
  const e = entriesOf(data, kind, localEntries(journal)).find(x => x.key === key);
  if (!e) return null;
  const img = portraitOf(e);
  const doc = e.local ? null : fromUuidSync(e.uuid, { strict: false });
  const canOpen = doc?.documentName === "Actor" && doc.testUserPermission?.(game.user, "LIMITED");
  const seen = e.sessions.map(s => pageOf(journal, s.uuid)).filter(canRead).map(page => {
    const phrase = phraseIn(page, key, journal);
    return `<li><button type="button" class="fvee-dseen" data-dact="open" data-page="${page.id}"><strong>${esc(page.name)}</strong>${phrase ? `<span>«${esc(phrase)}»</span>` : ""}</button></li>`;
  }).join("");
  return `<article class="fvee-ddetail fvee-ddetail--${kind}">
    <button type="button" class="fvee-dbtn fvee-ddetail__back" data-dact="list"><i class="fa-solid fa-arrow-left" inert></i> ${esc(L(TAB_LABEL[kind]))}</button>
    <div class="fvee-ddetail__head">${img ? `<img class="fvee-ddetail__pic" src="${esc(img)}" alt="">` : ""}
      <h2>${shape(kind)}${esc(e.name)}</h2>${canOpen ? `<button type="button" class="fvee-dbtn" data-dact="opendoc" data-uuid="${esc(e.uuid)}"><i class="fa-solid fa-up-right-from-square" inert></i> ${esc(L("FVEE.Diary.OpenSheet"))}</button>` : ""}</div>
    <h3>${esc(L("FVEE.Diary.SeenIn"))}</h3>
    ${seen ? `<ul class="fvee-dseen__list">${seen}</ul>` : `<p class="fvee-dempty">${esc(L("FVEE.Diary.SeenNone"))}</p>`}
  </article>`;
}

/** «In questa pagina» (E): la volta scorsa, chi e dove compare, le altre sessioni in cui compaiono. */
function herePanel(app, data, page, art) {
  const row = data.sessions.find(r => r.uuid === page.uuid);
  const aside = document.createElement("aside");
  aside.className = "fvee-dhere";
  aside.setAttribute("aria-label", L("FVEE.Diary.InThisPage"));
  const also = new Map();
  for (const kind of ["npc", "places"]) for (const x of row?.[kind] ?? []) {
    const e = data[kind].get(x.key);
    for (const s of e?.sessions ?? []) if (s.uuid !== page.uuid) also.set(s.uuid, s);
  }
  const alsoHtml = [...also.values()].sort((a, b) => a.n - b.n).map(s => pageOf(app.document, s.uuid)).filter(canRead)
    .map(p => `<button type="button" class="fvee-dother__p" data-dact="open" data-page="${p.id}">${esc(p.name)}</button>`).join("");
  aside.innerHTML = `<h2 class="fvee-dhere__title">${esc(L("FVEE.Diary.InThisPage"))}</h2><div class="fvee-dhere__last"></div>
    ${row?.npc.length ? `<h3>${esc(L("FVEE.Diary.IndexNpc"))}</h3><div class="fvee-dcard__chips">${chips(row.npc, "npc")}</div>` : ""}
    ${row?.places.length ? `<h3>${esc(L("FVEE.Diary.IndexPlaces"))}</h3><div class="fvee-dcard__chips">${chips(row.places, "places")}</div>` : ""}
    ${alsoHtml ? `<h3>${esc(L("FVEE.Diary.AlsoIn"))}</h3><div class="fvee-dhere__also">${alsoHtml}</div>` : ""}
    ${!row?.npc.length && !row?.places.length ? `<p class="fvee-dhere__none">${esc(L("FVEE.Diary.HereNone"))}</p>` : ""}`;
  art.classList.add("fvee-dhas-here");
  art.append(aside);
  if (game.settings.get(MODULE_ID, "diaryLastTime") !== false) {
    lastTimeBox(aside.querySelector(".fvee-dhere__last"), page).catch(err => console.warn(`${MODULE_ID} | la volta scorsa`, err));
  }
}

/* ------------------------------------------------------------------ comportamento ------------------------------------------------------------------ */

function fill(app, root) {
  const st = viewState(app), data = app._fveeData;
  const home = root.querySelector(".fvee-dhome");
  root.classList.toggle("fvee-dview-home", st.mode === "home");
  const count = root.querySelector(".fvee-dfind__count"), steps = root.querySelectorAll(".fvee-dfind__step");
  if (st.mode === "home" && home) {
    let res;
    if (st.tab === "npc" || st.tab === "places") {
      const d = st.sel && detail(app, data, st.tab, st.sel);
      res = d ? { html: d, count: null } : gallery(app, data, st.tab, st.query);
      if (!d) st.sel = null;
    } else if (st.tab === "timeline") {
      res = { html: `<p class="fvee-dempty">${esc(L("FVEE.Diary.TimelineEmpty"))}</p>`, count: null };
    } else res = sessionCards(app, data, st.query);
    home.innerHTML = res.html;
    if (count) count.textContent = st.query && res.count !== null ? F(res.count === 1 ? "FVEE.Diary.SearchOne" : "FVEE.Diary.SearchMany", { n: res.count }) : "";
    steps.forEach(b => (b.hidden = true));
    return;
  }
  // una pagina aperta: si colorano le parole trovate, con «precedente / successiva»
  const marks = highlightPages(root, st.query);
  st.marks = marks;
  if (st.cur >= marks.length) st.cur = 0;
  steps.forEach(b => (b.hidden = !marks.length));
  if (count) count.textContent = st.query ? (marks.length ? F("FVEE.Diary.SearchPos", { i: st.cur + 1, n: marks.length }) : L("FVEE.Diary.SearchNone")) : "";
  if (marks.length) focusMark(st, false);
}

function highlightPages(root, query) {
  const out = [];
  for (const c of root.querySelectorAll(".journal-entry-pages .journal-page-content")) out.push(...highlight(c, query));
  return out;
}

function focusMark(st, scroll = true) {
  st.marks?.forEach((m, i) => m.classList.toggle("is-current", i === st.cur));
  if (scroll) st.marks?.[st.cur]?.scrollIntoView({ block: "center" });
}

function openPage(app, pageId) {
  const st = viewState(app);
  st.mode = "page";
  app.render({ pageId });
}

async function run(app, root, btn) {
  const st = viewState(app), journal = app.document, act = btn.dataset.dact;
  if (act === "open") return openPage(app, btn.dataset.page);
  if (act === "back") { st.mode = "home"; return app.render(); }
  if (act === "entry") { st.mode = "home"; st.tab = btn.dataset.kind; st.sel = btn.dataset.key; return app.render(); }
  if (act === "list") { st.sel = null; fill(app, root); return root.querySelector(`.fvee-dtab[data-tab="${st.tab}"]`)?.focus(); }
  if (act === "today") { const page = await Diary.today(); if (page) openPage(app, page.id); return; }
  if (act === "newpage") return app.createPageDialog?.();
  if (act === "opendoc") return (await fromUuid(btn.dataset.uuid))?.sheet?.render(true);
  if (act === "newentry") {
    const name = await foundry.applications.api.DialogV2.prompt({
      window: { title: btn.dataset.kind === "npc" ? "FVEE.Mention.NewNpc" : "FVEE.Mention.NewPlace" },
      content: `<input type="text" name="name" maxlength="80" autofocus aria-label="${esc(L("FVEE.Diary.NameLabel"))}" placeholder="${esc(L("FVEE.Diary.NameLabel"))}">`,
      ok: { callback: (ev, b) => b.form.elements.name.value.trim() }, rejectClose: false
    });
    if (name) { await addLocal(btn.dataset.kind, name); app.render(); }
    return;
  }
  if (act === "prev" || act === "next") {
    const n = st.marks?.length ?? 0;
    if (!n) return;
    st.cur = (st.cur + (act === "next" ? 1 : -1) + n) % n;
    focusMark(st);
    const count = root.querySelector(".fvee-dfind__count");
    if (count) count.textContent = F("FVEE.Diary.SearchPos", { i: st.cur + 1, n });
    // come la ricerca dei browser: il cursore resta nella casella (Invio continua, Esc svuota senza chiudere il diario)
    root.querySelector(".fvee-dfind__q")?.focus({ preventScroll: true });
  }
}

function selectTab(app, root, tab) {
  const st = viewState(app);
  if (tab === "timeline") {
    const page = indexPage(app.document, "timeline");
    st.tab = "timeline";
    if (page && canRead(page)) return openPage(app, page.id);
  } else st.tab = tab;
  st.sel = null;
  if (st.mode !== "home") { st.mode = "home"; return app.render(); }
  root.querySelectorAll(".fvee-dtab").forEach(b => { const on = b.dataset.tab === tab; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  fill(app, root);
}

function wire(app, root) {
  const st = viewState(app);
  root.querySelector(".fvee-dbar")?.addEventListener("click", ev => {
    const tab = ev.target.closest(".fvee-dtab");
    if (tab) return selectTab(app, root, tab.dataset.tab);
    const b = ev.target.closest("[data-dact]");
    if (b) run(app, root, b);
  });
  root.querySelector(".fvee-dhome")?.addEventListener("click", ev => { const b = ev.target.closest("[data-dact]"); if (b) run(app, root, b); });
  root.querySelector(".journal-entry-pages")?.addEventListener("click", ev => {
    const b = ev.target.closest(".fvee-dhere [data-dact]");
    if (b) { ev.preventDefault(); run(app, root, b); }
  });
  // schede: frecce sinistra/destra, Inizio/Fine
  root.querySelector(".fvee-dtabs")?.addEventListener("keydown", ev => {
    const list = [...root.querySelectorAll(".fvee-dtab")];
    const i = list.indexOf(ev.target.closest(".fvee-dtab"));
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: list.length - 1 }[ev.key];
    if (to === undefined) return;
    ev.preventDefault();
    const next = list[(to + list.length) % list.length];
    next.focus();
    selectTab(app, root, next.dataset.tab);
  });
  const q = root.querySelector(".fvee-dfind__q");
  let timer = null;
  q?.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { st.query = q.value; st.cur = 0; fill(app, root); }, SEARCH_DELAY);
  });
  // «precedente / successiva» non tolgono il cursore dalla casella (Safari e iPad lo sposterebbero sul nulla)
  root.querySelectorAll(".fvee-dfind__step").forEach(b => b.addEventListener("pointerdown", ev => ev.preventDefault()));
  // Esc con una ricerca in corso la svuota (anche dai pulsanti «precedente / successiva»), senza chiudere il diario
  root.querySelector(".fvee-dfind")?.addEventListener("keydown", ev => {
    if (ev.key !== "Escape" || !q?.value) return;
    ev.preventDefault(); ev.stopPropagation();
    q.value = ""; st.query = ""; fill(app, root); q.focus();
  });
  q?.addEventListener("keydown", ev => {
    if (ev.key === "Enter") {
      ev.preventDefault();
      if (st.mode === "page") run(app, root, { dataset: { dact: ev.shiftKey ? "prev" : "next" } });
      else root.querySelector(".fvee-dhome [data-dact=open], .fvee-dhome [data-dact=entry]")?.focus();
    }
  });
}

export const DiaryView = {
  /**
   * Chiamata a ogni disegno del diario «Riassunti» con la vista a schede accesa.
   * options: le opzioni del disegno (pageId = è stata chiesta una pagina).
   */
  apply(app, root, options = {}) {
    const st = viewState(app);
    if (options.pageId) {
      st.mode = "page";
      // la scheda accesa segue la pagina: Linea del tempo solo sulla sua pagina, una sessione aperta da lì accende «Sessioni»
      const p = app.document.pages.get(options.pageId), timeline = !!p && indexPage(app.document, "timeline")?.id === p.id;
      if (timeline) st.tab = "timeline"; else if (st.tab === "timeline") st.tab = "sessions";
    }
    else if (options.isFirstRender && !st.keepMode) st.mode = "home";
    st.keepMode = false;
    root.classList.add("fvee-diary--cards");
    const content = root.querySelector(".journal-entry-content");
    if (!content) return;
    content.querySelector(":scope > .fvee-dbar")?.remove();
    content.querySelector(":scope > .fvee-dhome")?.remove();
    app._fveeData = collect(app.document);
    content.prepend(bar(app, st));
    const home = document.createElement("div");
    home.className = "fvee-dhome";
    content.append(home);
    root.querySelector(".fvee-dpageback")?.remove();
    if (st.mode === "page") {
      const pages = root.querySelector(".journal-entry-pages");
      // nella Linea del tempo niente «← Sessioni»: è già nella barra (richiesta dell'utente)
      if (pages && st.tab !== "timeline") {
        const back = document.createElement("div");
        back.className = "fvee-dpageback";
        back.innerHTML = `<button type="button" class="fvee-dbtn" data-dact="back"><i class="fa-solid fa-arrow-left" inert></i> ${esc(L(TAB_LABEL[st.tab]))}</button>`;
        back.addEventListener("click", ev => { const b = ev.target.closest("[data-dact]"); if (b) run(app, root, b); });
        pages.before(back);
      }
      for (const art of root.querySelectorAll(".journal-entry-page[data-page-id]")) {
        art.querySelector(":scope > .fvee-dhere")?.remove();
        const page = app.document.pages.get(art.dataset.pageId);
        if (page && pageKind(page) === "sessions" && art.querySelector(".journal-page-content")) herePanel(app, app._fveeData, page, art);
      }
    }
    wire(app, root);
    fill(app, root);
  },

  /** Toglie la vista (preferenza spenta): il diario torna com'era. */
  remove(root) {
    root.classList.remove("fvee-diary--cards", "fvee-dview-home");
    root.querySelectorAll(".fvee-dbar, .fvee-dhome, .fvee-dhere, .fvee-dpageback").forEach(el => el.remove());
    root.querySelectorAll(".fvee-dhas-here").forEach(el => el.classList.remove("fvee-dhas-here"));
  }
};
