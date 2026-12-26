# FoundryVTT-EE

[English](README.md) · **Italiano**

Un'interfaccia accessibile e guidata per **Dungeons & Dragons 5e** su **Foundry Virtual Tabletop v14** (sistema dnd5e 5.3.x). È pensata per i giocatori ipovedenti, per il Master durante il combattimento e per il gioco dal vivo, con la mappa su uno schermo appoggiato sul tavolo.

FoundryVTT-EE è una **raccolta di moduli Foundry**. Ogni modulo funziona col solo Core. Il modulo raccolta li installa e li attiva tutti insieme.

## Moduli

| Modulo | ID | Cosa fa | Versione |
|---|---|---|---|
| **D&D FoundryVTT-EE** (raccolta) | `dnd-foundryvtt-ee` | Installa e attiva tutti i moduli qui sotto. | 0.94.0 |
| **Core** | `fvee-core` | Accessibilità per giocatore, ingrandimento fino al 250%, alto contrasto, font leggibile, temi di classe, risparmio batteria, regole 5e (economia delle azioni, concentrazione, copertura, durate, ricarica, azioni preparate), tracker dei turni a ritratti, modalità telefono. Lo richiedono tutti gli altri moduli. | 1.6.0 |
| **Schermo del Master** | `fvee-gm-screen` | Schermo a scomparsa per il Master: preparazione, combattimento con azioni e risorse dei mostri, gruppo, regole, ricerca, strumenti | 1.0.5 |
| **Scheda** | `fvee-sheet` | Scheda del personaggio semplificata con comandi grandi, PF e PF temporanei, ispirazione, passaggio di livello | 1.1.4 |
| **Tavolo** | `fvee-table` | Mappa su un secondo schermo steso sul tavolo, scala reale, miniature fisiche, zone da svelare, tracker a due lati; aggiunge la modalità «Tavolo» allo Schermo del Master | 1.0.2 |
| **Pedine e tiri** | `fvee-tokens` | Menu radiale della pedina col tasto destro, menu classico leggibile, finestra del tiro più semplice | 1.0.1 |
| **Ricerca** | `fvee-search` | Ricerca veloce per i giocatori, con le categorie scelte dal Master | 1.2.0 |
| **Diario** | `fvee-diary` | Diario di gruppo «Riassunti»: pagina della sessione pronta, nota veloce, collegamenti con `@`, pagine NPC, Luoghi e Linea del tempo che si aggiornano da sole, «La volta scorsa». Funziona anche senza D&D. | 1.1.4 |

## Novità della 0.94.0

- **«Scegli i compendi»:** decidi quali compendi entrano nella ricerca, per tutti, e quali nascondere ai giocatori.
- **Compendi nuovi o modificati:** la ricerca se ne accorge da sola, senza ricaricare.

## Novità della 0.93.0

*0.93.1: pannello «Filtri» più pulito; nelle Regole del Master le «Usate di recente» sono al massimo 3 e si possono svuotare.*

