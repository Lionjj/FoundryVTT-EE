/**
 * Strumenti al volo dello schermo del Master.
 * - Tiri segreti di gruppo: si tirano qui con Roll.evaluate() e NON creano messaggi in chat.
 * - Generatore di CD (tabella 2024).
 * - Nomi casuali (generatori originali a sillabe: specie, Faerûn/Waterdeep, locande e negozi).
 * - Tesoro casuale per grado di sfida (valori DMG 2024) + oggetti magici presi dai compendi per rarità.
 */
import { getPartyActors } from "../../../fvee-core/scripts/compat/dnd5e-adapter.js";
import { abilityLabel, skillLabel } from "../../../fvee-core/scripts/compat/names.js";

const L = k => game.i18n.localize(k);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------ CD ------------------------------ */
export const DC_TABLE = [
  { dc: 5, key: "VeryEasy" }, { dc: 10, key: "Easy" }, { dc: 15, key: "Medium" },
  { dc: 20, key: "Hard" }, { dc: 25, key: "VeryHard" }, { dc: 30, key: "NearlyImpossible" }
];

/* ------------------------------ Tiri segreti ------------------------------ */

/** Opzioni del menu: abilità (skill) + tiri salvezza, nella lingua corrente. */
export function rollChoices() {
  const cfg = CONFIG.DND5E ?? {};
  const skills = Object.keys(cfg.skills ?? {}).map(k => ({ value: `skill.${k}`, label: skillLabel(k) }))
    .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
  const saves = Object.keys(cfg.abilities ?? {}).map(k => ({ value: `save.${k}`, label: `${L("FVEE.GM.SaveOf")} ${abilityLabel(k)}` }));
  return { skills, saves };
}

/** Tira per ogni PG del gruppo; i risultati restano nello schermo. */
export async function secretGroupRoll(choice, dc) {
  const [kind, key] = choice.split(".");
  const out = [];
  for (const actor of getPartyActors()) {
    const sys = actor.system;
    const mod = kind === "skill" ? Number(sys.skills?.[key]?.total ?? sys.skills?.[key]?.mod ?? 0)
      : Number(sys.abilities?.[key]?.save?.value ?? sys.abilities?.[key]?.save ?? sys.abilities?.[key]?.mod ?? 0);
    const roll = await new Roll("1d20 + @mod", { mod }).evaluate();
    const nat = roll.dice[0]?.total ?? 0;
    const total = roll.total;
    const passive = kind === "skill" ? sys.skills?.[key]?.passive ?? null : null;
    out.push({ name: actor.name, img: actor.img, total, nat, mod: mod >= 0 ? `+${mod}` : String(mod), passive,
      crit: nat === 20, fumble: nat === 1,
      pass: Number.isFinite(dc) ? total >= dc : null });
  }
  return out.sort((a, b) => b.total - a.total);
}

