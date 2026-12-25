/** Colonna Gruppo dello schermo del Master: dati di riepilogo (Il Mind Flayer). */

/** Riepilogo del Gruppo: Percezione passiva più alta, chi ha Ispirazione, chi è in concentrazione. */
export function partySummary(party) {
  if (!party?.length) return null;
  const num = v => (Number.isFinite(Number(v)) ? Number(v) : -1);
  const best = Math.max(...party.map(p => num(p.passives?.prc)));
  return {
    prc: best >= 0 ? { value: best, who: party.filter(p => num(p.passives?.prc) === best).map(p => p.name).join(", ") } : null,
    insp: party.filter(p => p.inspiration).map(p => p.name).join(", "),
    conc: party.filter(p => p.concentrating).map(p => p.name).join(", "),
    dying: party.filter(p => p.death).map(p => p.name).join(", ")
  };
}
