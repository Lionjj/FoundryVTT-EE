/**
 * v1.1.0 — Testo semplice e ricerca nel diario «Riassunti» (R2).
 * Tutto lavora sulla VISTA: il testo salvato delle pagine non cambia mai.
 * La ricerca di Foundry guarda l'HTML grezzo (troverebbe anche «strong» o un @UUID): qui si confronta il testo che si legge.
 */
import { norm } from "./mention-links.js";

const ENT = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": "\"", "&#39;": "'", "&apos;": "'" };

/** Da HTML (anche con «@UUID[…]{nome}») a testo semplice su una riga. */
export function plainText(html) {
  return String(html ?? "")
    .replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, "$1")
    .replace(/@UUID\[[^\]]*\]/g, "")
    .replace(/<\/(p|li|h[1-6]|div|tr)>|<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(nbsp|amp|lt|gt|quot|apos|#39);/g, m => ENT[m])
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * La frase attorno a una citazione: from/to sono le posizioni del collegamento nel testo HTML (da findLinks).
 * Al più `around` caratteri per parte, tagliati a parola intera, con «…» dove il testo continua.
 */
export function snippet(html, from, to, around = 45) {
  const text = String(html ?? "");
  let before = text.slice(Math.max(0, from - 400), from), after = text.slice(to, to + 400);
  if (from > 400) before = before.replace(/^[^<]*>/, "");      // tolto un pezzo di tag tagliato a metà
  after = after.replace(/<[^>]*$/, "");
  const name = plainText(text.slice(from, to));
  // si ferma alla fine del paragrafo o della voce in cui sta la citazione
  before = before.split(/<\/(?:p|li|h[1-6])>|<br\s*\/?>/i).pop();
  after = after.split(/<\/(?:p|li|h[1-6])>|<br\s*\/?>/i)[0];
  let b = plainText(before), a = plainText(after);
  const cutB = b.length > around, cutA = a.length > around;
  if (cutB) b = b.slice(b.length - around).replace(/^\S*\s/, "");
  if (cutA) a = a.slice(0, around).replace(/\s\S*$/, "");
  // lo spazio tra le parti c'è solo se c'era nel testo (plainText toglie quelli ai bordi)
  const gapB = /\s$/.test(before.replace(/<[^>]*>$/, "")) ? " " : "", gapA = /^\s/.test(after.replace(/^<[^>]*>/, "")) ? " " : "";
  const left = b ? `${cutB ? "…" : ""}${b}${gapB}` : "";
  return `${left}${name}${a ? gapA + a : ""}${cutA ? "…" : ""}`.replace(/\s+/g, " ").trim();
}

/** Il testo contiene la ricerca? (minuscole, senza accenti) */
export function matches(text, query) {
  const q = norm(String(query ?? "").trim());
  return !q || norm(text).includes(q);
}

/** Quante volte compare la ricerca nel testo. */
export function countMatches(text, query) {
  const q = norm(String(query ?? "").trim());
  if (!q) return 0;
  const t = norm(text);
  let n = 0, i = t.indexOf(q);
  while (i !== -1) { n++; i = t.indexOf(q, i + q.length); }
  return n;
}

/**
 * Colora le parole trovate nel DOM mostrato (mai nel testo salvato): <mark class="fvee-dmark">.
 * Salta i campi di modifica. Restituisce l'elenco dei segni, nell'ordine di lettura.
 */
export function highlight(root, query) {
  clearHighlight(root);
  const q = norm(String(query ?? "").trim());
  if (!root || !q) return [];
  const marks = [];
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => (n.parentElement?.closest("[contenteditable], input, textarea, script, style, .fvee-dmark") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const node of nodes) {
    const plainRaw = node.nodeValue.normalize("NFC"), t = norm(plainRaw);
    // per le lettere accentate comuni norm non cambia la lunghezza: si lavora sulle stesse posizioni (se no, si salta il pezzo)
    if (t.length !== plainRaw.length) continue;
    let i = t.indexOf(q);
    if (i === -1) continue;
    const frag = root.ownerDocument.createDocumentFragment();
    let last = 0;
    while (i !== -1) {
      frag.append(plainRaw.slice(last, i));
      const m = root.ownerDocument.createElement("mark");
      m.className = "fvee-dmark";
      m.textContent = plainRaw.slice(i, i + q.length);
      frag.append(m); marks.push(m);
      last = i + q.length;
      i = t.indexOf(q, last);
    }
    frag.append(plainRaw.slice(last));
    node.replaceWith(frag);
  }
  return marks;
}

/** Toglie i segni della ricerca e ricompone il testo. */
export function clearHighlight(root) {
  for (const m of root?.querySelectorAll?.("mark.fvee-dmark") ?? []) {
    const parent = m.parentNode;
    m.replaceWith(root.ownerDocument.createTextNode(m.textContent));
    parent?.normalize();
  }
}