/* ------------------------------ Nomi casuali ------------------------------ */
/* Sillabe originali: suonano "come" ogni cultura senza riprendere elenchi dei manuali. */
const SYL = {
  human:    { a: ["Al", "Bre", "Cas", "Dar", "El", "Fen", "Gar", "Hal", "Is", "Jor", "Ker", "Lan", "Mar", "Nor", "Ol", "Per", "Ros", "Ser", "Tor", "Ver"],
              b: ["an", "ric", "ia", "en", "ora", "wyn", "ald", "ina", "o", "ette", "us", "ys"],
              s: ["Brightwater", "Colle", "Fabbri", "Ferrante", "Hollow", "Marsh", "Rivabianca", "Stone", "Torre", "Vale"] },
  elf:      { a: ["Ae", "Ca", "Ela", "Fae", "Ila", "Lae", "Mi", "Nae", "Sae", "Tha", "Va", "Ylo"],
              b: ["drieth", "lindra", "rion", "thiel", "vanis", "riel", "lorin", "nathil", "sira", "wen"],
              s: ["Foglia d'Argento", "Canto di Luna", "Stella del Mattino", "Ramo Antico", "Vento Lieve"] },
  dwarf:    { a: ["Bal", "Bor", "Dur", "Gim", "Grun", "Har", "Kil", "Mor", "Rur", "Thor", "Tor", "Vond"],
              b: ["din", "grim", "dra", "rak", "unn", "hild", "bek", "gar", "ka", "rin"],
              s: ["Martelloforte", "Barbadiferro", "Pietrafonda", "Incudine", "Scudodoro", "Fucinardente"] },
  halfling: { a: ["Bel", "Cor", "Dil", "Fin", "Lil", "Mer", "Pip", "Pol", "Ros", "Tam", "Wil"],
              b: ["ly", "do", "wick", "ra", "bo", "lie", "na", "kin", "py"],
              s: ["Piedelesto", "Collinaverde", "Fondopentola", "Buonamelo", "Siepetonda"] },
  gnome:    { a: ["Bim", "Fiz", "Gim", "Nack", "Orl", "Quil", "Sni", "Tink", "Wren", "Zan"],
              b: ["ble", "wick", "pip", "dle", "ka", "nock", "sy", "zle"],
              s: ["Rotellina", "Ingranaggi", "Scintillalampo", "Mollaviva"] },
  dragonborn: { a: ["Ar", "Bal", "Dra", "Ghe", "Kri", "Med", "Nad", "Rho", "Sha", "Tar", "Vor"],
              b: ["jhan", "asar", "thra", "gax", "rinn", "esh", "kor", "vys"],
              s: ["Clan Vorakesh", "Clan Thruvaxa", "Clan Myrrdasch", "Clan Kalendrix", "Clan Ossyrth"] },
  orc:      { a: ["Bru", "Dra", "Gro", "Hug", "Kar", "Mog", "Ruk", "Sha", "Thok", "Ug", "Yev"],
              b: ["mak", "gash", "ra", "ka", "nar", "tha", "uk", "gol"],
              s: ["Spezzaossa", "Zannarossa", "Pugnodiferro", "Urlante"] },
  tiefling: { a: ["Ak", "Bar", "Cri", "Dam", "Ka", "Le", "Mor", "Nem", "Ori", "Sky", "Zar"],
              b: ["menos", "akas", "ella", "ira", "thos", "via", "rith", "eus"],
              s: ["Speranza", "Canto", "Cenere", "Pietà", "Tormento", "Vigilia"] },
  faerun:   { a: ["Aum", "Bran", "Cal", "Dels", "Eld", "Gund", "Imm", "Jhes", "Mirt", "Ruar", "Thal", "Ulv", "Vaj", "Zhent"],
              b: ["ar", "ra", "ith", "ane", "mir", "ver", "aster", "ess", "ul", "dra"],
              s: ["di Waterdeep", "di Baldur's Gate", "di Neverwinter", "Thann", "Cassalanter", "Gralhund", "Roaringhorn"] }
};
export const NAME_STYLES = ["human", "elf", "dwarf", "halfling", "gnome", "dragonborn", "orc", "tiefling", "faerun", "tavern", "shop"];

const TAVERN = {
  art: ["Il", "La", "Al", "Alla"],
  adj: { m: ["Ubriaco", "d'Oro", "Zoppo", "Allegro", "Dormiente", "Rosso", "Affamato", "Fumante", "Guercio", "d'Argento"],
         f: ["Ubriaca", "d'Oro", "Zoppa", "Allegra", "Dormiente", "Rossa", "Affamata", "Fumante", "Guercia", "d'Argento"] },
  m: ["Drago", "Grifone", "Boccale", "Corvo", "Unicorno", "Barile", "Tritone", "Cinghiale", "Mantello", "Bardo"],
  f: ["Sirena", "Lanterna", "Ancora", "Volpe", "Ascia", "Rosa", "Civetta", "Spada", "Botte", "Luna"]
};
const SHOP = {
  kind: ["Bottega", "Emporio", "Fucina", "Erboristeria", "Armeria", "Libreria", "Sartoria", "Gioielleria", "Alchimie"],
  tail: ["di {n}", "del Vecchio {n}", "dei Fratelli {s}", "«Il Chiodo Storto»", "«Mille Curiosità»", "«L'Ultimo Spicchio»", "di Madama {n}"]
};

