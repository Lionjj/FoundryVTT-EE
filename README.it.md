# FoundryVTT-EE

[English](README.md) · **Italiano**

Un'interfaccia accessibile e guidata per **Dungeons & Dragons 5e** su **Foundry Virtual Tabletop v14** (sistema dnd5e 5.3.x). È pensata per i giocatori ipovedenti, per il Master durante il combattimento e per il gioco dal vivo, con la mappa su uno schermo appoggiato sul tavolo.

FoundryVTT-EE è una **raccolta di moduli Foundry**. Ogni parte si può usare da sola. Il modulo raccolta li installa e li attiva tutti insieme.

## Moduli

| Modulo | ID | Cosa fa | Stato |
|---|---|---|---|
| **D&D FoundryVTT-EE** (raccolta) | `dnd-foundryvtt-ee` | Installa e attiva tutti i moduli qui sotto. | 0.87.0 |
| **Core** | `fvee-core` | Accessibilità per giocatore, ingrandimento fino al 250%, alto contrasto, font leggibile, temi di classe, risparmio batteria, regole 5e (economia delle azioni, concentrazione, copertura, durate, ricarica, azioni preparate), tracker dei turni a ritratti, modalità telefono. Lo richiedono tutti gli altri moduli. | 1.0.0 |
| **Schermo del Master** | `fvee-gm-screen` | Schermo a scomparsa per il Master: preparazione, combattimento con azioni e risorse dei mostri, gruppo, regole, ricerca, strumenti | 1.0.0 |
| **Scheda** | `fvee-sheet` | Scheda del personaggio semplificata con comandi grandi, PF e PF temporanei, ispirazione, passaggio di livello | 1.0.0 |
| **Tavolo** | `fvee-table` | Mappa su un secondo schermo steso sul tavolo, scala reale, miniature fisiche, zone da svelare, tracker a due lati; aggiunge la modalità «Tavolo» allo Schermo del Master | 1.0.0 |
| **Pedine e tiri** | `fvee-tokens` | Menu radiale della pedina col tasto destro, menu classico leggibile, finestra del tiro più semplice | 1.0.0 |
| **Ricerca** | `fvee-search` | Ricerca veloce per i giocatori, con le categorie scelte dal Master | 1.0.0 |
| **Diario** | `fvee-diary` | Diario di gruppo «Riassunti»: pagina della sessione pronta, nota veloce, collegamenti con `@`, pagine NPC, Luoghi e Linea del tempo che si aggiornano da sole, «La volta scorsa». Funziona anche senza D&D. | 1.0.2 |

## Principi

- **Ogni preferenza è del singolo giocatore, sul suo dispositivo** (scope `client` di Foundry). Accendere l'ingrandimento o l'alto contrasto non cambia mai quello che vedono gli altri.
- **Basso carico mentale:** un pulsante per funzione, comandi grandi, aiuto nei suggerimenti invece che in muri di testo.
- **Nessuna modifica distruttiva:** i moduli non cambiano Foundry, gli attori o i dati già presenti nel mondo. Spegnendo un modulo, Foundry torna com'era.
- **Leggero sulla batteria:** niente controlli continui, niente animazioni continue se non le chiedi, e un risparmio batteria a scelta.

## Installazione

In Foundry: *Moduli aggiuntivi → Installa modulo*, poi incolla uno di questi indirizzi del manifesto.

- Tutta la raccolta: `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`
- Solo il Diario: `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json`

**Requisiti:** Foundry VTT v14. La raccolta richiede anche il sistema dnd5e 5.3.x; il Diario funziona con qualsiasi sistema.

## Lingue

Italiano (principale) e inglese.

## Struttura del repository

```
modules/dnd-foundryvtt-ee/   modulo raccolta (installa gli altri)
modules/fvee-*/               una cartella per modulo (ognuno richiede solo fvee-core; il Diario niente)
rilasci (GitHub)             uno .zip e un manifesto per ogni modulo, per ogni versione
```

Ogni modulo ha il suo `CHANGELOG.md`.

## Licenza

[MIT](LICENSE). I font in `modules/fvee-core/fonts/` mantengono la loro licenza SIL Open Font License (vedi i file `OFL-*` in quella cartella).
