/**
 * D&D FoundryVTT-EE — entry point.
 * Principio: il modulo NON modifica la UI core di Foundry né i dati degli attori.
 * Tutto ciò che è visivo vive dentro elementi .fvee-app del modulo stesso.
 */
import { offerActivation } from "./collection.js";
import { MODULE_ID } from "./constants.js";
import { registerSettings } from "./settings.js";
import { registerKeybindings } from "./keybindings.js";
import { ClientProfile } from "./client-profile.js";
import { PowerSaver } from "./power-saver.js";
import { IdleFps } from "./perf/idle-fps.js";
import { Economy } from "./rules/economy.js";
import { checkCompatibility } from "./compat/dnd5e-adapter.js";
import { QuickSettingsApp } from "./apps/quick-settings.js";
import { Launcher } from "./ui/launcher.js";
import { LabTools } from "./dev/lab-tools.js";
import { registerUiHooks } from "./hooks/ui-hooks.js";
import { registerRollDialogHooks } from "./hooks/roll-dialog.js";
import { registerTokenHudHooks } from "./hooks/token-hud.js";
import { registerTokenRadialHooks } from "./hooks/token-radial.js";
import { Concentration } from "./rules/concentration.js";
import { CompactMode } from "./ui/compact-mode.js";
import { Menus } from "./ui/menus.js";
import { MapLean } from "./ui/map-lean.js";
import { GmScreen, registerGmScreen } from "./apps/gm-screen.js";
import { TableUser } from "./table/table-user.js";
import { TableSetupApp } from "./apps/table-setup.js";
import { TableClient } from "./table/table-client.js";
import { registerMinisHud } from "./table/table-minis.js";
import { AutoDamage } from "./rules/auto-damage.js";
import { Recharge } from "./rules/recharge.js";
import { ReadyAction } from "./rules/ready-action.js";
import { Cover } from "./rules/cover.js";
import { AccessibleSheet, registerSheetHooks, registerAccessibleActorSheet } from "./apps/accessible-sheet.js";
import { PlayerSearchApp, registerPlayerSearch } from "./apps/player-search.js";
import { TurnTracker } from "./ui/turn-tracker.js";

Hooks.once("init", () => {
  registerSettings();
  registerKeybindings();
  registerUiHooks();
  registerRollDialogHooks(); // finestra del tiro di dnd5e più grande e semplice
  registerTokenRadialHooks();   // v0.79.0: menu radiale della pedina (a scelta di ogni giocatore)
  registerTokenHudHooks();   // menu del token (tasto destro) con nomi e condizioni leggibili
  Concentration.register();  // TS di concentrazione in vista con la CD, finché non è fatto
  AutoDamage.register(); // se l'attacco colpisce, i danni si tirano subito (telefono: niente chat)
  Economy.register(); // azioni del turno: il Master attivo le azzera a ogni turno
  Recharge.register(() => GmScreen.instance?.refreshCombat()); // Ricarica 5–6 dei mostri a inizio turno
  ReadyAction.register(); // azioni preparate: scadono all'inizio del turno di chi le ha preparate
  Cover.register(() => GmScreen.instance?.refreshCombat()); // copertura: si toglie quando il token si muove
  IdleFps.register(); // mappa a riposo: 10 fps quando nulla si muove (solo questo dispositivo)
  registerSheetHooks();
  Menus.register(); // menu laterali con nomi e gruppi (solo su questo dispositivo)
  registerGmScreen(); // schermo del Master (solo GM)
  TableUser.registerHooks(); // utente Tavolo: permessi Osservatore sui nuovi PG
  registerMinisHud(); // Master: interruttore "Miniatura fisica" nel menu del token
  registerAccessibleActorSheet(); // compare in "Configura scheda" (non predefinita)
  // v0.86.0: il diario è il modulo separato «fvee-diary» (richiesto dalla raccolta)
  registerPlayerSearch(); // v0.67.0: ricerca dei giocatori (menu a sinistra)
  TurnTracker.register(); // v0.71.0: tracker dei turni a ritratti sopra la mappa

  // API pubblica minima (utile per macro e per le fasi successive)
  game.modules.get(MODULE_ID).api = {
    openSearch: (actor) => PlayerSearchApp.open({ actor }),
    openPreferences: () => QuickSettingsApp.open(),
    toggleGmScreen: force => GmScreen.toggle(force),
    table: TableUser,
    openTableSetup: () => new TableSetupApp().render({ force: true }),
    openTableControl: async () => { await GmScreen.toggle(true); GmScreen.instance?.setMode("table"); },
    openSheet: actor => AccessibleSheet.open(actor ?? AccessibleSheet.defaultActor()),
    profile: ClientProfile,
    lab: LabTools
  };
});

// Se cambia il personaggio assegnato, il tema "automatico" segue la nuova classe
Hooks.on("updateUser", (user, changes) => {
  if (user.isSelf && ("character" in changes)) ClientProfile.apply();
});

// Utente Tavolo: solo mappa (deciso prima che Foundry disegni interfaccia e mappa)
Hooks.once("setup", () => TableClient.init());

Hooks.once("ready", () => {
  checkCompatibility();
  offerActivation().catch(err => console.warn("dnd-foundryvtt-ee | raccolta", err));   // v0.86.1: moduli della raccolta spenti
  PowerSaver.init(); // risparmio batteria (solo questo dispositivo; mai sul Tavolo in automatico)
  if (TableClient.active) return; // sul Tavolo niente pulsanti né pannelli del modulo
  Launcher.render();
  ClientProfile.apply();
  CompactMode.init(); // telefono: scheda a tutto schermo
  MapLean.init(); // v0.78.0: «Mappa essenziale» (solo questo dispositivo)
  TableUser.offerOnce(); // una sola proposta al Master: creare l'utente Tavolo?
});
