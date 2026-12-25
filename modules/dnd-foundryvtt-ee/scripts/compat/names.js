/**
 * Nomi di caratteristiche e abilità nella lingua del giocatore (Il Modron, v0.55.0).
 * Se il sistema dnd5e non ha la traduzione (es. italiano), il modulo usa i suoi nomi (FVEE.Names.*).
 * Non tocca il sistema né i dati: vale solo dove il modulo mostra questi nomi.
 * Se la lingua non ha nomi del modulo (es. inglese), restano quelli del sistema.
 */
const loc = k => game.i18n.localize(k);
const own = k => (game.i18n.has?.(k, false) ? loc(k) : null);
const cfgOf = (group, key) => globalThis.CONFIG?.DND5E?.[group]?.[key];

/** «Forza» (o il nome del sistema). */
export function abilityLabel(key) {
  return own(`FVEE.Names.Ability.${key}`) ?? loc(cfgOf("abilities", key)?.label ?? key);
}

/** «FOR» (o l'abbreviazione del sistema), in maiuscolo. */
export function abilityAbbr(key) {
  return (own(`FVEE.Names.AbilityAbbr.${key}`) ?? loc(cfgOf("abilities", key)?.abbreviation ?? key)).toUpperCase();
}

/** «Furtività» (o il nome del sistema). */
export function skillLabel(key) {
  const c = cfgOf("skills", key);
  return own(`FVEE.Names.Skill.${key}`) ?? loc(typeof c === "string" ? c : c?.label ?? key);
}
