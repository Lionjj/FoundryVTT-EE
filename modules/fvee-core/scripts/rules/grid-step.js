/**
 * Una «casella» per l'altezza dei token (Il Mind Flayer, Il Modron).
 * Scena con griglia: la sua casella (Scene#grid.distance, es. 5 ft o 1,5 m).
 * Scena senza griglia (CONST.GRID_TYPES.GRIDLESS) o con una misura senza senso: la casella standard di D&D,
 * 5 ft, oppure 1,5 m se la scena è in metri. L'unità mostrata è quella della scena, «ft» se manca.
 */
export function cellStep(scene) {
  const grid = scene?.grid;
  const units = String(grid?.units ?? "").trim();
  const metric = /^m(\.|eters?|etri)?$/i.test(units);
  const gridless = grid?.type === (globalThis.CONST?.GRID_TYPES?.GRIDLESS ?? 0);
  const d = Number(grid?.distance);
  const step = (!gridless && d > 0) ? d : (metric ? 1.5 : 5);
  return { step, unit: units || "ft" };
}

/**
 * Altezza dopo un clic su/giù: si aggancia alla casella. Da 10,75 ft: su → 15, giù → 10.
 * Così valori strani (es. 10.7517999…) tornano subito puliti.
 */
export function snapElevation(current, dir, step) {
  const cur = Number(current) || 0;
  const k = cur / step;
  const near = Math.round(k);
  const onCell = Math.abs(k - near) < 1e-6;
  const n = dir > 0 ? (onCell ? near + 1 : Math.ceil(k)) : dir < 0 ? (onCell ? near - 1 : Math.floor(k)) : near;
  return Math.round(n * step * 100) / 100;
}
