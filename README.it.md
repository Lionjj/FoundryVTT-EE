<p align="center">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/hero-still.webp">
  <img src="docs/media/it/hero.svg" alt="Una storia in sei scene; alla fine di ognuna compaiono tre punti che riassumono la funzione. Davanti al castello un'arciera scocca una freccia: colpisce il cristallo dell'oracolo, che ingrandisce e rende ad alto contrasto una lapide illeggibile. La luce diventa l'occhio di un guardiano che, dietro lo schermo del Master, controlla i punti ferita dei mostri. Il suo raggio raggiunge uno gnomo in biblioteca: cerca palla di fuoco e l'incantesimo esplode dal libro. Le fiamme diventano le torce di una sala dove un golem muove le miniature su una mappa. Il d20 rotola, fa 20 e diventa la tenda di un campo, dove un cubo gelatinoso custodisce il diario e un'eroina legge la scheda sul telefono." width="100%">
</picture>
</p>

<h1 align="center">FoundryVTT-EE</h1>

<p align="center"><a href="README.md">English</a> · <b>Italiano</b></p>

<p align="center">
  <a href="https://github.com/Lionjj/FoundryVTT-EE/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/Lionjj/FoundryVTT-EE?color=a81c22&labelColor=1d1411"></a>
  <img alt="Foundry VTT v14" src="https://img.shields.io/badge/Foundry_VTT-v14-c97a24?labelColor=1d1411">
  <img alt="dnd5e 5.3.x" src="https://img.shields.io/badge/dnd5e-5.3.x-c97a24?labelColor=1d1411">
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-f4c25f?labelColor=1d1411"></a>
</p>

<p align="center"><a href="#guarda-come-funziona">Guarda come funziona</a> · <a href="#installazione">Installazione</a> · <a href="#moduli">Moduli</a> · <a href="#guida-rapida">Guida rapida</a> · <a href="#novità">Novità</a></p>

Un'interfaccia accessibile e guidata per **Dungeons & Dragons 5e** su **Foundry Virtual Tabletop v14** (sistema dnd5e 5.3.x). È pensata per i giocatori ipovedenti, per il Master durante il combattimento e per il gioco dal vivo, con la mappa su uno schermo appoggiato sul tavolo.

FoundryVTT-EE è una **raccolta di moduli Foundry**. Ogni modulo funziona col solo Core. Il modulo raccolta li installa e li attiva tutti insieme.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## Guarda come funziona

Le animazioni mostrano l'interfaccia vera. Se sul tuo dispositivo hai ridotto le animazioni, vedi immagini ferme.

### 🛡️ La scheda dell'eroe

Pulsanti grandi, un argomento per scheda: cosa posso fare, incantesimi, abilità, inventario. Ogni giocatore può scegliere un tema di classe, e lo vede solo lui.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/scheda-still.webp">
  <img src="docs/media/it/scheda.webp" alt="La scheda di Perrin passa da Combattimento a Incantesimi, Abilità e Inventario, poi cambia colori con tre temi di classe" width="100%">
</picture>

`Alt+S` · modulo **Scheda**

### 👁️ Vista da aquila

Ingrandimento fino al 250%, alto contrasto e font leggibile. La pagina si ridispone invece di tagliarsi, e gli altri giocatori non vedono alcun cambiamento.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/accessibilita-still.webp">
  <img src="docs/media/it/accessibilita.webp" alt="La scheda si ingrandisce dal 100 al 200 per cento, poi passa ad alto contrasto e font leggibile" width="100%">
</picture>

`Alt+A` accende · `Alt+=` ingrandisce · modulo **Core**

### 📖 Cerca nel manuale

Scrivi «palla di fuoco» o «fireball»: è la stessa voce. L'elenco sta a sinistra, la lettura a destra, i filtri a un tocco.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/ricerca-still.webp">
  <img src="docs/media/it/ricerca.webp" alt="La ricerca trova Palla di fuoco e Prono, poi filtra gli incantesimi di livello 3" width="100%">
</picture>

Lente nella scheda · modulo **Ricerca**