- **«Cerca nel manuale» rifatta:** elenco e lettura affiancati, riquadri per sfogliare, «Regole al volo». Sul telefono una cosa alla volta.
- **In italiano e in inglese:** «palla di fuoco» e «fireball» trovano la stessa voce, anche con un errore di battitura. I nomi italiani arrivano dal modulo [dnd5e-it-translation](https://foundryvtt.com/packages/dnd5e-it-translation), se è installato (anche spento).
- **Tutte le pagine delle regole**, con un riassunto italiano in cima quando c'è; niente doppioni fra 2014 e 2024.
- **Schermo del Master:** la ricerca ora mostra davvero i risultati (prima l'elenco restava vuoto).
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## Novità della 0.92.0

- **Telefono: la scheda si apre senza aspettare.** I modelli delle finestre sono già dentro i moduli, invece di arrivare da Foundry uno per uno mentre D&D scarica i suoi dati.

## Novità della 0.91.0

*0.91.1: «Cerca il punto lento» sul telefono, per capire che cosa rallenta l'apertura della scheda.*

- **Avvio più rapido:** ogni modulo si carica come un solo file. Il guadagno si sente soprattutto con una rete lenta.
- **«Tempi di avvio»** sul telefono, in «Le mie preferenze»: mostra quanto dura ogni fase dal login alla scheda. Resta sul dispositivo.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## Novità della 0.90.0

*0.90.1: sul telefono si va dritti alla scheda, senza la configurazione utente davanti.*

Sul telefono la scheda si apre in meno della metà del tempo: la mappa è spenta di base (si riaccende in «Le mie preferenze»). In alto nella scheda ci sono «Diario» e «Nota veloce». Su PC e tablet non cambia nulla.

## Novità della 0.89.0

*0.89.2: la barra del diario resta ferma passando da una scheda all'altra.*

*0.89.1: sul telefono e a 250% i titoli lunghi della scheda e la ricerca del diario non si tagliano più.*

Il Diario si apre sulle sessioni come schede, dalla più recente, con presenti, «Da ricordare», NPC e Luoghi. NPC e Luoghi diventano una galleria con ritratti: aprendone uno vedi in quali sessioni compare e la frase intorno al nome. Accanto a ogni sessione c'è «In questa pagina», e la ricerca in alto colora le parole trovate («1 di 3», Invio per la successiva). Sul telefono il diario va a tutto schermo e il pulsante EE ha «Diario» e «Nota veloce». Ogni giocatore può spegnere la vista nuova in «Le mie preferenze»; nel mondo non si salva nulla di nuovo.

## Novità della 0.88.0

Più leggero e ordinato, stesso aspetto e stesso comportamento: lo stile della Scheda e della Ricerca ora sta nei loro moduli (un modulo spento non carica più il suo stile), il codice della Scheda e dello Schermo del Master è diviso in file più piccoli, e a 250% le schede del Tavolo e la maniglia dello Schermo non si schiacciano né si coprono più. **Dopo l'aggiornamento riavvia Foundry**: legge i nuovi fogli di stile solo all'avvio.

Nella 0.87.0 il modulo unico è stato diviso nei moduli qui sopra. Ognuno funziona col solo Core, e spegnendone uno spariscono anche i suoi pulsanti, tasti e preferenze. Storico completo nel [CHANGELOG](modules/dnd-foundryvtt-ee/CHANGELOG.md).

## Guida rapida

| Cosa | Modulo | Come si apre |
|---|---|---|
| Le mie preferenze (ingrandimento, contrasto, font, tema, batteria) | Core | Pulsante **EE** → «Le mie preferenze», oppure `Alt+P` |
| Modalità accessibile sì/no · ingrandimento ±10% (100–250%) | Core | `Alt+A` · `Alt+=` / `Alt+-` |
| Tracker dei turni a ritratti | Core | Compare da solo in combattimento (ogni giocatore può spegnerlo) |
| Telefono: solo la scheda, a tutto schermo | Core | Le mie preferenze → «Solo la scheda del personaggio» |
| La mia scheda | Scheda | Pulsante **EE** → «La mia scheda», `Alt+S`, oppure menu ⋮ della scheda standard → «Vista accessibile» |
| Schermo del Master | Schermo del Master | Linguetta «Schermo» in basso, oppure `Alt+M` (solo Master) |
| Preparare lo schermo del tavolo | Tavolo | *Configura impostazioni* → «D&D FoundryVTT-EE · Core» → «Schermo del tavolo» → «Configura il tavolo» (Master) |
| Menu della pedina | Pedine e tiri | Tasto destro sulla pedina |
| Ricerca veloce | Ricerca | Lente nella scheda o nel menu a sinistra |
| Diario di gruppo | Diario | Diario «Riassunti» |

Ogni scorciatoia si può cambiare in *Configura comandi*, e il cambio vale solo per il tuo dispositivo.

## Principi

- **Ogni preferenza è del singolo giocatore, sul suo dispositivo** (scope `client` di Foundry). Accendere l'ingrandimento o l'alto contrasto non cambia mai quello che vedono gli altri.
- **Basso carico mentale:** un pulsante per funzione, comandi grandi, aiuto nei suggerimenti invece che in muri di testo.
- **Nessuna modifica distruttiva:** i moduli non cambiano Foundry, gli attori o i dati già presenti nel mondo. Spegnendo un modulo, Foundry torna com'era.
- **Leggero sulla batteria:** niente controlli continui, niente animazioni continue se non le chiedi, e un risparmio batteria a scelta.

## Installazione

In Foundry: *Moduli aggiuntivi → Installa modulo*, poi incolla l'indirizzo di un manifesto.

- **Tutta la raccolta (consigliato):** `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`. Foundry installa tutti i moduli; aprendo il mondo, al Master viene chiesto di accenderli con «Attiva e ricarica».
- **Moduli singoli:** ognuno richiede solo il Core (il Diario niente).

| Modulo | Manifesto |
|---|---|
| Core | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-core.json` |
| Schermo del Master | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-gm-screen.json` |
| Scheda | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-sheet.json` |
| Tavolo | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-table.json` |
| Pedine e tiri | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-tokens.json` |
| Ricerca | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-search.json` |
| Diario | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json` |

**Requisiti:** Foundry VTT v14 e il sistema dnd5e 5.3.x. Il Diario funziona con qualsiasi sistema.

**Aggiornare dalla 0.86 o precedenti:** non si perde niente. Le preferenze del dispositivo e i tasti si copiano all'avvio; le impostazioni del mondo e i dati salvati sui documenti li copia il Master una volta. I dati vecchi non vengono mai cancellati.

## Lingue

Italiano (principale) e inglese.

## Struttura del repository

```
modules/dnd-foundryvtt-ee/   modulo raccolta (installa gli altri)
modules/fvee-*/               una cartella per modulo (ognuno richiede solo fvee-core; il Diario niente)
rilasci (GitHub)             uno .zip e un manifesto per ogni modulo, per ogni versione
```

In ogni modulo Foundry carica `dist/`, che è generato: i sorgenti da leggere sono in `scripts/` e `styles/`. Ogni modulo ha il suo `CHANGELOG.md`.

## Licenza

[MIT](LICENSE). I font in `modules/fvee-core/fonts/` mantengono la loro licenza SIL Open Font License (vedi i file `OFL-*` in quella cartella).
