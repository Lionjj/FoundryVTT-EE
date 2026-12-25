/**
 * Copertura (Il Mind Flayer, Il Modron).
 * ½ = +2 alla CA e ai TS di Destrezza, ¾ = +5, Totale = non si può bersagliare direttamente.
 * Usa gli stati di dnd5e (coverHalf / coverThreeQuarters / coverTotal): la CA del bersaglio li conta già
 * e dnd5e li tiene esclusivi tra loro (mettere ¾ toglie ½). Valgono contro tutti gli attaccanti.
 * Si mette a mano: il Master su chiunque, il giocatore sul proprio personaggio.
 * Si toglie da sola quando il token si muove (lo fa solo il Master attivo, una volta).
 * Avvisi del Master: copertura messa da un giocatore, copertura tolta perché il token si è mosso.
 */

export const COVERS = [
  { id: "coverHalf", short: "½", bonus: 2, label: "FVEE.Cover.Half" },
  { id: "coverThreeQuarters", short: "¾", bonus: 5, label: "FVEE.Cover.ThreeQuarters" },
  { id: "coverTotal", short: "", bonus: null, label: "FVEE.Cover.Total" }
];
const IDS = new Set(COVERS.map(c => c.id));
const L = k => game.i18n.localize(k);
const MAX_NEWS = 6;

/** Avvisi della copertura (solo su questo client del Master): {key, who, cover, kind: "set"|"moved"}. */
export const coverNews = [];
let newsKey = 0;

export const isCoverId = id => IDS.has(id);
export const isCoverEffect = effect => [...(effect?.statuses ?? [])].some(isCoverId);

/** Copertura attuale dell'attore, già tradotta: {id, short, bonus, label, text} oppure null. */
export function coverOf(actor) {
  const c = COVERS.find(x => actor?.statuses?.has(x.id));
  if (!c) return null;
  const label = L(c.label);
  return { ...c, label, text: c.bonus ? `${label} (+${c.bonus})` : label };
}

/** Pulsanti «Nessuna · ½ · ¾ · Totale» con quello attivo segnato. */
export function coverChoices(actor) {
  const cur = coverOf(actor)?.id ?? "";
  return [{ id: "", label: L("FVEE.Cover.None"), on: !cur },
    ...COVERS.map(c => ({ id: c.id, label: c.bonus ? `${c.short} (+${c.bonus})` : L("FVEE.Cover.TotalShort"), title: L(c.label),
      aria: c.bonus ? `${L(c.label)} (+${c.bonus})` : L(c.label), on: cur === c.id }))];
}

/** Mette (o toglie, con id vuoto) la copertura. Solo chi possiede l'attore: il Master su tutti, il giocatore su di sé. */
export async function setCover(actor, id) {
  if (!actor?.isOwner) return false;
  const cur = coverOf(actor);
  if (!id) {
    if (cur) await actor.toggleStatusEffect(cur.id, { active: false });
    return true;
  }
  if (!isCoverId(id) || cur?.id === id) return true;
  await actor.toggleStatusEffect(id, { active: true });   // dnd5e toglie da solo l'altra copertura
  return true;
}

function pushNews(n) {
  coverNews.unshift({ key: ++newsKey, ...n });
  coverNews.length = Math.min(coverNews.length, MAX_NEWS);
}

export function dismissNews(key) {
  const i = coverNews.findIndex(n => n.key === Number(key));
  if (i >= 0) coverNews.splice(i, 1);
}

const nameOf = actor => actor?.token?.name ?? actor?.getActiveTokens?.()[0]?.document?.name ?? actor?.name ?? "?";

export const Cover = {
  /** @param {Function} onChange  ridisegna gli Avvisi del Master */
  register(onChange = () => {}) {
    // Un giocatore si è messo in copertura: lo sa il Master
    Hooks.on("createActiveEffect", (effect, options, userId) => {
      if (!game.user.isGM || !isCoverEffect(effect)) return;
      if (game.users.get(userId)?.isGM) return;
      const actor = effect.parent;
      if (actor?.documentName !== "Actor") return;
      const c = COVERS.find(x => effect.statuses.has(x.id));
      pushNews({ kind: "set", who: nameOf(actor), cover: c.bonus ? `${L(c.label)} (+${c.bonus})` : L(c.label) });
      onChange();
    });

    // Il token si è mosso: la copertura non vale più (una volta sola, dal Master attivo)
    Hooks.on("updateToken", (doc, changes) => {
      if (!("x" in changes || "y" in changes)) return;
      if (!game.users.activeGM?.isSelf) return;
      const actor = doc.actor, cur = coverOf(actor);
      if (!cur) return;
      actor.toggleStatusEffect(cur.id, { active: false })
        .then(() => { pushNews({ kind: "moved", who: doc.name, cover: cur.label }); onChange(); })
        .catch(err => console.warn("FVEE | copertura non tolta", err));
    });

    Hooks.on("deleteCombat", () => { coverNews.length = 0; onChange(); });
  }
};
