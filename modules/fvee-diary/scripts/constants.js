/** Identificativi del modulo Diario. */
export const MODULE_ID = "fvee-diary";
/** Il modulo da cui il diario è nato: i dati già salvati lì si leggono ancora (e il Master li copia qui una volta). */
export const LEGACY_ID = "dnd-foundryvtt-ee";

/** Segno del modulo su un documento: prima il nostro, poi quello vecchio (letto direttamente, anche se quel modulo è spento). */
export function flag(doc, key) {
  const now = doc?.flags?.[MODULE_ID]?.[key];
  return now !== undefined ? now : doc?.flags?.[LEGACY_ID]?.[key];
}

/** Il Core della raccolta: se è attivo, il diario segue le sue preferenze di accessibilità. */
export const HOST_ID = "fvee-core";
/** Preferenze di accessibilità del Core, se è attivo (alto contrasto, font leggibile, ingrandimento). */
export function hostPref(key) {
  if (!game.modules?.get(HOST_ID)?.active) return null;
  try { return game.settings.get(HOST_ID, key); } catch { return null; }
}
