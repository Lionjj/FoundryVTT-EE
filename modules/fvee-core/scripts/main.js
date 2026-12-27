/**
 * D&D FoundryVTT-EE — entry point.
 * Principio: il modulo NON modifica la UI core di Foundry né i dati degli attori.
 * Tutto ciò che è visivo vive dentro elementi .fvee-app del modulo stesso.
 */
import "./perf/boot-times.js";   // v0.91.0: per primo, così misura da subito
import { migrateClientEarly, migrateWorld } from "./migrate.js";
import { MODULE_ID } from "./constants.js";
import { API, REFRESH_COMBAT, callApi } from "./api.js";
import { registerSettings } from "./settings.js";
import { registerKeybindings } from "./keybindings.js";
import { ClientProfile } from "./client-profile.js";
import { PowerSaver } from "./power-saver.js";
import { IdleFps } from "./perf/idle-fps.js";
import { Economy } from "./rules/economy.js";
import { checkCompatibility } from "./compat/dnd5e-adapter.js";
import { QuickSettingsApp } from "./apps/quick-settings.js";
import "./ui/settings-button.js";   // v0.96.0: «Le mie preferenze EE» nella scheda Impostazioni
import { LabTools } from "./dev/lab-tools.js";
import { registerUiHooks } from "./hooks/ui-hooks.js";
import { Concentration } from "./rules/concentration.js";
import { CompactMode } from "./ui/compact-mode.js";
import { Menus } from "./ui/menus.js";
import { MapLean } from "./ui/map-lean.js";
import { AutoDamage } from "./rules/auto-damage.js";
import { Recharge } from "./rules/recharge.js";
import { ReadyAction } from "./rules/ready-action.js";
import { Cover } from "./rules/cover.js";
import { TurnTracker } from "./ui/turn-tracker.js";

Hooks.once("init", () => {
  migrateClientEarly();   // v0.87.0: preferenze e tasti dal vecchio nome, prima di leggerli
  registerSettings();
  game.settings.register(MODULE_ID, "legacyMigrated", { scope: "world", config: false, type: Boolean, default: false });
  registerKeybindings();
  registerUiHooks();
  Concentration.register();  // TS di concentrazione in vista con la CD, finché non è fatto
  AutoDamage.register(); // se l'attacco colpisce, i danni si tirano subito (telefono: niente chat)
  Economy.register(); // azioni del turno: il Master attivo le azzera a ogni turno
  Recharge.register(() => Hooks.callAll(REFRESH_COMBAT)); // Ricarica 5–6 dei mostri a inizio turno
  ReadyAction.register(); // azioni preparate: scadono all'inizio del turno di chi le ha preparate
  Cover.register(() => Hooks.callAll(REFRESH_COMBAT)); // copertura: si toglie quando il token si muove
  IdleFps.register(); // mappa a riposo: 10 fps quando nulla si muove (solo questo dispositivo)
  Menus.register(); // menu laterali con nomi e gruppi (solo su questo dispositivo)
  // v0.86.0: il diario è il modulo separato «fvee-diary» (richiesto dalla raccolta)
  TurnTracker.register(); // v0.71.0: tracker dei turni a ritratti sopra la mappa

  // API pubblica minima (utile per macro e per le fasi successive)
  game.modules.get(MODULE_ID).api = Object.assign(API, {
    openPreferences: () => QuickSettingsApp.open(),
    profile: ClientProfile,
    lab: LabTools
  });
});

// Se cambia il personaggio assegnato, il tema "automatico" segue la nuova classe
Hooks.on("updateUser", (user, changes) => {
  if (user.isSelf && ("character" in changes)) ClientProfile.apply();
});

// v0.90.0: telefono — prima che Foundry inizi a caricare la mappa (la legge subito dopo «setup»)
Hooks.once("setup", () => CompactMode.early());

Hooks.once("ready", () => {
  migrateWorld().catch(err => console.warn(`${MODULE_ID} | copia dei dati`, err));   // v0.87.0: una volta per mondo, dal Master
  checkCompatibility();
  PowerSaver.init(); // risparmio batteria (solo questo dispositivo; mai sul Tavolo in automatico)
  if (callApi("isTableClient")) return; // sul Tavolo (modulo «fvee-table») niente pulsanti né pannelli del modulo
  ClientProfile.apply();
  CompactMode.init(); // telefono: scheda a tutto schermo
  MapLean.init(); // v0.78.0: «Mappa essenziale» (solo questo dispositivo)
});
