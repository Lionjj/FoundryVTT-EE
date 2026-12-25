/**
 * D&D FoundryVTT-EE · Ricerca — avvio.
 * Ricerca veloce per i giocatori (lente nella scheda e nel menu a sinistra): incantesimi, oggetti, privilegi,
 * diario e, se il Master lo permette, mostri; filtri, preferiti, confronto, aggiungi al personaggio.
 * Richiede il Core (fvee-core): il motore di ricerca e le scelte del Master per il mondo restano lì.
 * Aggiunge al registro comune: openSearch.
 */
import { MODULE_ID } from "./constants.js";
import { API } from "../../fvee-core/scripts/api.js";
import { PlayerSearchApp, registerPlayerSearch } from "./apps/player-search.js";
import { PlayerSearchPacksApp } from "./apps/player-search-packs.js";

Hooks.once("init", () => {
  registerPlayerSearch();   // lente nel menu a sinistra
  game.settings.registerMenu(MODULE_ID, "playerSearchPacksMenu", {
    name: "FVEE.PSearch.Packs.MenuName", label: "FVEE.PSearch.Packs.MenuLabel", hint: "FVEE.PSearch.Packs.MenuHint",
    icon: "fa-solid fa-book-atlas", type: PlayerSearchPacksApp, restricted: true
  });
  API.openSearch = actor => PlayerSearchApp.open({ actor });
});
