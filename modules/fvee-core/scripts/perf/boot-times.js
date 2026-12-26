/**
 * v0.91.0 — «Tempi di avvio» (Il Golem di Ferro): quanto dura ogni fase dell'apertura su QUESTO dispositivo.
 * Resta in memoria fino alla prossima ricarica: niente viene salvato né inviato. Solo eventi, nessun controllo continuo.
 * I tempi partono da quando il browser apre la pagina di gioco (subito dopo il login).
 */
/** Versione scritta da bundle.mjs dentro il file unito: vale anche se Foundry non è stato riavviato. */
/* global __FVEE_BUILD__ */
const BUILD = typeof __FVEE_BUILD__ === "string" ? __FVEE_BUILD__ : null;
const marks = {};
const mark = key => { marks[key] ??= performance.now(); };
/** v0.91.1 — momenti dentro «Apertura della scheda»: vale solo la prima volta che succedono. */
const steps = {};
const STEP_ORDER = ["ask", "data", "dataEnd", "built", "opened"];
const gaps = { total: 0, longest: 0 };   // v0.92.0: fotogrammi saltati (anche su Safari), da qui a 20 s dopo la scheda
let channel = null;   // risposta del canale dati di Foundry quando la scheda è pronta
let wasHidden = document.visibilityState === "hidden";

mark("files");   // i nostri file sono arrivati: questo è il primo a essere eseguito
performance.setResourceTimingBufferSize?.(1500);   // di base il browser ne ricorda 250
for (const name of ["init", "setup", "ready"]) Hooks.once(name, () => mark(name));
const onHidden = () => { if (document.visibilityState === "hidden") wasHidden = true; };
document.addEventListener("visibilitychange", onHidden);
let lastFrame = performance.now(), watching = true;
function watchFrames() {
  const now = performance.now(), gap = now - lastFrame;
  if (gap > 100 && document.visibilityState === "visible") { gaps.total += gap; gaps.longest = Math.max(gaps.longest, gap); }
  lastFrame = now;
  if (watching && !(now - marks.sheet > 20000) && now < 120000) requestAnimationFrame(watchFrames);
}
Hooks.once("init", () => requestAnimationFrame(watchFrames));   // solo quando il gioco si avvia davvero
/** Solo sul telefono: sugli altri dispositivi si smette appena il gioco è pronto. */
Hooks.once("ready", () => setTimeout(() => { if (!steps.ask) watching = false; }, 0));

let files = null;
function readFiles() {
  const list = performance.getEntriesByType("resource");
  const waits = list.filter(e => e.requestStart > 0 && e.responseStart > e.requestStart).map(e => e.responseStart - e.requestStart).sort((a, b) => a - b);
  return { count: list.length, ours: list.filter(e => /\/modules\/fvee-/.test(e.name)).length, bytes: list.reduce((n, e) => n + (e.transferSize || 0), 0), reply: waits.length ? waits[Math.floor(waits.length / 2)] : null };
}

/* ---------------- v0.91.1: «Cerca il punto lento» (solo su richiesta del giocatore) ---------------- */

/** Una cosa alla volta viene spenta con uno stile provvisorio, tolto subito dopo. */
const VARIANTS = {
  normal: "",
  hidden: "#interface { display: none !important; }",
  shadows: "* { box-shadow: none !important; text-shadow: none !important; }",
  effects: "*, *::before, *::after { filter: none !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; mask: none !important; -webkit-mask: none !important; background-image: none !important; animation: none !important; transition: none !important; }",
  fonts: "* { font-family: -apple-system, sans-serif !important; }",
  autosize: "html, body, * { -webkit-text-size-adjust: none !important; text-size-adjust: none !important; }",
  containers: "* { container-type: normal !important; }"
};
const LIMIT = 90000;
const frames = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

/** Nasconde e rimostra la scheda: quanto serve per impaginarla (calcolo) e per disegnarla (fino al fotogramma dopo). */
async function redraw(sheet) {
  sheet.style.display = "none";
  void document.body.offsetHeight;
  await frames();
  const a = performance.now();
  sheet.style.display = "";
  void sheet.offsetHeight;
  const b = performance.now();
  await frames();
  return { layout: b - a, paint: performance.now() - b };
}

