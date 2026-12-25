/** Identificativi condivisi del modulo. Unica fonte di verità per ID, prefissi e percorsi. */
export const MODULE_ID = "dnd-foundryvtt-ee";
export const CSS_PREFIX = "fvee";
export const TEMPLATE_PATH = `modules/${MODULE_ID}/templates`;

/** ID del mondo di laboratorio: gli strumenti di sviluppo funzionano SOLO qui. */
export const LAB_WORLD_ID = "ee-lab";

/** Range di compatibilità testato del sistema dnd5e. */
export const DND5E_TESTED = { minimum: "5.3.0", maximumMinor: "5.3" };

/** Livelli di semplificazione UI. */
export const SIMPLIFICATION_LEVELS = ["full", "essential", "minimal"];

export const SCALE = { min: 100, max: 250, step: 10 };

/**
 * Preferenze che appartengono a moduli separati della raccolta (v0.86.0): compaiono in «Le mie preferenze»
 * ma si salvano nel loro modulo. Se quel modulo è spento, gli interruttori non si vedono.
 */
export const LINKED_PREFS = {
  "fvee-diary": ["diarySessionPage", "diaryQuickNote", "diaryReadable", "diaryLinks", "diaryLastTime"]
};
/** Modulo a cui appartiene una preferenza collegata (se attivo), altrimenti null. */
export function linkedNs(key) {
  for (const [ns, keys] of Object.entries(LINKED_PREFS)) if (keys.includes(key)) return game.modules?.get(ns)?.active ? ns : null;
  return undefined;
}
/** Preferenze collegate dei moduli attivi: [[namespace, key]]. */
export const linkedKeys = () => Object.entries(LINKED_PREFS).filter(([ns]) => game.modules?.get(ns)?.active).flatMap(([ns, keys]) => keys.map(k => [ns, k]));