### 🐉 Lo Schermo del Master

Sale dal basso quando serve. In combattimento mostra iniziativa, azioni e risorse dei mostri; fuori, gruppo, regole, ricerca e strumenti.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/master-still.webp">
  <img src="docs/media/it/master.webp" alt="Lo Schermo del Master sale dal basso e passa da Combattimento a Generale e Tavolo" width="100%">
</picture>

`Alt+M` · modulo **Schermo del Master**

### 📜 Il diario della campagna

Una scheda per ogni sessione, con chi c'era e cosa ricordare. NPC e Luoghi si raccolgono da soli quando li citi con `@`.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/diario-still.webp">
  <img src="docs/media/it/diario.webp" alt="Il diario mostra le sessioni, la galleria degli NPC, quella dei Luoghi e una ricerca" width="100%">
</picture>

Diario «Riassunti» · modulo **Diario**

### 🎯 Il menu della pedina

Tasto destro sulla pedina: scheda, bersaglio, condizioni, copertura e azioni rapide in cerchio attorno a lei.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/pedina-still.webp">
  <img src="docs/media/it/pedina.webp" alt="Il menu radiale si apre attorno alla pedina e il cursore passa sulle sue voci" width="560">
</picture>

Modulo **Pedine e tiri**

### 📱 Dal telefono

Solo la scheda, a tutto schermo, con diario e nota veloce sempre in alto.

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/media/it/telefono-still.webp">
  <img src="docs/media/it/telefono.webp" alt="La scheda sul telefono scorre fra azioni, incantesimi e privilegi" width="300">
</picture>

Le mie preferenze → «Solo la scheda del personaggio» · modulo **Core**

**E al tavolo dal vivo?** Il modulo **Tavolo** porta la mappa su uno schermo steso fra i giocatori, in scala reale per le miniature vere, con le zone da svelare e i turni leggibili da due lati.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## Installazione

In Foundry: *Moduli aggiuntivi → Installa modulo*, poi incolla l'indirizzo di un manifesto.

- **Tutta la raccolta (consigliato):** `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/dnd-foundryvtt-ee.json`. Foundry installa tutti i moduli; aprendo il mondo, al Master viene chiesto di accenderli con «Attiva e ricarica».
- **Moduli singoli:** ognuno richiede solo il Core (il Diario niente).

<details>
<summary>Indirizzi dei moduli singoli</summary>

| Modulo | Manifesto |
|---|---|
| Core | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-core.json` |
| Schermo del Master | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-gm-screen.json` |
| Scheda | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-sheet.json` |
| Tavolo | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-table.json` |
| Pedine e tiri | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-tokens.json` |
| Ricerca | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-search.json` |
| Diario | `https://github.com/Lionjj/FoundryVTT-EE/releases/latest/download/fvee-diary.json` |

</details>

**Requisiti:** Foundry VTT v14 e il sistema dnd5e 5.3.x. Il Diario funziona con qualsiasi sistema.

**Aggiornare dalla 0.86 o precedenti:** non si perde niente. Le preferenze del dispositivo e i tasti si copiano all'avvio; le impostazioni del mondo e i dati salvati sui documenti li copia il Master una volta. I dati vecchi non vengono mai cancellati.

## Moduli

