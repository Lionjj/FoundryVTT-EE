/**
 * Utente "Tavolo": il giocatore fittizio che apre Foundry sul secondo monitor (lo schermo-mappa).
 * - Tutto è OPZIONALE e per mondo: il Master lo crea (o sceglie un utente esistente) dal menu
 *   Impostazioni → "Schermo del tavolo", oppure accetta l'unica proposta al primo avvio.
 * - Il Tavolo è un utente con ruolo Giocatore, senza personaggio. Riceve il permesso Osservatore
 *   sui personaggi dei giocatori, così vede ciò che vedono loro (visione e nebbia).
 * - Rimuovendolo, il modulo toglie anche i permessi che aveva dato: il mondo torna com'era.
 * API verificate in Foundry v14: CONST.USER_ROLES, CONST.DOCUMENT_OWNERSHIP_LEVELS,
 * User.create, Actor.updateDocuments, foundry.data.operators.ForcedDeletion, DialogV2.confirm.
 */
import { MODULE_ID } from "../constants.js";

const L = k => game.i18n.localize(k);
const FLAG = "tableUser";

export const TableUser = {
  /** Utente configurato come Tavolo (o null). */
  get() {
    const id = game.settings.get(MODULE_ID, "tableUserId");
    return (id && game.users.get(id)) || null;
  },

  /** Questo browser è il Tavolo? */
  isTableClient() {
    const u = this.get();
    return !!u && u.id === game.user.id;
  },

  /** Solo un Master attivo fa le modifiche (evita doppioni con più GM collegati). */
  canManage() {
    return game.user.isGM && (game.users.activeGM?.isSelf ?? true);
  },

  /** Utenti che si possono scegliere come Tavolo: giocatori senza personaggio. */
  candidates() {
    return game.users.filter(u => !u.isGM).map(u => ({ id: u.id, name: u.name, hasCharacter: !!u.character }));
  },

  /** Personaggi dei giocatori (quelli che il Tavolo deve poter osservare). */
  partyActors() {
    const table = this.get();
    return game.actors.filter(a => a.type === "character"
      && Object.entries(a.ownership ?? {}).some(([uid, lvl]) => uid !== "default" && uid !== table?.id
        && lvl >= CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER && !game.users.get(uid)?.isGM));
  },

  /** Utente non-GM già presente con il nome del Tavolo ("Tavolo"/"Table", maiuscole ignorate). */
  findByName() {
    const names = new Set([L("FVEE.Table.UserName"), "Tavolo", "Table"].map(n => n.toLowerCase()));
    return game.users.find(u => !u.isGM && names.has(u.name.toLowerCase())) ?? null;
  },

  /**
   * Crea l'utente Tavolo e lo imposta. Foundry non accetta due utenti con lo stesso nome:
   * se un "Tavolo" esiste già, usa quello invece di crearne un altro.
   */
  async create() {
    if (!game.user.isGM) return null;
    const existing = this.get();
    if (existing) return existing;
    const same = this.findByName();
    if (same) {
      await this.assign(same.id);
      ui.notifications.info(game.i18n.format("FVEE.Table.UsedExisting", { name: same.name }));
      return same;
    }
    let user;
    try {
      user = await User.implementation.create({
        name: L("FVEE.Table.UserName"),
        role: CONST.USER_ROLES.PLAYER,
        color: "#3a7d6b",
        flags: { [MODULE_ID]: { [FLAG]: true } }
      });
    } catch (err) {
      console.error(`${MODULE_ID} | creazione utente Tavolo`, err);
      ui.notifications.error(L("FVEE.Table.CreateFailed"));
      return null;
    }
    if (!user) return null;
    await game.settings.set(MODULE_ID, "tableUserId", user.id);
    await this.grantObserver();
    ui.notifications.info(game.i18n.format("FVEE.Table.Created", { name: user.name }));
    return user;
  },

  /** Usa un utente già esistente come Tavolo. */
  async assign(userId) {
    if (!game.user.isGM) return;
    const user = game.users.get(userId);
    if (!user || user.isGM) return;
    const prev = this.get();
    if (prev && prev.id !== user.id) await this.revokeObserver(prev.id);
    await game.settings.set(MODULE_ID, "tableUserId", user.id);
    await this.grantObserver();
  },

  /** Dà Osservatore al Tavolo sui personaggi dei giocatori (solo dove manca). */
  async grantObserver(actors = this.partyActors()) {
    const table = this.get();
    if (!table || !game.user.isGM) return 0;
    const OBS = CONST.DOCUMENT_OWNERSHIP_LEVELS.OBSERVER;
    const updates = actors.filter(a => (a.ownership?.[table.id] ?? -1) < OBS)
      .map(a => ({ _id: a.id, [`ownership.${table.id}`]: OBS }));
    if (updates.length) await Actor.implementation.updateDocuments(updates);
    return updates.length;
  },

  /** Toglie al Tavolo ogni permesso esplicito sugli attori. */
  async revokeObserver(userId = this.get()?.id) {
    if (!userId || !game.user.isGM) return 0;
    const del = new foundry.data.operators.ForcedDeletion();
    const updates = game.actors.filter(a => userId in (a.ownership ?? {}))
      .map(a => ({ _id: a.id, ownership: { [userId]: del } }));
    if (updates.length) await Actor.implementation.updateDocuments(updates);
    return updates.length;
  },

  /** Smette di usare il Tavolo; se l'utente l'ha creato il modulo, lo elimina. */
  async remove({ deleteUser = true } = {}) {
    const table = this.get();
    if (!table || !game.user.isGM) return;
    await this.revokeObserver(table.id);
    await game.settings.set(MODULE_ID, "tableUserId", "");
    if (deleteUser && table.getFlag(MODULE_ID, FLAG)) await table.delete();
  },

  /** Indirizzo da aprire sul secondo monitor. */
  joinUrl() {
    return `${window.location.origin}${foundry.utils.getRoute("join")}`;
  },

  /**
   * Al primo avvio del mondo col modulo attivo, il Master riceve UNA proposta.
   * Si segna come "risposta" solo se il Master sceglie Sì o Non ora (chiudere la finestra la ripropone).
   */
  async offerOnce() {
    if (!this.canManage() || this.get()) return;
    if (game.settings.get(MODULE_ID, "tableSetupAnswered")) return;
    const same = this.findByName();
    const text = same ? game.i18n.format("FVEE.Table.OfferExisting", { name: foundry.utils.escapeHTML(same.name) }) : L("FVEE.Table.OfferText");
    const answer = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FVEE.Table.OfferTitle", icon: "fa-solid fa-chess-board" },
      content: `<p>${text}</p><p class="hint">${L("FVEE.Table.OfferHint")}</p>`,
      yes: { label: same ? "FVEE.Table.Assign" : "FVEE.Table.Create", icon: "fa-solid fa-user-check" },
      no: { label: "FVEE.Table.NotNow" },
      rejectClose: false
    });
    if (answer === null) return;
    await game.settings.set(MODULE_ID, "tableSetupAnswered", true);
    if (answer) await this.create();
  },

  /** I personaggi creati o assegnati dopo ricevono automaticamente l'Osservatore del Tavolo. */
  registerHooks() {
    const follow = actor => {
      if (!this.canManage() || !this.get() || actor.type !== "character") return;
      if (!game.settings.get(MODULE_ID, "tableAutoObserve")) return;
      if (this.partyActors().includes(actor)) this.grantObserver([actor]);
    };
    Hooks.on("createActor", actor => follow(actor));
    Hooks.on("updateActor", (actor, changes) => { if ("ownership" in changes) follow(actor); });
    // Se qualcuno elimina a mano l'utente Tavolo, l'impostazione si svuota
    Hooks.on("deleteUser", user => {
      if (this.canManage() && game.settings.get(MODULE_ID, "tableUserId") === user.id) {
        game.settings.set(MODULE_ID, "tableUserId", "");
      }
    });
  }
};
