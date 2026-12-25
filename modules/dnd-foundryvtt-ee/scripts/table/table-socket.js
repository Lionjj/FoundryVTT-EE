/**
 * Canale diretto Master → Tavolo (messaggi del modulo, nessun dato salvato nel mondo).
 * Richiede "socket": true in module.json. Il mittente NON riceve il proprio messaggio.
 * API verificate (v14): game.socket.emit / game.socket.on sul canale "module.<id>".
 */
import { MODULE_ID } from "../constants.js";

const CHANNEL = `module.${MODULE_ID}`;

export const TableSocket = {
  /** Solo il Master manda comandi. */
  send(type, data = {}) {
    if (!game.user.isGM) return;
    game.socket.emit(CHANNEL, { type, data, from: game.user.id });
  },

  /** Il Tavolo ascolta; accetta solo messaggi inviati da un Master. */
  listen(handler) {
    game.socket.on(CHANNEL, msg => {
      if (!msg?.type || !game.users.get(msg.from)?.isGM) return;
      handler(msg.type, msg.data ?? {});
    });
  }
};
