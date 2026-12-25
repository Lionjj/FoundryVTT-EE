# D&D FoundryVTT-EE (Enhanced Edition)

Modulo per Foundry VTT **v14** e sistema **dnd5e 5.3.x**. Offre un'interfaccia accessibile e guidata, pensata anche per il gioco dal vivo con lo schermo-mappa appoggiato sul tavolo.

- **ID:** `dnd-foundryvtt-ee`
- **Versione:** 0.87.0 (la raccolta diventa otto moduli autonomi) — storico in [CHANGELOG.md](CHANGELOG.md)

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
   `ln -s "<progetto>/modules/dnd-foundryvtt-ee" "~/Library/Application Support/FoundryVTT/Data/modules/dnd-foundryvtt-ee"`, e lo stesso per ogni cartella `modules/fvee-*`
3. Avvia Foundry e apri **solo** il mondo `ee-lab`. Attiva il modulo da *Gestisci moduli*.

## Disinstallazione pulita
Disattiva i moduli e rimuovi i collegamenti. Le preferenze stanno nel `localStorage` del browser, con chiavi `fvee-core.*` e `fvee-diary.*` (dalla 0.87; prima `dnd-foundryvtt-ee.*`). I segni sui documenti sono innocui a modulo spento.

## Struttura
Dalla 0.87 questo modulo è solo la **raccolta**: richiede gli altri e propone al Master di attivarli.
```
modules/dnd-foundryvtt-ee/   raccolta (scripts/collection.js: «Moduli da attivare»)
modules/fvee-core/           Core: accessibilità, temi, preferenze, regole 5e, tracker, pulsante EE, telefono,
                             motore di ricerca, registro comune api.js, copia dei dati dal vecchio nome (migrate.js)
modules/fvee-gm-screen/      Schermo del Master
modules/fvee-sheet/          Scheda accessibile e passaggio di livello
modules/fvee-table/          Tavolo (secondo schermo, miniature, zone, tracker a due lati)
modules/fvee-tokens/         Menu della pedina e finestra del tiro
modules/fvee-search/         Ricerca dei giocatori
modules/fvee-diary/          Diario (funziona anche da solo)
```
Ogni modulo richiede solo il Core. Si parlano col registro comune `game.modules.get("fvee-core").api`: il Core chiama una funzione solo se il modulo che la porta è attivo. I dati restano sotto il nome `fvee-core` (il Diario sotto `fvee-diary`).
