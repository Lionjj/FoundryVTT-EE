/**
 * Strumenti di laboratorio. Funzionano ESCLUSIVAMENTE nel mondo "ee-lab" e solo per il GM:
 * in qualsiasi altro mondo (es. il tuo mondo di gioco) rifiutano di agire.
 * Prepara un ambiente di prova importando dai compendi ufficiali dnd5e.
 */
import { MODULE_ID, LAB_WORLD_ID } from "../constants.js";

const FOLDER_NAME = "EE Lab";
const TEST_USERS = [
  { name: "Giocatore Test", role: CONST.USER_ROLES.PLAYER },
  { name: "Tavolo", role: CONST.USER_ROLES.PLAYER }
];
/** Nomi esatti accettati per ogni mostro (inglese o tradotto da Babele). */
const MONSTER_NAMES = [["Goblin"], ["Orc", "Orco"]];

function guard() {
  if (game.world.id !== LAB_WORLD_ID || !game.user.isGM) {
    ui.notifications.error(game.i18n.format("FVEE.Lab.WrongWorld", { world: LAB_WORLD_ID }));
    return false;
  }
  return true;
}

async function getFolder() {
  return game.folders.find(f => f.type === "Actor" && f.name === FOLDER_NAME)
    ?? Folder.implementation.create({ name: FOLDER_NAME, type: "Actor" });
}

async function importActor(packId, match, folder) {
  const pack = game.packs.get(packId);
  if (!pack) return null;
  const index = await pack.getIndex();
  // Corrispondenza ESATTA sul nome (senza maiuscole/minuscole): "Goblin" non deve prendere "Hobgoblin"
  const wanted = match?.map(n => n.toLowerCase());
  const entry = wanted ? index.find(e => wanted.includes(e.name.toLowerCase())) : index.contents[0];
  if (!entry) return null;
  if (game.actors.find(a => a.folder?.id === folder.id && a.name === entry.name)) return null; // idempotente
  return game.actors.importFromCompendium(pack, entry._id, { folder: folder.id });
}

export const LabTools = {
  /** Crea utenti di prova, 1 eroe e 2 mostri nella cartella "EE Lab". Ripetibile senza duplicati. */
  async seed() {
    if (!guard()) return;
    const created = [];

    for (const u of TEST_USERS) {
      if (!game.users.getName(u.name)) {
        await User.implementation.create({ name: u.name, role: u.role });
        created.push(u.name);
      }
    }

    const folder = await getFolder();
    const hero = await importActor("dnd5e.heroes", null, folder);
    if (hero) {
      const player = game.users.getName("Giocatore Test");
      if (player) await hero.update({ [`ownership.${player.id}`]: CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER });
      created.push(hero.name);
    }
    for (const names of MONSTER_NAMES) {
      const m = await importActor("dnd5e.monsters", names, folder);
      if (m) created.push(m.name);
    }

    const msg = created.length
      ? game.i18n.format("FVEE.Lab.Created", { list: created.join(", ") })
      : game.i18n.localize("FVEE.Lab.NothingToDo");
    ui.notifications.info(msg);
    console.log(`${MODULE_ID} | Lab seed:`, created);
  }
};
