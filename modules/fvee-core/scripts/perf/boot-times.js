/**
 * v0.91.0 — «Tempi di avvio» (Il Golem di Ferro): quanto dura ogni fase dell'apertura su QUESTO dispositivo.
 * Resta in memoria fino alla prossima ricarica: niente viene salvato né inviato. Solo eventi, nessun controllo continuo.
 * I tempi partono da quando il browser apre la pagina di gioco (subito dopo il login).
 */
const marks = {};
const mark = key => { marks[key] ??= performance.now(); };
const blocks = { supported: false, total: 0, longest: 0 };
let wasHidden = document.visibilityState === "hidden";
let observer = null;

mark("files");   // i nostri file sono arrivati: questo è il primo a essere eseguito
performance.setResourceTimingBufferSize?.(1500);   // di base il browser ne ricorda 250
for (const name of ["init", "setup", "ready"]) Hooks.once(name, () => mark(name));
const onHidden = () => { if (document.visibilityState === "hidden") wasHidden = true; };
document.addEventListener("visibilitychange", onHidden);
try {   // blocchi del processore: Safari non li misura
  if (PerformanceObserver.supportedEntryTypes?.includes("longtask")) {
    observer = new PerformanceObserver(list => {
      for (const e of list.getEntries()) { blocks.total += e.duration; blocks.longest = Math.max(blocks.longest, e.duration); }
    });
    observer.observe({ type: "longtask", buffered: true });
    blocks.supported = true;
  }
} catch { /* solo informativo */ }

let files = null;
function readFiles() {
  const list = performance.getEntriesByType("resource");
  const waits = list.filter(e => e.requestStart > 0 && e.responseStart > e.requestStart).map(e => e.responseStart - e.requestStart).sort((a, b) => a - b);
  return { count: list.length, ours: list.filter(e => /\/modules\/fvee-/.test(e.name)).length, bytes: list.reduce((n, e) => n + (e.transferSize || 0), 0), reply: waits.length ? waits[Math.floor(waits.length / 2)] : null };
}

export const BootTimes = {
  /** La scheda è sullo schermo: si chiudono le misure (due fotogrammi dopo, quando è disegnata davvero). */
  sheetShown() {
    if (marks.sheet) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      mark("sheet");
      files = readFiles();
      setTimeout(() => observer?.disconnect(), 0);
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
      [L("Blocks"), blocks.supported ? L("BlocksValue", { total: sec(blocks.total), longest: sec(blocks.longest) }) : L("Unknown")],
      [L("Screen"), `${window.screen.width}×${window.screen.height} · ×${n(window.devicePixelRatio, 1)}`],
      [L("Version"), game.modules.get("dnd-foundryvtt-ee")?.version ?? "—"]
    ];
    return {
      total: sec(marks.sheet), hidden: wasHidden,
      phases: spans.map(s => ({ label: L(`Phase.${s.key}`), value: sec(s.ms), worst: s === worst })),
      info: info.map(([label, value]) => ({ label, value })),
      browser: navigator.userAgent
    };
  }
};
