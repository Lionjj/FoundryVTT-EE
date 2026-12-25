/**
 * v0.87.0 — Registro comune della raccolta: game.modules.get("fvee-core").api.
 * Ogni modulo aggiunge qui le sue funzioni (es. toggleGmScreen, openSheet). Il Core le chiama solo se ci sono:
 * così il Core non dipende dai moduli che lo usano.
 */
export const API = {};
/** Chiama una funzione del registro se un modulo l'ha messa; altrimenti non fa niente. */
export const callApi = (name, ...args) => (typeof API[name] === "function" ? API[name](...args) : undefined);
/** Evento della raccolta: «qualcosa nel combattimento è cambiato, chi lo mostra si aggiorni». */
export const REFRESH_COMBAT = "fvee.refreshCombat";
