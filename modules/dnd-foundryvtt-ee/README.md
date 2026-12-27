# D&D FoundryVTT-EE (Enhanced Edition) · raccolta

Interfaccia accessibile e guidata per **D&D 5e** su Foundry VTT **v14** (sistema **dnd5e 5.3.x**), pensata anche per il gioco dal vivo con lo schermo-mappa appoggiato sul tavolo.

- **ID:** `dnd-foundryvtt-ee`
- **Versione:** 0.96.0 (preferenze nelle Impostazioni, via il pulsante EE) — storico in [CHANGELOG.md](CHANGELOG.md)

Questo modulo non contiene funzioni proprie: **installa e attiva gli altri moduli della raccolta**. Se uno è installato ma spento, all'apertura del mondo il Master vede «Moduli di FoundryVTT-EE da attivare», con «Attiva e ricarica» oppure «Non ora».

## Moduli
| Modulo | ID | Cosa fa |
|---|---|---|
| **Core** | `fvee-core` | Accessibilità per giocatore, temi di classe, «Le mie preferenze», regole 5e, tracker dei turni, modalità telefono, risparmio batteria. Lo richiedono tutti gli altri. |
| **Schermo del Master** | `fvee-gm-screen` | Schermo a scomparsa: preparazione, combattimento, gruppo, regole, ricerca, strumenti |
| **Scheda** | `fvee-sheet` | Scheda del personaggio semplificata, fino al 250% |
| **Tavolo** | `fvee-table` | Mappa su un secondo schermo sul tavolo, miniature fisiche, zone da svelare |
| **Pedine e tiri** | `fvee-tokens` | Menu della pedina col tasto destro, finestra del tiro più semplice |
| **Ricerca** | `fvee-search` | Ricerca veloce dei giocatori |
| **Diario** | `fvee-diary` | Diario di gruppo «Riassunti» (funziona anche da solo) |

## Guida rapida
| Cosa | Come si apre |
|---|---|
| Le mie preferenze | Barra a destra, scheda Impostazioni → «Le mie preferenze EE», oppure `Alt+P` |
| Modalità accessibile · ingrandimento (100–250%) | `Alt+A` · `Alt+=` / `Alt+-` |
| La mia scheda | Icona «La mia scheda» nella barra a sinistra (gruppo Pedine), `Alt+S`, oppure menu ⋮ della scheda standard → «Vista accessibile» |
| Schermo del Master | Linguetta «Schermo» in basso, `Alt+M` (solo Master) |
| Schermo del tavolo | *Configura impostazioni* → «D&D FoundryVTT-EE · Core» → «Configura il tavolo» (Master) |
| Menu della pedina | Tasto destro sulla pedina |
| Ricerca veloce | Lente nella scheda o nel menu a sinistra |
| Diario | Diario «Riassunti» |

Le scorciatoie si cambiano in *Configura comandi* e il cambio vale solo per il tuo dispositivo.

## Principi
- **Le preferenze sono per singolo dispositivo** (`scope: "client"`): accessibilità, ingrandimento, contrasto e semplificazione cambiano solo per chi le imposta.
- **Nessuna modifica alla UI di Foundry né agli attori.** Spegnendo i moduli, Foundry torna com'era.
- **Funziona con le finestre staccate di v14**, che si possono trascinare su uno schermo esterno.

## Disinstallazione
Disattiva e rimuovi i moduli. Le preferenze restano nel browser (chiavi `fvee-core.*` e `fvee-diary.*`; prima della 0.87 `dnd-foundryvtt-ee.*`). I segni lasciati sui documenti sono innocui a moduli spenti.
