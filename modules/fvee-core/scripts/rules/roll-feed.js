/**
 * «Ultimi tiri» nello schermo del Master (Il Modron, L'Illusionista): lo schermo copre la chat,
 * quindi i tiri dei giocatori si vedono qui. Dati dai messaggi di dnd5e 5.3.3:
 *  flags.dnd5e.roll.type (attack, damage, save, check, skill, concentration, death…),
 *  flags.dnd5e.targets [{ name, ac }] (bersagli al momento del tiro), flags.dnd5e.item.uuid,
 *  ChatMessage#rolls (D20Roll: isCritical / isFumble; options.type per il danno).
 * Il Master vede anche i tiri nascosti e privati (ChatMessage#visible).
 */
const L = k => game.i18n.localize(k);
const strip = html => String(html ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const TYPE_ICON = { attack: "fa-crosshairs", damage: "fa-burst", save: "fa-shield-halved", check: "fa-dice-d20",
  skill: "fa-dice-d20", tool: "fa-screwdriver-wrench", concentration: "fa-brain", death: "fa-skull", initiative: "fa-bolt", healing: "fa-heart" };

/**
 * Riuscito o fallito, quando si può sapere: attacco contro la CA (un solo bersaglio), critico/1 naturale,
 * tiri salvezza e prove con la CD nel tiro (D20Roll options.target → isSuccess), resistenza leggendaria (forceSuccess).
 * Restituisce { outcome: "ok" | "ko" | null, outcomeLabel, dc }.
 */
function outcomeOf(type, roll, f, vs) {
  const out = { outcome: null, outcomeLabel: "", dc: null };
  if (type === "attack") {
    const hit = vs?.hit ?? (roll.isCritical ? true : (roll.isFumble ? false : null));
    if (hit === null || hit === undefined) return out;
    return { outcome: hit ? "ok" : "ko", outcomeLabel: L(hit ? "FVEE.Rolls.Hit" : "FVEE.Rolls.Miss"), dc: null };
  }
  if (!["save", "check", "skill", "tool", "concentration", "death", "ability"].includes(type)) return out;
  if (f.roll?.forceSuccess) return { outcome: "ok", outcomeLabel: L("FVEE.Rolls.Resisted"), dc: null };
  const target = Number(roll.options?.target);
  if (!Number.isFinite(target)) return out;
  const ok = roll.isSuccess ?? (Number(roll.total) >= target);
  return { outcome: ok ? "ok" : "ko", outcomeLabel: L(ok ? "FVEE.Rolls.Success" : "FVEE.Rolls.Failure"), dc: target };
}

/**
 * Per lo schermo del Master: una sola lista, dal più recente; i danni (o le cure) subito dopo un attacco
 * della stessa creatura con lo stesso oggetto finiscono nella stessa riga («attacco + danni»).
 */
export function rollFeed(limit = 10, messages) {
  const list = recentRolls(limit * 2, messages);
  const out = [];
  for (let i = 0; i < list.length && out.length < limit; i++) {
    const r = list[i];
    const prev = list[i + 1];
    if ((r.type === "damage" || r.type === "healing") && prev?.type === "attack" && prev.speakerKey === r.speakerKey
      && (prev.itemUuid ? prev.itemUuid === r.itemUuid : prev.what === r.what)) {
      out.push({ ...prev, damage: { total: r.total, dmgType: r.dmgType, healing: r.type === "healing", crit: r.crit, formula: r.formula },
        formula: `${prev.formula} · ${r.formula}` });
      i++;
      continue;
    }
    out.push(r);
  }
  return out;
}

/** v0.80.1: «1d6 + 3» → «1 dado da 6 + 3»; vantaggio e svantaggio a parole. */
export function humanFormula(f) {
  return String(f ?? "").replace(/(\d*)d(\d+)(kh1?|kl1?)?/g, (_, n, faces, keep) => {
    const k = Number(n) || 1;
    const dice = game.i18n.format(k === 1 ? "FVEE.Rolls.DieOne" : "FVEE.Rolls.DieMany", { n: k, faces });
    return keep ? `${dice} (${game.i18n.localize(keep.startsWith("kh") ? "FVEE.Rolls.KeepHigh" : "FVEE.Rolls.KeepLow")})` : dice;
  });
}

/** Tipo di danno tradotto (il sistema può non avere l'italiano). */
export function damageTypeLabel(key) {
  if (!key) return "";
  const k = `FVEE.Damage.${key}`;
  return game.i18n.has?.(k) ? game.i18n.localize(k) : (CONFIG.DND5E?.damageTypes?.[key]?.label ?? key);
}

export function recentRolls(limit = 8, messages = game.messages?.contents ?? []) {
  const out = [];
  for (let i = messages.length - 1; i >= 0 && out.length < limit; i--) {
    const m = messages[i];
    if (!m?.rolls?.length || m.visible === false) continue;
    const roll = m.rolls[0];
    const f = m.flags?.dnd5e ?? {};
    let type = f.roll?.type ?? (roll.constructor?.name === "DamageRoll" ? "damage" : "other");
    if (type === "damage" && f.roll?.isHealing) type = "healing";
    const item = f.item?.uuid ? fromUuidSync(f.item.uuid, { strict: false }) : null;
    const total = m.rolls.reduce((t, r) => t + (Number(r.total) || 0), 0);
    const crit = !!roll.isCritical, fumble = !!roll.isFumble;
    // Attacco contro un solo bersaglio con CA nota: colpito o mancato (20 colpisce sempre, 1 manca sempre)
    const tg = Array.isArray(f.targets) ? f.targets : [];
    let vs = null;
    if (type === "attack" && tg.length === 1 && tg[0].ac != null) {
      const hit = crit || (!fumble && total >= Number(tg[0].ac));
      vs = { name: tg[0].name, ac: tg[0].ac, hit };
    } else if (tg.length) vs = { name: tg.map(t => t.name).join(", "), ac: null, hit: null };
    const dmgType = type === "damage" ? damageTypeLabel(roll.options?.type) : "";
    out.push({
      id: m.id,
      who: m.speaker?.alias || m.author?.name || "",
      color: m.author?.color?.css ?? m.author?.color ?? "",
      byPlayer: !!m.author && !m.author.isGM,
      what: item?.name || strip(m.flavor).slice(0, 40) || L(`FVEE.Rolls.Type.${type}`),
      type, typeLabel: L(`FVEE.Rolls.Type.${type}`), icon: TYPE_ICON[type] ?? "fa-dice",
      total, formula: m.rolls.map(r => humanFormula(r.formula)).join(" + "), crit, fumble, dmgType, vs,
      secret: !!(m.whisper?.length || m.blind),
      ...outcomeOf(type, roll, f, vs),
      itemUuid: f.item?.uuid ?? null,
      speakerKey: `${m.speaker?.token ?? ""}|${m.speaker?.actor ?? ""}|${m.speaker?.alias ?? ""}`
    });
  }
  return out;
}
