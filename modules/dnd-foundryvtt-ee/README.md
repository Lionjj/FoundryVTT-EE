# D&D FoundryVTT-EE (Enhanced Edition)

Modulo per Foundry VTT **v14** e sistema **dnd5e 5.3.x**. Offre un'interfaccia accessibile e guidata, pensata anche per il gioco dal vivo con lo schermo-mappa appoggiato sul tavolo.

- **ID:** `dnd-foundryvtt-ee`
- **Versione:** 0.86.1 (avviso per attivare i moduli della raccolta, licenza MIT) — storico in [CHANGELOG.md](CHANGELOG.md)

## Principi
- **Le preferenze sono per singolo dispositivo** (`scope: "client"`). Accessibilità, ingrandimento, contrasto e semplificazione cambiano solo per chi le imposta.
- **Nessuna modifica alla UI core né agli attori.** Tutto il CSS è confinato in `.fvee-app`. Se disattivi il modulo, Foundry torna identico a prima.
- **Funziona con le finestre "staccate" di v14.** Le finestre del modulo si possono staccare e trascinare sullo schermo esterno.

## Cosa c'è in questa versione
| Funzione | Come si apre |
|---|---|
| **Scheda accessibile** | Pulsante **EE** → «La mia scheda», `Alt+S`, oppure dal menu ⋮ della scheda standard → «Vista accessibile» |
| Pannello **Le mie preferenze** | Pulsante **EE** → «Le mie preferenze», `Alt+P`, oppure Impostazioni → Configura impostazioni → D&D FoundryVTT-EE |
| Lente sulle schede standard | Menu ⋮ della scheda → Ingrandisci/Riduci scheda |
| **Tema liquid glass** (12 classi + Master, «Automatico» dalla classe) | Pannello preferenze → sezione «Tema» |
| Modalità accessibile on/off | `Alt+A` |
| Ingrandimento ±10% (100–250%) | `Alt+=` / `Alt+-` |
| Profilo **Schermo del tavolo** | Pannello preferenze → «Tipo di schermo» |
| Strumenti di laboratorio (solo GM, solo mondo `ee-lab`) | Pannello preferenze → «Prepara attori di prova» |

Le scorciatoie si possono cambiare da *Configura comandi*, e il cambio vale solo per il tuo dispositivo.

## Installazione per lo sviluppo (solo mondo di test)
1. Chiudi Foundry.
2. Crea il collegamento simbolico:
   `ln -s "<progetto>/modules/dnd-foundryvtt-ee" "~/Library/Application Support/FoundryVTT/Data/modules/dnd-foundryvtt-ee"` (e lo stesso per `modules/fvee-diary`)
3. Avvia Foundry e apri **solo** il mondo `ee-lab`. Attiva il modulo da *Gestisci moduli*.

## Disinstallazione pulita
Disattiva il modulo e rimuovi il collegamento. Nel mondo non restano dati: le preferenze stanno nel `localStorage` del browser, con chiavi `dnd-foundryvtt-ee.*`.

## Struttura
```
scripts/main.js              entry point (init / ready)
scripts/constants.js         ID, prefissi, limiti
scripts/settings.js          impostazioni (client) + 1 impostazione di mondo per il GM
scripts/keybindings.js       scorciatoie
scripts/client-profile.js    preferenze → classi CSS e scala sugli elementi del modulo
scripts/compat/              adapter dnd5e (unico punto che conosce lo schema del sistema)
scripts/apps/                finestre ApplicationV2
scripts/ui/launcher.js       pulsante EE
scripts/dev/lab-tools.js     preparazione del mondo di test (bloccata fuori da ee-lab)
scripts/rules/, hooks/       Fase 4: action economy, suggerimenti, combattimento
scripts/themes.js            catalogo temi di classe + applicazione per-client
styles/                      token, layout, temi, alto contrasto, font leggibile
fonts/                       Atkinson Hyperlegible, Cinzel, Fraunces (licenza SIL OFL, vedi file OFL-*)
lang/                        it (principale), en
```