| Modulo | ID | Cosa fa | Versione |
|---|---|---|---|
| **D&D FoundryVTT-EE** (raccolta) | `dnd-foundryvtt-ee` | Installa e attiva tutti i moduli qui sotto. | 0.96.0 |
| **Core** | `fvee-core` | Accessibilità per giocatore, ingrandimento fino al 250%, alto contrasto, font leggibile, temi di classe, risparmio batteria, regole 5e (economia delle azioni, concentrazione, copertura, durate, ricarica, azioni preparate), tracker dei turni a ritratti, modalità telefono. Lo richiedono tutti gli altri moduli. | 1.8.0 |
| **Schermo del Master** | `fvee-gm-screen` | Schermo a scomparsa per il Master: preparazione, combattimento con azioni e risorse dei mostri, gruppo, regole, ricerca, strumenti | 1.0.5 |
| **Scheda** | `fvee-sheet` | Scheda del personaggio semplificata con comandi grandi, PF e PF temporanei, ispirazione, passaggio di livello | 1.2.0 |
| **Tavolo** | `fvee-table` | Mappa su un secondo schermo steso sul tavolo, scala reale, miniature fisiche, zone da svelare, tracker a due lati; aggiunge la modalità «Tavolo» allo Schermo del Master | 1.0.2 |
| **Pedine e tiri** | `fvee-tokens` | Menu radiale della pedina col tasto destro, menu classico leggibile, finestra del tiro più semplice | 1.0.1 |
| **Ricerca** | `fvee-search` | Ricerca veloce per i giocatori, con le categorie scelte dal Master | 1.2.0 |
| **Diario** | `fvee-diary` | Diario di gruppo «Riassunti»: pagina della sessione pronta, nota veloce, collegamenti con `@`, pagine NPC, Luoghi e Linea del tempo che si aggiornano da sole, «La volta scorsa». Funziona anche senza D&D. | 1.1.4 |

## Guida rapida

| Cosa | Modulo | Come si apre |
|---|---|---|
| Le mie preferenze (ingrandimento, contrasto, font, tema, batteria) | Core | Scheda Impostazioni della barra laterale → «Le mie preferenze EE», oppure `Alt+P` |
| Modalità accessibile sì/no · ingrandimento ±10% (100–250%) | Core | `Alt+A` · `Alt+=` / `Alt+-` |
| Tracker dei turni a ritratti | Core | Compare da solo in combattimento (ogni giocatore può spegnerlo) |
| Telefono: solo la scheda, a tutto schermo | Core | Le mie preferenze → «Solo la scheda del personaggio» |
| La mia scheda | Scheda | Icona «La mia scheda» nella barra a sinistra (gruppo Pedine), `Alt+S`, oppure menu ⋮ della scheda standard → «Vista accessibile» |
| Schermo del Master | Schermo del Master | Linguetta «Schermo» in basso, oppure `Alt+M` (solo Master) |
| Preparare lo schermo del tavolo | Tavolo | *Configura impostazioni* → «D&D FoundryVTT-EE · Core» → «Schermo del tavolo» → «Configura il tavolo» (Master) |
| Menu della pedina | Pedine e tiri | Tasto destro sulla pedina |
| Ricerca veloce | Ricerca | Lente nella scheda o nel menu a sinistra |
| Diario di gruppo | Diario | Diario «Riassunti» |

Ogni scorciatoia si può cambiare in *Configura comandi*, e il cambio vale solo per il tuo dispositivo.

<p align="center"><img src="docs/media/divider.svg" alt="" width="420"></p>

## Novità

### 0.94.0

*0.96.0: il pulsante EE sopra la mappa non c'è più. Le preferenze sono nella scheda Impostazioni, «La mia scheda» nella barra a sinistra.*

*0.95.1: le descrizioni di mostri e privilegi mostrano i valori veri, non più codici tra parentesi quadre.*

*0.95.0: la mappa consuma meno batteria quando è ferma o mentre usi la scheda, senza cambiare aspetto.*

*0.94.1: sul telefono tornano i nomi in Inventario e Abilità, che sparivano per mancanza di spazio.*

- **«Scegli i compendi»:** decidi quali compendi entrano nella ricerca, per tutti, e quali nascondere ai giocatori.
- **Compendi nuovi o modificati:** la ricerca se ne accorge da sola, senza ricaricare.

### 0.93.0

*0.93.1: pannello «Filtri» più pulito; nelle Regole del Master le «Usate di recente» sono al massimo 3 e si possono svuotare.*

