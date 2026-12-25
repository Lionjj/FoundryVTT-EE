/**
 * D&D FoundryVTT-EE · Tavolo — avvio.
 * Secondo schermo steso sul tavolo: utente «Tavolo» che vede solo la mappa, scala in centimetri, miniature fisiche,
 * zone da svelare, tracker a ritratti a due lati. Richiede il Core (fvee-core).
 * Aggiunge al registro comune: isTableClient, table, openTableSetup, gmTablePanel (la colonna «Tavolo» dello Schermo del Master).
 */
import { API } from "../../fvee-core/scripts/api.js";
import { registerTableSettings } from "./settings.js";
import { TableUser } from "./table/table-user.js";
import { TableClient } from "./table/table-client.js";
import { registerMinisHud } from "./table/table-minis.js";
import { TableSetupApp } from "./apps/table-setup.js";
import { TABLE_ACTIONS, tableContext, showTokenOnTable, hideRuler, wireTable } from "./apps/gm-table-panel.js";
import { TEMPLATE_PATH } from "./constants.js";

Hooks.once("init", () => {
  registerTableSettings();
  TableUser.registerHooks();   // utente Tavolo: permessi Osservatore sui nuovi PG
  registerMinisHud();          // Master: interruttore «Miniatura fisica» nel menu del token
  Object.assign(API, {
    isTableClient: () => TableClient.active,
    table: TableUser,
    openTableSetup: () => new TableSetupApp().render({ force: true }),
    gmTablePanel: {
      template: `${TEMPLATE_PATH}/gm-screen/table.hbs`,
      actions: TABLE_ACTIONS, context: tableContext, wire: wireTable, showToken: showTokenOnTable, hideRuler
    }
  });
});

// Utente Tavolo: solo mappa (deciso prima che Foundry disegni interfaccia e mappa)
Hooks.once("setup", () => TableClient.init());

Hooks.once("ready", () => {
  if (TableClient.active) return;
  TableUser.offerOnce();   // una sola proposta al Master: creare l'utente Tavolo?
});