export const BootTimes = {
  /** Segna un momento dell'apertura della scheda (solo durante l'avvio). */
  step(name) { if (!marks.sheet) steps[name] ??= performance.now(); },

  /** Prova sul dispositivo: `onLine(testo)` riceve un risultato alla volta. Nessun dato salvato o inviato. */
  async findSlow(app, onLine) {
    const L = k => game.i18n.localize(`FVEE.Boot.${k}`);
    const sheet = app?.element;
    if (!sheet) return;
    const show = (name, r) => onLine(name, `${Math.round(r.layout)} + ${Math.round(r.paint)} ms`);
    const start = performance.now(), display = sheet.style.display, style = document.createElement("style");
    document.head.append(style);
    try {
      for (const [key, css] of Object.entries(VARIANTS)) {
        if (performance.now() - start > LIMIT) { onLine(L("Stopped"), ""); break; }
        style.textContent = css;
        const runs = [await redraw(sheet)];
        if (runs[0].layout + runs[0].paint < 1500) runs.push(await redraw(sheet), await redraw(sheet));
        show(L(`Try.${key}`), runs.sort((a, b) => (a.layout + a.paint) - (b.layout + b.paint))[Math.floor(runs.length / 2)]);
      }
      style.textContent = "";
      sheet.style.display = display;
      const t = performance.now();
      await app.render({ force: true });
      onLine(L("Try.rebuild"), `${Math.round(performance.now() - t)} ms`);
    } finally { style.remove(); sheet.style.display = display; }
  },

  /** La scheda è sullo schermo: si chiudono le misure (due fotogrammi dopo, quando è disegnata davvero). */
  sheetShown() {
    if (marks.sheet) return;
    this.step("opened");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      mark("sheet");
      files = readFiles();
      const sent = performance.now();
      game.socket?.emit("time", () => { channel = performance.now() - sent; });   // la stessa richiesta dell'ora che fa Foundry: qui serve solo a cronometrare
      document.removeEventListener("visibilitychange", onHidden);
    }));
  },

  /** Dati per il riquadro delle preferenze, o null se la scheda non è ancora stata aperta all'avvio. */
  view() {
    if (!marks.sheet || !marks.ready) return null;
    const L = (k, d) => (d ? game.i18n.format(`FVEE.Boot.${k}`, d) : game.i18n.localize(`FVEE.Boot.${k}`));
    const n = (v, digits = 1) => v.toLocaleString(game.i18n.lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const sec = ms => `${n(ms / 1000)} s`;
    const order = ["files", "init", "setup", "ready", "sheet"];
    const spans = order.map((key, i) => ({ key, ms: Math.max(0, marks[key] - (i ? marks[order[i - 1]] : 0)) }));
    const worst = spans.reduce((a, b) => (b.ms > a.ms ? b : a));
    const info = [
      [L("Map"), L(canvas?.ready ? "MapOn" : "MapOff")],
      [L("Files"), L("FilesValue", { count: files.count, ours: files.ours, mb: n(files.bytes / 1e6) })],
      [L("Reply"), files.reply === null ? L("Unknown") : `${Math.round(files.reply)} ms`],
      [L("Channel"), channel === null ? L("Waiting") : sec(channel)],
      [L("Blocks"), L("BlocksValue", { total: sec(gaps.total), longest: sec(gaps.longest) })],
      [L("Screen"), `${window.screen.width}×${window.screen.height} · ×${n(window.devicePixelRatio, 1)}`],
      [L("Version"), BUILD ?? game.modules.get("dnd-foundryvtt-ee")?.version ?? "—"]
    ];
    return {
      total: sec(marks.sheet), hidden: wasHidden,
      steps: STEP_ORDER.every(k => steps[k]) ? [["Wait", marks.ready, steps.data], ["Data", steps.data, steps.dataEnd], ["Build", steps.dataEnd, steps.built], ["Finish", steps.built, steps.opened], ["Paint", steps.opened, marks.sheet]]
        .map(([k, a, b]) => ({ label: L(`Step.${k}`), value: `${n(Math.max(0, b - a) / 1000, 2)} s` })) : null,
      phases: spans.map(s => ({ label: L(`Phase.${s.key}`), value: sec(s.ms), worst: s === worst })),
      info: info.map(([label, value]) => ({ label, value })),
      browser: navigator.userAgent
    };
  }
};
