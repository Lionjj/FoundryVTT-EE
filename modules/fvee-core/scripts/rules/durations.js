/**
 * Durate di effetti e condizioni (Il Mind Flayer, Il Modron).
 * Foundry v14 conta già le durate e, alla scadenza, marca l'effetto `duration.expired` (CONFIG.ActiveEffect.expiryAction
 * "update" di serie: l'effetto resta ma non agisce più). Qui: quanto manca a ogni effetto e, per quelli scaduti,
 * la domanda al Master «Togli / Tieni» negli Avvisi. Mai togliere niente da soli.
 * API verificate (Foundry v14): Actor#allApplicableEffects, ActiveEffect#isTemporary, duration.{remaining,label,expired,
 * value,units,expiry}, ActiveEffect#isSuppressed (= duration.expired se il sistema non dice altro).
 */

/** Effetti con durata ancora in corso: {uuid, name, img, left, remaining, soon}. */
export function timedEffects(actor) {
  const out = [];
  for (const e of actor?.allApplicableEffects?.() ?? []) {
    if (e.disabled || e.duration?.expired || !e.isTemporary) continue;
    const rem = Number(e.duration?.remaining);
    if (!Number.isFinite(rem)) continue;
    out.push({ uuid: e.uuid, name: e.name, img: e.img, left: e.duration.label ?? String(rem), remaining: rem,
      soon: ["rounds", "turns"].includes(e.duration.units) && rem <= 1 });
  }
  return out.sort((a, b) => a.remaining - b.remaining);
}

/** Effetti scaduti in attesa della decisione del Master: {uuid, name, img, on}. */
export function expiredEffects(actors) {
  if (!game.user.isGM) return [];
  const seen = new Set();
  const out = [];
  for (const actor of actors) {
    if (!actor || seen.has(actor.uuid)) continue;
    seen.add(actor.uuid);
    for (const e of actor.allApplicableEffects?.() ?? []) {
      if (!e.duration?.expired || e.disabled) continue;
      out.push({ uuid: e.uuid, name: e.name, img: e.img, on: actor.token?.name ?? actor.name });
    }
  }
  return out;
}

/** Chi guardare: i combattenti se c'è un combattimento, altrimenti i personaggi dei giocatori. */
export function watchedActors(combat = game.combats?.active) {
  if (combat) return (combat.turns ?? []).map(c => c.actor).filter(Boolean);
  return (game.actors?.filter?.(a => a.type === "character" && a.hasPlayerOwner) ?? []);
}

/** «Togli»: l'effetto (e la condizione che porta) se ne va. */
export async function removeExpired(uuid) {
  const e = await fromUuid(uuid);
  if (e && game.user.isGM) await e.delete();
}

/** «Tieni»: resta attivo, senza più durata (si toglie a mano quando serve). */
export async function keepExpired(uuid) {
  const e = await fromUuid(uuid);
  if (e && game.user.isGM) await e.update({ "duration.expired": false, "duration.value": null, "duration.expiry": null });
}