- **«Cerca nel manuale» rifatta:** elenco e lettura affiancati, riquadri per sfogliare, «Regole al volo». Sul telefono una cosa alla volta.
- **In italiano e in inglese:** «palla di fuoco» e «fireball» trovano la stessa voce, anche con un errore di battitura. I nomi italiani arrivano dal modulo [dnd5e-it-translation](https://foundryvtt.com/packages/dnd5e-it-translation), se è installato (anche spento).
- **Tutte le pagine delle regole**, con un riassunto italiano in cima quando c'è; niente doppioni fra 2014 e 2024.
- **Schermo del Master:** la ricerca ora mostra davvero i risultati (prima l'elenco restava vuoto).
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

<details>
<summary>Versioni precedenti, dalla 0.92.0 alla 0.88.0</summary>

### 0.92.0

- **Telefono: la scheda si apre senza aspettare.** I modelli delle finestre sono già dentro i moduli, invece di arrivare da Foundry uno per uno mentre D&D scarica i suoi dati.

### 0.91.0

*0.91.1: «Cerca il punto lento» sul telefono, per capire che cosa rallenta l'apertura della scheda.*

- **Avvio più rapido:** ogni modulo si carica come un solo file. Il guadagno si sente soprattutto con una rete lenta.
- **«Tempi di avvio»** sul telefono, in «Le mie preferenze»: mostra quanto dura ogni fase dal login alla scheda. Resta sul dispositivo.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

### 0.90.0

*0.90.1: sul telefono si va dritti alla scheda, senza la configurazione utente davanti.*

Sul telefono la scheda si apre in meno della metà del tempo: la mappa è spenta di base (si riaccende in «Le mie preferenze»). In alto nella scheda ci sono «Diario» e «Nota veloce». Su PC e tablet non cambia nulla.

### 0.89.0

*0.89.2: la barra del diario resta ferma passando da una scheda all'altra.*

*0.89.1: sul telefono e a 250% i titoli lunghi della scheda e la ricerca del diario non si tagliano più.*

Il Diario si apre sulle sessioni come schede, dalla più recente, con presenti, «Da ricordare», NPC e Luoghi. NPC e Luoghi diventano una galleria con ritratti: aprendone uno vedi in quali sessioni compare e la frase intorno al nome. Accanto a ogni sessione c'è «In questa pagina», e la ricerca in alto colora le parole trovate («1 di 3», Invio per la successiva). Sul telefono il diario va a tutto schermo e la scheda ha in alto «Diario» e «Nota veloce». Ogni giocatore può spegnere la vista nuova in «Le mie preferenze»; nel mondo non si salva nulla di nuovo.

### 0.88.0

Più leggero e ordinato, stesso aspetto e stesso comportamento: lo stile della Scheda e della Ricerca ora sta nei loro moduli (un modulo spento non carica più il suo stile), il codice della Scheda e dello Schermo del Master è diviso in file più piccoli, e a 250% le schede del Tavolo e la maniglia dello Schermo non si schiacciano né si coprono più. **Dopo l'aggiornamento riavvia Foundry**: legge i nuovi fogli di stile solo all'avvio.

Nella 0.87.0 il modulo unico è stato diviso nei moduli elencati in questa pagina. Ognuno funziona col solo Core, e spegnendone uno spariscono anche i suoi pulsanti, tasti e preferenze.

</details>

Storico completo nel [CHANGELOG](modules/dnd-foundryvtt-ee/CHANGELOG.md).

## Principi

- **Ogni preferenza è del singolo giocatore, sul suo dispositivo** (scope `client` di Foundry). Accendere l'ingrandimento o l'alto contrasto non cambia mai quello che vedono gli altri.
- **Basso carico mentale:** un pulsante per funzione, comandi grandi, aiuto nei suggerimenti invece che in muri di testo.
- **Nessuna modifica distruttiva:** i moduli non cambiano Foundry, gli attori o i dati già presenti nel mondo. Spegnendo un modulo, Foundry torna com'era.
- **Leggero sulla batteria:** niente controlli continui, niente animazioni continue se non le chiedi, e un risparmio batteria a scelta.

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

Le animazioni usano personaggi e regole del sistema dnd5e (SRD, CC-BY-4.0). FoundryVTT-EE è un progetto indipendente, non affiliato a Wizards of the Coast o a Foundry Gaming.
