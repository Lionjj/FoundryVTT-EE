/**
 * Salire (e scendere) di livello dalla scheda del modulo — v0.65.0.
 * Usa la strada ufficiale di dnd5e 5.3.3: AdvancementManager.forLevelChange (punti ferita, privilegi, aumenti
 * di caratteristica, scelte di sottoclasse…) e, per scendere, la conferma AdvancementConfirmationDialog.forLevelDown.
 * Se il mondo ha gli avanzamenti spenti (impostazione di dnd5e «disableAdvancements»), cambia solo il livello.
 * Decisioni dell'utente: pulsante sempre visibile sotto il ritratto; il giocatore sale da solo; con più classi si
 * sceglie quale sale; «Togli un livello» solo in Modifica.
 */
const L = k => game.i18n.localize(k);
const esc = s => foundry.utils.escapeHTML(String(s ?? ""));
const adv = () => globalThis.dnd5e?.applications?.advancement ?? null;

/** Classi del personaggio: la classe di partenza per prima, poi per livello. */
export function classesOf(actor) {
  const original = actor?.system?.details?.originalClass;
  return (actor?.items?.filter?.(i => i.type === "class") ?? [])
    .map(c => ({ id: c.id, name: c.name, img: c.img, levels: Number(c.system?.levels) || 0, original: c.id === original }))
    .map(c => ({ ...c, prev: c.levels - 1, canDown: c.levels > 1 }))
    .sort((a, b) => (b.original - a.original) || (b.levels - a.levels) || a.name.localeCompare(b.name));
}

/** Stato per il pulsante: livello, prossimo, massimo, punti esperienza (se il mondo li usa). */
export function levelInfo(actor) {
  if (actor?.type !== "character") return null;
  const det = actor.system?.details ?? {};
  const level = Number(det.level) || 0;
  const max = Number(CONFIG.DND5E?.maxLevel) || 20;
  const classes = classesOf(actor);
  const xpMode = game.settings.get("dnd5e", "levelingMode") !== "noxp";
  const x = det.xp ?? {};
  const xmax = Number.isFinite(Number(x.max)) && Number(x.max) > 0 ? Number(x.max) : null;
  const xmin = Number(x.min) || 0, xval = Number(x.value) || 0;
  const xp = xpMode ? {
    value: xval, max: xmax,
    hasPct: !!(xmax && xmax > xmin),
    pct: xmax && xmax > xmin ? Math.max(0, Math.min(100, Math.round((xval - xmin) / (xmax - xmin) * 100))) : null
  } : null;
  const atMax = level >= max;
  return {
    level, next: level + 1, max, atMax, classes, noClass: !classes.length,
    xp, ready: !!(xp && xmax && xval >= xmax && !atMax && classes.length)
  };
}

/** Con più classi: quale sale? Pulsanti grandi, uno per classe. Restituisce l'id o null. */
export async function pickClass(classes) {
  if (classes.length === 1) return classes[0].id;
  const res = await foundry.applications.api.DialogV2.wait({
    window: { title: "FVEE.Level.PickTitle", icon: "fa-solid fa-angles-up" },
    position: { width: Math.min(460, (window.visualViewport?.width ?? window.innerWidth) - 16) },
    classes: ["fvee-mapask", "fvee-levelpick"],
    content: `<p>${esc(L("FVEE.Level.PickText"))}</p>`,
    buttons: [
      ...classes.map((c, i) => ({ action: c.id, default: i === 0, icon: "fa-solid fa-angles-up",
        label: game.i18n.format("FVEE.Level.PickClass", { name: c.name, from: c.levels, to: c.levels + 1 }) })),
      { action: "cancel", label: "FVEE.Edit.Cancel", icon: "fa-solid fa-xmark" }
    ],
    rejectClose: false
  });
  return res && res !== "cancel" ? res : null;
}

/**
 * Cambia di `delta` livelli la classe `classId`, come il selettore di livello della scheda di dnd5e.
 * Restituisce true se è partito qualcosa (finestra degli avanzamenti o aggiornamento), false altrimenti.
 */
export async function changeLevel(actor, classId, delta) {
  const item = actor?.items?.get(classId);
  if (!item || !delta || !actor.isOwner) return false;
  const levels = Number(item.system.levels) || 0;
  if (delta < 0 && levels + delta < 1) return false;   // per togliere l'ultima classe si usa «Rimuovi»
  if (delta > 0 && (Number(actor.system.details?.level) || 0) + delta > (Number(CONFIG.DND5E?.maxLevel) || 20)) return false;
  const A = adv();
  if (A && !game.settings.get("dnd5e", "disableAdvancements")) {
    const manager = A.AdvancementManager.forLevelChange(actor, classId, delta);
    if (manager.steps.length) {
      if (delta > 0) { manager.render({ force: true }); return true; }
      let remove;
      try { remove = await A.AdvancementConfirmationDialog.forLevelDown(item); }
      catch { return false; }                              // chiusa: non si fa nulla
      if (remove) { manager.render({ force: true }); return true; }
    }
  }
  await item.update({ "system.levels": levels + delta });
  return true;
}

/** «Sali di livello»: sceglie la classe (se più d'una) e apre gli avanzamenti di dnd5e. */
export async function levelUp(actor) {
  const info = levelInfo(actor);
  if (!info || !actor.isOwner) return false;
  if (info.atMax) { ui.notifications.info(L("FVEE.Level.AtMax")); return false; }
  if (info.noClass) { ui.notifications.warn(L("FVEE.Level.NoClass")); return false; }
  const id = await pickClass(info.classes);
  if (!id) return false;
  return changeLevel(actor, id, 1);
}
