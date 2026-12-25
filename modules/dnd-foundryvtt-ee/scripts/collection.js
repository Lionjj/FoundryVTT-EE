/**
 * D&D FoundryVTT-EE (raccolta). Questo modulo non ha funzioni sue: richiede i moduli della raccolta.
 * v0.86.1 — Raccolta: i moduli della raccolta installati ma spenti in questo mondo.
 * Al Master (uno solo, quello attivo) un avviso propone di attivarli: un clic, poi si ricarica.
 * Niente cambia senza il clic. «Non ora» vale fino alla prossima apertura del mondo.
 */
const MODULE_ID = "dnd-foundryvtt-ee";

const L = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** Moduli richiesti dalla raccolta, installati ma spenti. */
export function missing() {
  const req = game.modules.get(MODULE_ID)?.relationships?.requires ?? [];
  return [...req].map(r => game.modules.get(r.id)).filter(m => m && !m.active);
}

export async function offerActivation() {
  if (!game.user.isActiveGM) return;
  const off = missing();
  if (!off.length) return;
  const list = off.map(m => `<li><strong>${esc(m.title)}</strong></li>`).join("");
  const yes = await foundry.applications.api.DialogV2.confirm({
    window: { title: "FVEE.Collection.Title", icon: "fa-solid fa-puzzle-piece" },
    classes: ["fvee-mapask"],
    content: `<p>${esc(L("FVEE.Collection.Body"))}</p><ul>${list}</ul><p class="hint">${esc(L("FVEE.Collection.Hint"))}</p>`,
    yes: { label: "FVEE.Collection.Activate", icon: "fa-solid fa-check" },
    no: { label: "FVEE.Collection.Later" },
    rejectClose: false
  });
  if (!yes) return;
  const cfg = foundry.utils.deepClone(game.settings.get("core", "moduleConfiguration"));
  for (const m of off) cfg[m.id] = true;
  await game.settings.set("core", "moduleConfiguration", cfg);
  foundry.utils.debouncedReload?.() ?? window.location.reload();
}

Hooks.once("ready", () => { offerActivation().catch(err => console.warn(`${MODULE_ID} | raccolta`, err)); });
