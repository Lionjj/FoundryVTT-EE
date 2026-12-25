# FoundryVTT-EE

[English](README.md) · **Italiano**

Un'interfaccia accessibile e guidata per **Dungeons & Dragons 5e** su **Foundry Virtual Tabletop v14** (sistema dnd5e 5.3.x). È pensata per i giocatori ipovedenti, per il Master durante il combattimento e per il gioco dal vivo, con la mappa su uno schermo appoggiato sul tavolo.

FoundryVTT-EE è una **raccolta di moduli Foundry**. Ogni parte si può usare da sola. Il modulo raccolta li installa e li attiva tutti insieme.

## Moduli

| Modulo | ID | Cosa fa | Stato |
|---|---|---|---|
| **D&D FoundryVTT-EE** (raccolta) | `dnd-foundryvtt-ee` | Installa tutti i moduli qui sotto. Contiene ancora le parti non ancora separate. | 0.86.1 |
| **Diario** | `fvee-diary` | Diario di gruppo «Riassunti»: pagina della sessione pronta, nota veloce, collegamenti con `@`, pagine NPC, Luoghi e Linea del tempo che si aggiornano da sole, «La volta scorsa». Funziona anche senza D&D. | 1.0.1 · separato |
| Core | `fvee-core` | Accessibilità per giocatore, ingrandimento fino al 250%, alto contrasto, font leggibile, temi di classe, risparmio batteria | nella raccolta, in separazione |
| Regole 5e | `fvee-rules` | Economia delle azioni (azione, azione bonus, reazione, movimento), concentrazione, copertura, durate, ricarica, azioni leggendarie, azioni preparate | nella raccolta, in separazione |
| Scheda | `fvee-sheet` | Scheda del personaggio semplificata con comandi grandi, PF e PF temporanei, ispirazione | nella raccolta, in separazione |
| Schermo del Master | `fvee-gm-screen` | Schermo a scomparsa per il Master: combattimento, gruppo, regole, ricerca, strumenti | nella raccolta, in separazione |
| Tavolo e tracker dei turni | `fvee-table` | Mappa sul secondo monitor per il gioco dal vivo, miniature, rivelazione della nebbia, tracker dei turni con i ritratti | nella raccolta, in separazione |
| Menu radiale e tiri | `fvee-radial` | Menu ad anello sui token col tasto destro, finestra dei tiri più chiara | nella raccolta, in separazione |
| Ricerca | `fvee-search` | Ricerca rapida per i giocatori, con i filtri scelti dal Master | nella raccolta, in separazione |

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
modules/dnd-foundryvtt-ee/   modulo raccolta (e le parti non ancora separate)
modules/fvee-diary/          modulo Diario
.github/workflows/           prepara il rilascio: uno .zip e un manifesto per ogni modulo
```

Ogni modulo ha il suo `CHANGELOG.md`.

## Licenza

[MIT](LICENSE). I font in `modules/dnd-foundryvtt-ee/fonts/` mantengono la loro licenza SIL Open Font License (vedi i file `OFL-*` in quella cartella).