function fromSyl(style) {
  const s = SYL[style];
  const first = cap(pick(s.a) + pick(s.b));
  return `${first} ${pick(s.s)}`;
}

/** 6 nomi nello stile scelto. */
export function randomNames(style, n = 6) {
  const out = new Set();
  let guard = 0;
  while (out.size < n && guard++ < 60) {
    if (style === "tavern") {
      const g = Math.random() < 0.5 ? "m" : "f";
      const noun = pick(TAVERN[g]);
      const art = g === "m" ? pick(["Il", "Al"]) : pick(["La", "Alla"]);
      out.add(`${art} ${noun} ${pick(TAVERN.adj[g])}`);
    } else if (style === "shop") {
      const who = cap(pick(SYL.human.a) + pick(SYL.human.b));
      out.add(`${pick(SHOP.kind)} ${pick(SHOP.tail).replace("{n}", who).replace("{s}", pick(SYL.human.s))}`);
    } else out.add(fromSyl(SYL[style] ? style : "human"));
  }
  return [...out];
}

/* ------------------------------ Tesoro ------------------------------ */
/* Valori della Guida del DM 2024 (tesoro individuale e tesoretto per grado di sfida). */
export const TREASURE_TIERS = [
  { id: "t1", label: "0–4", individual: "3d6", indUnit: "gp", hoard: "2d4 * 100", items: "1d4 - 1", rarities: ["common", "uncommon"] },
  { id: "t2", label: "5–10", individual: "2d8 * 10", indUnit: "gp", hoard: "8d10 * 100", items: "1d3", rarities: ["uncommon", "rare"] },
  { id: "t3", label: "11–16", individual: "2d10 * 10", indUnit: "pp", hoard: "8d8 * 10000", items: "1d4", rarities: ["rare", "veryRare"] },
  { id: "t4", label: "17+", individual: "2d8 * 100", indUnit: "pp", hoard: "6d10 * 10000", items: "1d6", rarities: ["veryRare", "legendary"] }
];

let MAGIC = null;
async function magicIndex() {
  if (MAGIC) return MAGIC;
  const out = [];
  for (const pack of game.packs) {
    if (pack.documentName !== "Item" || !pack.visible) continue;
    let index;
    try { index = await pack.getIndex({ fields: ["system.rarity", "type"] }); } catch { continue; }
    for (const e of index) {
      const r = foundry.utils.getProperty(e, "system.rarity");
      if (r && r !== "mundane" && e.type !== "spell") out.push({ uuid: e.uuid, name: e.name, img: e.img, rarity: r });
    }
  }
  MAGIC = out;
  return out;
}

/** Tira il tesoro: "individual" (monete) o "hoard" (monete + oggetti magici dai compendi). */
export async function rollTreasure(tierId, mode) {
  const t = TREASURE_TIERS.find(x => x.id === tierId) ?? TREASURE_TIERS[0];
  const coins = await new Roll(mode === "hoard" ? t.hoard : t.individual).evaluate();
  const unit = mode === "hoard" ? "gp" : t.indUnit;
  const unitLabel = game.i18n.localize(CONFIG.DND5E?.currencies?.[unit]?.abbreviation ?? unit);
  const result = { coins: `${coins.total.toLocaleString(game.i18n.lang)} ${unitLabel}`, formula: coins.formula, items: [] };
  if (mode === "hoard") {
    const n = Math.max(0, (await new Roll(t.items).evaluate()).total);
    const pool = (await magicIndex()).filter(e => t.rarities.includes(e.rarity));
    const rarityLabel = r => game.i18n.localize(CONFIG.DND5E?.itemRarity?.[r] ?? r);
    for (let i = 0; i < n && pool.length; i++) {
      const e = pick(pool);
      result.items.push({ ...e, rarityLabel: rarityLabel(e.rarity) });
    }
    result.itemCount = n;
  }
  return result;
}
