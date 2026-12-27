# Registro delle versioni

Numerazione `MAGGIORE.MINORE.CORREZIONE`: la MINORE cresce a ogni nuova funzione o fase, la CORREZIONE a ogni correzione.
Le versioni fino alla 0.6 sono ricostruite a posteriori e riassunte.

## 0.96.0 — Via il pulsante EE
- **«Le mie preferenze EE»** è nella barra a destra, scheda Impostazioni, sotto «Impostazioni e Configurazione»: un clic apre subito la pagina.
- **«La mia scheda»** è un'icona nella barra a sinistra, prima di «Cerca».
- Il pulsante EE sopra la mappa e il suo menu non ci sono più. Alt+P e Alt+S restano.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.95.1 — Descrizioni leggibili
- **Ricerca e Schermo del Master:** nelle capacità dei mostri si leggono CD, area e danni veri, non più codici tra parentesi quadre.
- **Privilegi di classe:** i valori che dipendono dal personaggio sono scritti a parole («modificatore di Saggezza»).
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.95.0 — Meno batteria, stesso aspetto
- **Mappa ferma:** dopo 30 secondi senza attività si ridisegna una volta al secondo invece di dieci. Appena si muove qualcosa torna subito fluida.
- **Scheda e Schermo del Master:** mentre li usi, la mappa dietro lavora meno.
- **Ispirazione:** l'animazione fa un giro ogni 10 secondi circa; la stella resta sempre accesa.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.94.1 — I nomi tornano sul telefono
- **Telefono:** nell'Inventario e in Abilità si vedono di nuovo i nomi degli oggetti e delle caratteristiche; a 250% anche quelli di azioni, incantesimi e privilegi.
- Raccolta: corretta la versione minima di Foundry scritta nel manifesto (14).
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.94.0 — Compendi della ricerca
- **«Scegli i compendi» rifatta:** «Nella ricerca» decide quali compendi si usano, per tutti (Master compreso); «Giocatori» nasconde solo a loro quelli che non servono. In testa a ogni colonna, una spunta per tutto il gruppo.
- La finestra si apre anche dal pannello «Filtri» della ricerca (solo Master). Le scelte già salvate per i giocatori restano.
- **Compendi nuovi senza ricaricare:** quando crei, togli o modifichi un compendio, la ricerca se ne accorge da sola e rilegge solo quello.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.93.1 — Meno ingombro
- Pannello «Filtri» più pulito: via «Ordina per» e il testo sotto. I risultati vanno sempre dal più pertinente; come si usano i filtri è nell'ⓘ accanto al titolo.
- Regole, «Usate di recente»: al massimo le ultime 3 (2 se la colonna è stretta), senza scorrere di lato, e «Svuota» per toglierle.

## 0.93.0 — Ricerca nuova
- **«Cerca nel manuale» rifatta:** elenco a gruppi a sinistra, lettura a destra, comandi sempre fermi in basso. Sul telefono una cosa alla volta: elenco, poi lettura.
- **A campo vuoto** non c'è più una finestra spoglia: quattro riquadri per sfogliare, «Regole al volo», preferiti e recenti.
- **Si cerca in italiano e in inglese:** «palla di fuoco» e «fireball» trovano la stessa voce. I nomi italiani arrivano dal modulo «dnd5e-it-translation», se è installato (anche spento). Ciò che non è tradotto resta in inglese.
- **Regole:** si cercano tutte le pagine dei manuali, una per una, con il riassunto italiano in cima quando c'è. La categoria «Diari» ora si chiama «Regole».
- **Errori di battitura** perdonati («pala di fuoco», «firebal»).
- **Niente doppioni:** una voce del 2014 si nasconde solo se la stessa esiste nel 2024. Per vederle c'è il filtro «Edizione».
- Tastiera: frecce nell'elenco, Invio apre, Esc torna indietro. Regge l'ingrandimento fino al 250%, anche sul telefono.
- Con la rete lenta i nomi si trovano subito e il resto si completa da solo.
- **Schermo del Master, corretto:** la ricerca contava i risultati ma lasciava l'elenco vuoto. Ora si vedono.
- La ricerca trova i nomi italiani e le singole pagine delle regole; la prima risponde subito con i nomi e si completa da sola.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.92.0 — La scheda non aspetta più
- **Telefono:** la scheda non aspetta più i suoi modelli da Foundry. Su un iPhone vero ci restavano circa 20 secondi, in coda con i dati che D&D scarica all'avvio.
- I modelli delle finestre sono già dentro il file del modulo: si aprono senza aspettare che Foundry li mandi. Aspetto identico.
- «Tempi di avvio» misura anche il canale dati di Foundry e, pure su Safari, quanto il telefono resta bloccato.

## 0.91.1 — «Cerca il punto lento»
- **Telefono, «Tempi di avvio»:** l'apertura della scheda è divisa in passi e il pulsante «Cerca il punto lento» prova sul telefono che cosa la rallenta. Parte solo se lo tocchi; non salva e non invia niente.

## 0.91.0 — Avvio più rapido e «Tempi di avvio»
- Avvio più rapido, soprattutto con rete lenta: ogni modulo della raccolta si carica come un solo file (`dist/`), invece di molti a catena. Funzioni e aspetto identici; i sorgenti restano in `scripts/` e `styles/`.
- **Telefono, «Tempi di avvio»** in «Le mie preferenze»: quanto dura ogni fase dal login alla scheda. Resta sul dispositivo, non salva e non invia niente.
- Su schermi stretti il nome della scheda scelta nelle finestre a schede non resta più tagliato.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 0.90.1 — Telefono: dritti alla scheda (Core 1.2.1)
- Sul telefono non si apre più la configurazione utente davanti alla scheda (Foundry la mostra a chi non ha un personaggio assegnato, quando la pagina è ancora bloccata).
- La mappa si spegne anche sui telefoni che dichiarano al browser un puntatore «da mouse»: prima non erano riconosciuti e la caricavano lo stesso.

## 0.90.0 — Telefono: scheda più veloce e Diario (Core 1.2.0, Scheda 1.1.0)
- **Telefono: la scheda si apre in meno della metà del tempo** (da 16,2 a 7,3 secondi su un telefono simulato). La mappa è spenta di base, prima che Foundry la carichi: niente domanda e niente ricarica. Si riaccende in «Le mie preferenze» → «Solo scheda, senza mappa». Vale solo per i telefoni: PC, tablet, Master e Tavolo restano com'erano.
- L'avviso «serve uno schermo più grande» sparisce già all'avvio; finché la scheda non è pronta si legge «Apro la scheda…».
- Risparmio batteria: con la mappa spenta non chiede più di ricaricare la pagina e non dà errore.
- **Telefono:** «Diario» e «Nota veloce» in alto nella scheda, sempre nello stesso posto (se il modulo Diario è attivo). Chiudendo il diario si torna alla scheda.

## 0.89.2 — La barra del diario non si muove (Diario 1.1.2)
- La barra in alto resta ferma in ogni scheda e in ogni pagina: «Sessione di oggi» non va più a capo aprendo la Linea del tempo.
- «← indietro» è in cima alla pagina aperta (non nella Linea del tempo: «Sessioni» è già nella barra); contatore e frecce della ricerca stanno dentro la casella.
- La scheda da cui vieni resta accesa mentre leggi una pagina.
- Il titolo «In questa pagina» si legge con tutti i temi (con alcuni era bianco su crema).

## 0.89.1 — Scritte tagliate sul telefono
- Scheda (1.0.2): i titoli lunghi delle sezioni, come «Sensi, lingue, difese e competenze», vanno a capo accanto all'icona e non si tagliano più sul telefono e a 250%.
- Diario (1.1.1): la casella di ricerca dice «Cerca» e non si taglia più sul telefono.

## 0.89.0 — Diario a schede
- Il Diario (1.1.0) si apre sulle sessioni come schede, dalla più recente; NPC e Luoghi diventano una galleria con «visto in» e la frase intorno al nome; accanto a ogni sessione c'è «In questa pagina».
- Ricerca nel diario che colora le parole trovate, con «1 di 3» e i tasti per andare avanti e indietro.
- Sul telefono il diario va a tutto schermo; il pulsante EE ha «Diario» e «Nota veloce» (Core 1.1.0).
- Interruttore per dispositivo «Diario a schede» in «Le mie preferenze»: spento, il diario resta com'era. Nessun dato nuovo nel mondo.

## 0.88.0 — Più leggero e ordinato
- Lo stile della Scheda e della Ricerca ora sta nei loro moduli: chi spegne un modulo non carica più il suo stile. Aspetto identico, controllato elemento per elemento.
- Scheda e Schermo del Master divisi in file più piccoli per argomento: stesso comportamento, più facili da correggere.
- Ingrandimento: a 250% le schede del Tavolo non si schiacciano più, la maniglia dello Schermo non copre le schede, i pallini restano grandi almeno 24 px.
- Tolti 35 testi non più usati.
- Prove nuove: impaginazione a 100/175/250% e misura della CPU (uguale o più bassa di prima).
- **Dopo l'aggiornamento riavvia Foundry**: legge i nuovi fogli di stile solo all'avvio.

## 0.87.1 — README aggiornati
- README nuovi per la raccolta e per ogni modulo: cosa fa, come si apre, cosa richiede.
- README del repository (inglese e italiano): novità, guida rapida e manifesto di ogni modulo.

## 0.87.0 — La raccolta diventa otto moduli
Il vecchio modulo unico è diviso in moduli che funzionano ciascuno col solo Core. Questo modulo ora li installa e li attiva tutti; da solo non contiene più codice.

| Modulo | Cosa contiene |
|---|---|
| **Core** (`fvee-core` 1.0.0) | accessibilità, temi, preferenze, regole 5e, tracker dei turni, pulsante EE, telefono, motore di ricerca |
| **Schermo del Master** (`fvee-gm-screen` 1.0.0) | Preparazione, Combattimento, gruppo, regole, ricerca, strumenti |
| **Scheda** (`fvee-sheet` 1.0.0) | scheda accessibile, passaggio di livello |
| **Tavolo** (`fvee-table` 1.0.0) | secondo schermo, miniature fisiche, zone da svelare, tracker a due lati, modalità «Tavolo» dello Schermo |
| **Pedine e tiri** (`fvee-tokens` 1.0.0) | menu radiale e classico della pedina, finestra del tiro |
| **Ricerca** (`fvee-search` 1.0.0) | ricerca veloce dei giocatori |
| **Diario** (`fvee-diary` 1.0.2) | invariato, segue il nuovo Core |

- **Niente si perde:** preferenze, tasti, impostazioni del mondo e segni sui documenti passano dal vecchio nome a `fvee-core`. Le preferenze sul dispositivo si copiano da sole all'avvio; il resto lo copia il Master una volta per mondo. I vecchi dati non vengono cancellati.
- **Moduli spenti, interfaccia pulita:**
  - senza la Scheda spariscono «La mia scheda» e il tasto Alt+S;
  - senza il Tavolo lo Schermo del Master non mostra la modalità «Tavolo»;
  - senza la Ricerca la lente non compare;
  - il pannello delle preferenze mostra solo le opzioni dei moduli attivi.
- **Dopo l'aggiornamento:** al primo avvio il Master vede «Moduli di FoundryVTT-EE da attivare». Con «Attiva e ricarica» si accendono tutti insieme.
- Le regole 5e restano nel Core: le usano scheda, Schermo, tracker e Tavolo insieme.

## 0.86.1 — Moduli della raccolta da attivare, licenza
- **Avviso al Master:** se un modulo della raccolta, per esempio il Diario, è installato ma spento nel mondo, all'apertura compare «Moduli di FoundryVTT-EE da attivare», con «Attiva e ricarica» o «Non ora». Senza il clic non cambia niente.
  - Serviva perché Foundry propone i moduli richiesti solo quando si accende il modulo principale: chi l'aveva già acceso non vedeva il Diario.
- **Il Diario si chiama «D&D FoundryVTT-EE · Diario»,** così in «Gestisci moduli» compare subito sotto questo modulo.
- **Licenza MIT** (file `LICENSE` in ogni modulo). I font mantengono la loro licenza SIL OFL.

## 0.86.0 — Raccolta di moduli: il Diario diventa un modulo a sé
- **Il diario è ora il modulo separato «FoundryVTT-EE · Diario» (`fvee-diary`, 1.0.0).** Funziona anche da solo, senza questo modulo e perfino senza D&D. Questo modulo lo richiede, quindi Foundry li installa e li attiva insieme.
- **Niente si perde:**
  - il diario legge ancora i segni già salvati col vecchio nome;
  - alla prima apertura il Master li copia una volta sotto il nuovo nome, senza cancellare i vecchi;
  - le preferenze del diario già scelte passano al nuovo modulo su ogni dispositivo.
- **In «Le mie preferenze»** gli interruttori del diario restano dove erano, ma si salvano nel modulo Diario. Se il Diario è spento, non compaiono. «Ripristina» riporta anche loro ai valori di base.
- **Con questo modulo attivo** il diario segue alto contrasto, font leggibile e ingrandimento del giocatore. Da solo, usa l'aspetto normale.
- Il tasto della nota veloce ora sta tra i comandi del modulo Diario: chi l'aveva scelto deve sceglierlo di nuovo (di base non ce n'è nessuno).
- Il Modron: le cartelle sono ora `modules/dnd-foundryvtt-ee` e `modules/fvee-diary`, ognuna con il suo collegamento nella cartella dei moduli di Foundry.

## 0.85.0 — Diario: linea del tempo delle sessioni
- **Nuova pagina «Linea del tempo», la prima di «Riassunti»,** con una scheda per sessione, dalla prima all'ultima:
  - il nome della sessione, che con un clic la apre;
  - chi c'era;
  - i luoghi e gli NPC citati con «@».
- Si aggiorna da sola insieme alle pagine NPC e Luoghi, quando si salva, crea o cancella una sessione, e la scrive solo chi ha salvato. Nasce con la prima sessione.
- Le pagine fatte dal modulo (Linea del tempo, NPC, Luoghi) hanno la nota in piccolo in cima e le sessioni separate da una striscia dorata.
- Quando alla sessione non c'era nessun giocatore, «Presenti» non mostra più il trattino davanti al Master.
- Il Doppelganger: provato su PC e su un telefono largo 400 px, con la pagina creata solo in memoria dal diario vero. Nessun errore.

## 0.84.0 — Diario: «La volta scorsa»
- **In cima a ogni sessione dei «Riassunti»** compare un riquadro «La volta scorsa» con le voci di «Da ricordare» della sessione precedente, da leggere a inizio partita.
  - I collegamenti funzionano come nella pagina originale. Le righe vuote vengono saltate.
  - Il pulsante «Da ricordare della Sessione N» apre la sessione precedente.
  - Se la sessione precedente non ha niente da ricordare, o il giocatore non può vederla, il riquadro non compare.
- Si vede solo in lettura e non cambia il testo salvato: se si corregge la sessione precedente, il riquadro si aggiorna da solo.
- **Preferenza del singolo giocatore**, accesa di base: Le mie preferenze → «Diario: «La volta scorsa»». Vale solo su questo dispositivo.
- Il Doppelganger: provato su PC e su un telefono largo 400 px, con una sessione precedente simulata solo in memoria. Nessun errore.

## 0.83.0 — Diario: pagine NPC e Luoghi automatiche
- **Due pagine nuove in cima a «Riassunti», «NPC» e «Luoghi»,** che si aggiornano da sole quando si salva una sessione.
  - Raccolgono solo chi e cosa è citato con «@» nelle sessioni. I nomi scritti senza chiocciola non entrano.
  - Ogni voce ha il collegamento all'NPC o alla scena e le sessioni in cui compare, in ordine alfabetico.
  - I personaggi dei giocatori, gli oggetti e i diari restano fuori.
  - Le pagine nascono alla prima citazione e si riscrivono solo se qualcosa è cambiato. Le scrive solo chi ha appena salvato la sessione: niente doppioni, niente controlli continui.
- **Nel menu «@»:**
  - gli attori si distinguono in «Personaggio» (dei giocatori) e «NPC»;
  - in fondo compaiono «Nuovo NPC: Nome» e «Nuovo luogo: Nome» per chi non esiste in Foundry. La voce vive solo nell'indice, il collegamento porta al suo titolo nella pagina e dopo il menu la propone come gli altri. Le due voci compaiono solo se il nome non c'è già e se si può scrivere nel diario.
- Nelle nuove pagine di sessione la sezione «Persone» si chiama «NPC». Le pagine già scritte restano come sono e vengono riconosciute lo stesso.

## 0.82.1 — Diario: collegamenti che si vedono come nomi
- **Mentre scrivi** nella pagina, il collegamento non mostra più il codice «@UUID[…]{…}»: si vede solo il nome, in un'etichetta con l'icona del tipo (persona, luogo, oggetto, diario). Il codice resta nel testo, nascosto, così il collegamento funziona come quelli di Foundry.
  - Un clic sul nome apre ciò a cui punta.
  - Il collegamento si comporta come un pezzo unico: le frecce lo saltano, Backspace e Canc lo tolgono tutto, e ciò che scrivi subito prima o dopo resta fuori.
  - Vale anche per i collegamenti fatti trascinando un documento nella pagina.
- **Leggibilità nel diario «Riassunti»:** il collegamento era grigio chiaro sulla carta chiara. Ora ha la scritta scura su un'etichetta tenue con il bordo e l'icona nel colore delle note, ed è evidenziato al passaggio del mouse e col tasto Tab. Con l'alto contrasto è bianco su nero.
- Il Modron: Foundry non espone gli strumenti per cambiare l'aspetto del testo nell'editor, quindi il modulo li ricava dall'editor stesso. Se un giorno mancassero, si vedrebbe di nuovo il codice, senza errori.

## 0.82.0 — Diario: collegamenti con «@»
- **Nelle pagine dei diari** scrivi «@» e qualche lettera: compare un menu con personaggi e PNG, luoghi (scene), oggetti e diari.
  - Si sceglie con le frecce e Invio (o Tab), oppure toccando la voce; Esc chiude.
  - La voce diventa un collegamento di Foundry, lo stesso che si ottiene trascinando il documento nella pagina, con il nome visibile.
  - Il menu mostra prima chi inizia con le lettere scritte, poi chi le ha dentro una parola del nome, senza badare ad accenti e maiuscole. Con «@» da solo mostra prima i personaggi giocanti.
- **Ognuno vede solo ciò che può vedere:** un giocatore non riceve PNG, scene o oggetti a cui non ha accesso.
- **Preferenza del singolo giocatore**, accesa di base: Le mie preferenze → «Diario: collegamenti con «@»». Vale solo su questo dispositivo.
- Usa il menu di completamento di Foundry, con voci più grandi e la scelta evidenziata con bordo e grassetto. Il modulo non legge la pagina finché non scrivi.

## 0.81.0 — Ispirazione: stella sul ritratto e animazione della classe
- **Stella fissa** nell'angolo in alto a destra del ritratto: dorata e luminosa quando hai l'ispirazione, a contorno quando non ce l'hai. Toccandola dai o togli l'ispirazione. Sostituisce la casella grande «Ispirazione» nella colonna di sinistra. Chi può solo guardare la scheda vede la stella solo quando l'ispirazione è attiva.
- **Animazione della classe** mentre hai l'ispirazione (classe di livello più alto):
  - Monaco: onda di ki. Mago: stelle in orbita. Stregone: fiamme che salgono.
  - Chierico e Paladino: raggio dorato con aureola. Guerriero e Barbaro: lampo di lama.
  - Ladro: stella dall'ombra. Druido e Ranger: foglie in orbita. Bardo: note che salgono.
  - Warlock: occhio viola. Artefice: ingranaggio. Altre classi: stella.
- **Preferenza per giocatore** (Le mie preferenze → «Animazione dell'ispirazione», solo su questo dispositivo): *Va e viene lentamente* (predefinita, ciclo di 4,5 s), *Una volta sola* (quando ricevi l'ispirazione) o *Spenta*. Senza animazione la stella resta.
- Il Golem di Ferro: solo trasformazioni e trasparenza, niente sfocature né script che girano. L'animazione si spegne da sola con «Riduci animazioni», col risparmio batteria e con la preferenza del sistema operativo.

## 0.80.7 — Caselle della Magia identiche (correzione vera)
- La correzione della 0.80.6 non bastava: la casella della Caratteristica restava 4 px più alta. La causa precisa non è emersa (struttura e righe interne erano identiche). Ora le tre caselle prendono tutta l'altezza della riga comune e misurano tutte 102 px a 700, 900 e 1200 px (verificato dal vivo).
- La sigla «INT» è un'abbreviazione con il nome intero nel suggerimento e nel testo per il lettore di schermo.

## 0.80.6 — Icone che si toccano nello Schermo del Master
- **Slot incantesimo, azioni leggendarie e resistenze leggendarie** (Schermo del Master, Combattimento): si tocca l'icona. Un esagono, rombo o scudo pieno si usa, uno vuoto si rimette.
  - Tolti «Usata» e i ↺ accanto.
  - Il gettone «Leggendarie 3/3» continua a mostrare solo le azioni leggendarie del mostro.
  - Ogni icona ha il suo suggerimento e il testo per il lettore di schermo.
- **Magia:** la casella della Caratteristica era 4 px più alta. La causa era il testo per il lettore di schermo, che occupava una riga della griglia; ora è dentro il nome e le tre caselle sono identiche (verificato a 700, 900 e 1200 px).

## 0.80.5 — Magia, «Aggiungi» e menu dello Schermo del Master
- **Magia:** CD, Attacco e Caratteristica hanno la stessa struttura, su tre righe di altezza fissa: icona (scudo, mirino, cervello), valore grande (12 · +4 · INT) e nome. La caratteristica intera è nel suggerimento e nel testo per il lettore di schermo.
- **«Aggiungi privilegio o talento»** (e gli altri «Aggiungi…»): la ⓘ è in alto a destra del riquadro, con lo stesso fondino tondo della ⓘ sulle immagini.
- **Schermo del Master, Generale:** i menu di **Regole** («Vai a») e **Ricerca** (Tutto · Incantesimi · Mostri · Oggetti · Privilegi · Diari) hanno lo stesso aspetto delle altre barre a pillola, con un'icona per voce. Nelle colonne strette le voci non attive mostrano solo l'icona, con il nome nel suggerimento.

## 0.80.4 — Ritocchi ai PF e alla magia, giro da telefono
- **Danno · numero · Cura centrati:** tolta la colonna vuota lasciata dal vecchio pulsante dei temporanei.
- **La box dei PF temporanei non fa più saltare la scheda:** lo spazio per la domanda e per la cornice è già riservato, l'apertura cambia solo colori e visibilità e l'altezza resta identica (verificato dal vivo).
- **Colore dello scudo legato al tema:** usa il colore complementare a quello del tema (tonalità opposta), così si distingue dalla barra e si capisce che è una protezione. Lo stesso colore vale per l'aura sulla barra, la box e «Proteggi».
- **Magia:** CD, Attacco e Caratteristica sono tre caselle identiche. La caratteristica si mostra con la sigla grande (INT) e il nome intero sotto; il lettore di schermo legge «Caratteristica: Intelligenza».
- **Giro del Doppelganger da telefono** (390×844, tocco):
  - Tutte le schede si aprono e nessun elemento esce dal bordo; Le mie preferenze stanno nello schermo; la box dello scudo si apre e si chiude.
  - Corretti due problemi: «Nessuna» della copertura era tagliata (ora i pulsanti vanno su una riga propria quando serve) e lo scudo toccato mostrava il riquadro rosso di Foundry.

## 0.80.3 — Scudo dei PF temporanei e schede uniformi
- **Scudo dei PF temporanei:** sta sotto la barra della vita, al centro, e la copre in parte, come se la proteggesse. Non c'è più un pulsante a parte.
  - Senza temporanei lo scudo è grigio con un «+»; con i temporanei è azzurro, porta il numero e la barra ha un'aura azzurra.
  - Toccandolo si apre una box azzurra («Quanti punti ferita temporanei?») che riusa il numero al centro: «Danno» diventa «Annulla» e «Cura» diventa «Proteggi».
  - Dopo «Proteggi» (oppure Invio) la box si richiude; Esc la chiude senza cambiare nulla.
- **ⓘ del bersaglio** dentro la lista dei bersagli, in alto a destra, visibile dopo aver premuto «Scegli».
- **ⓘ in alto a destra** dell'immagine in tutti gli elenchi: azioni, incantesimi, oggetti, privilegi.
- **Competenza e passive:** quattro caselle identiche, con la stessa larghezza e altezza.
- **Barre di schede uguali ovunque:** Le mie preferenze, Configura tavolo, le modalità dello Schermo del Master e Durante la partita / Preparazione hanno lo stesso aspetto della barra della scheda del personaggio (pillola, scheda aperta piena e sottolineata, icone). Nelle finestre strette le schede chiuse mostrano solo l'icona, con il nome nel suggerimento.
- Giro del Doppelganger come Player4 e come Master test, con zoom al 200% sulla riga dei PF: nessun blocco e nessun errore.

## 0.80.2 — Correzioni alla scheda
- **Sfarfallio passando col mouse sulle righe, causa trovata e corretta:** l'effetto di luminosità del dado (`filter`) rendeva il dado il contenitore della zona cliccabile della riga. La zona si restringeva al dado, il mouse ne usciva, l'effetto si spegneva e la zona tornava grande, in ciclo continuo. Ora il dado non ha più effetti che cambiano il contenitore e l'evidenza della riga resta ferma; la prova dal vivo conferma che è stabile.
- **⚙ Impostazioni** è una scheda nella barra, accanto a Combattimento, Incantesimi…, con tre voci grandi e una riga di spiegazione: Modifica valori · Le mie preferenze · Cambia scheda. Sostituisce il menu a tendina, che era trasparente e si sovrapponeva al contenuto.
- **PF temporanei:** un'aura azzurra attorno alla barra della vita e, sotto la barra al centro, lo scudo con il numero («🛡 8 punti ferita temporanei»). Niente più etichetta che va a capo accanto ai PF.
- Tolta la frase «Non è il tuo turno: ora puoi usare le Reazioni».
- **Bersaglio:** l'aiuto è un ⓘ accanto a «Bersaglio», con testo più chiaro: «Il bersaglio è il nemico che vuoi colpire: i tuoi attacchi e incantesimi useranno lui. Toccalo di nuovo per toglierlo.»

## 0.80.1 — Correzioni alla scheda dopo il giro 3
- **Rotella ⚙** in alto a destra del personaggio, con Modifica valori · Cambia scheda (o Scheda standard) · Le mie preferenze. Tolti il pulsante «Modifica» e il piè di pagina. Si chiude dopo la scelta, con un clic fuori o con Esc.
- **Punti ferita:** Danno · **numero al centro** · Cura · **🛡 temporanei**. Il pulsante dei temporanei usa il numero al centro; i temporanei non si sommano, si tiene il valore più alto, come da regole.
- **Righe tutte uguali:**
  - Azioni e incantesimi hanno due righe fisse: in alto nome (una riga), icone in posizione fissa e dado; sotto i valori (una riga).
  - Gli oggetti hanno colonne fisse: nome · etichette · peso · equipaggiato · sintonia · dado.
  - I privilegi hanno nome · etichette · dado.
- **Niente sfarfallio** passando col mouse: tolto il suggerimento dal dado (il lettore di schermo legge ancora «Usa: nome») e il bordo, sostituito da uno sfondo leggero.
- **Ultimi tiri in parole:** «1d6 + 3 · Piercing» diventa «1 dado da 6 + 3 · perforanti». Vantaggio e svantaggio sono scritti per esteso e i tipi di danno sono in italiano. Vale anche per i suggerimenti dello Schermo del Master.
- **Icone come nello Schermo del Master:** cerchio verde Azione, triangolo arancione Bonus, rombo viola Reazione, **esagoni blu per gli slot**, usi come etichetta «2/2».
- **Caratteristiche:** colonne fisse, con Prova e Salvezza sempre della stessa misura. **Competenza e passive** stanno in una riga. **Monete** a tutta riga.

## 0.80.0 — Scheda del personaggio più leggera (report sul carico cognitivo, giro 3)
Approvati i punti 1, 3, 4, 5, 7–14 e le proposte dell'utente 15 e 16. In attesa: il 2 (ispirazione con animazione di classe) e il 6 (copertura fuori dal combattimento).
- **1. Indebolimento:** a «Nessuno» è una sola riga con ＋; i 6 livelli compaiono solo quando è attivo.
- **3. Punti ferita:** un campo numero con Danno e Cura; tolti − e +.
- **4. Livello:** i PE sono nel suggerimento del numero sul ritratto, che si illumina quando puoi salire. «Sali al livello» compare solo allora, oppure sempre se il mondo sale di livello a tappe senza PE.
- **5. Competenza e valori passivi** passano in cima alla scheda Abilità. La colonna sinistra tiene CA, Velocità e Iniziativa su una riga.
- **7.** In «Cosa posso fare» tolta la fila Azione/Bonus/Reazione/Altro che ripeteva i titoli dei gruppi.
- **8.** Divisori «Attacchi / Incantesimi» solo nei gruppi con almeno 6 voci.
- **9.** Azioni su **una riga**: nome · Colpire · Danno · dado. Se manca posto i valori vanno a capo.
- **10.** «Effetti attivi» in Combattimento mostra solo gli effetti a tempo (incantesimi, condizioni). Gli effetti fissi dei privilegi, come Difesa senza armatura, restano in Privilegi.
- **11.** «Aggiungi incantesimo / oggetto / privilegio» in fondo alla rispettiva scheda, come pulsante normale; l'aiuto dei privilegi è in un ⓘ.
- **12. Caratteristiche** in righe compatte: modificatore · nome · Prova · Salvezza, con il punteggio nel suggerimento.
- **13. Inventario:** «Equipaggiato» è un'icona da accendere e spegnere; l'aiuto delle monete è in un ⓘ.
- **14.** Le lettere A, B, R e C diventano forme: cerchio per Azione, triangolo per Bonus, rombo per Reazione, e un'icona per la Concentrazione. Il nome è nel suggerimento e per i lettori di schermo.
- **15. Incantesimi:** il dado al posto di «Lancia», e tutta la riga lo attiva, come in Combattimento.
- **16. Oggetti e privilegi:** il dado al posto di «Usa», e tutta la riga lo attiva; nome, ⓘ e interruttori restano separati.

## 0.79.0 — Menu radiale della pedina (tasto destro)
- Nuova preferenza del dispositivo **«Menu della pedina (tasto destro)»**: *Radiale* (di base) o *Classico*. Si trova in Preferenze → Risparmio e prestazioni, accanto a «Menu del token chiaro».
- **Radiale:** un anello di icone grandi attorno alla pedina. Al centro c'è il nome della pedina, che cambia nel nome della voce al passaggio del mouse o con il fuoco; un tocco al centro chiude o torna indietro. Il menu di Foundry resta aperto ma invisibile: ogni voce preme il suo pulsante, quindi regole, permessi e aggiornamenti restano quelli di Foundry.
- **Master:** Scheda · Visibile/Nascosto · Bersaglio · Condizioni ▸ · Copertura ▸ · Elevazione ▸ (su, a terra, giù di una casella) · In combattimento · Miniatura · Altro ▸.
- **Giocatore sulla propria pedina:** Scheda · Bersaglio · Condizioni ▸ · Copertura ▸ · Azioni rapide (la scheda con il suo anello) · Altro ▸.
- **Condizioni:** prima le 15 del regolamento e quelle già attive; le altre (sanguinante, in volo…) stanno in «Altre condizioni». Il numero di condizioni attive compare sull'icona.
- **Altro:** Movimento ▸ (camminare, volare, scavare…) · Sopra/sotto · Impostazioni del token (solo Master) · **Menu classico**, sempre presente.
- **Tastiera:** le frecce girano, Invio sceglie, Esc torna indietro e poi chiude. Ogni voce ha il nome per i lettori di schermo. Funziona con l'alto contrasto e l'ingrandimento del giocatore, senza animazioni.

## 0.78.0 — Scheda più leggera e «Mappa essenziale» (report sul carico cognitivo, giro 2)
Proposte 1–10 approvate dall'utente. La 11 (Player4 senza personaggio assegnato nel mondo di prova) non richiede codice.
**Scheda del personaggio**
1. La ricerca è un pulsante di una riga: prima si allungava fino a riempire la colonna.
2. Le schede stanno su **una sola riga**. Se lo spazio non basta, quelle non aperte mostrano solo l'icona, con il nome nel suggerimento. «Vai a» è un **menu a scelta** compatto, con «Chiudi tutto» accanto.
3. «Cosa posso fare» e «Risorse» mostrano solo armi, incantesimi, privilegi, pozioni, pergamene, veleni, bacchette, verghe e oggetti magici. Corda, chiodo, razioni, torcia e otre restano in Inventario. Vale solo per i personaggi, non per i mostri.
4. «Usa» è l'icona del dado e **tutta la riga si tocca** per usarla. Nome e ⓘ aprono la descrizione; il lettore di schermo legge «Usa: nome».
5. Copertura in **una fila piccola**, con l'aiuto in un ⓘ.
6. «Una per turno», «una per round…» sono in un suggerimento ⓘ accanto al gruppo.
**Mappa: nuova preferenza del dispositivo «Mappa essenziale»** (attiva di base, in Preferenze → Risparmio e prestazioni)
7. La chat si apre con un pulsante in basso a destra, con il fuoco nel campo; Esc la chiude. I messaggi in arrivo compaiono come sempre.
8. I giocatori connessi sono **pallini colorati**, con nome e ruolo nel suggerimento.
9. Il nome della scena è nascosto ai giocatori; il Master lo vede.
10. «Gioco in pausa» è un'**etichetta piccola** in alto, sotto il tracker, senza animazione.

## 0.77.0 — Schermo del Master più leggero (report sul carico cognitivo)
L'utente ha approvato le proposte 1, 3, 4, 5, 6, 7 e 8 del report del Doppelganger con L'Illusionista. La 2, lo Schermo non trasparente di base, è stata scartata.
- **1. Niente titolo ripetuto** sotto le linguette «Combattimento» e «Tavolo». Il lettore di schermo lo legge ancora; in Combattimento resta a vista il round.
- **3. Regole:** la riga «Usate di recente» compare solo quando ci sono voci, senza più il segnaposto.
- **4. Ricerca:** tolta la frase «Scrivi almeno una parola…», che ripeteva il segnaposto del campo.
- **5. Suggerimenti ⓘ** al posto delle note: «Il risultato lo vedi solo tu» nel Tiro segreto, «Riassunti delle regole 2024» sul titolo Regole.
- **6. Combattimento, colonna centrale:**
  - comandi della pedina (visibile o nascosto, bersaglio, altezza, miniatura, impostazioni) e copertura stanno in **una sola fila di icone**; nome e stato sono nel suggerimento e nel lettore di schermo;
  - «Ultimi tiri» mostra **solo l'ultimo**, con «Mostra gli altri n».
- **7. Movimento:** la barra è un pulsante e toccandola compaiono −1, +1 e Scatto. «Alzati» resta a vista quando la creatura è prona.
- **8.** «Correggi» resta un pannello, perché contiene comandi e non spiegazioni.

## 0.76.0 — Meno carico cognitivo: schede, un solo «Configura», suggerimenti
Richieste dell'utente, più il giro del Doppelganger con L'Illusionista.
- **Tavolo nello Schermo:**
  - un solo pulsante **«Configura»**, in alto a destra; tolti «Aspetto sul Tavolo…», il pulsante in fondo e la scorciatoia della calibrazione, che aprivano la stessa finestra;
  - due schede, **Durante la partita** e **Preparazione**, al posto della tendina; resta quella scelta;
  - **riquadri tutti uguali**: stessa larghezza, al massimo quattro per riga, stessa altezza;
  - **aiuti nei suggerimenti**: le istruzioni di «Svela», lo zoom bloccato, lo stato del combattimento, l'oscurità e la griglia «come la scena» sono ora in un'icona ⓘ (al passaggio del mouse; il lettore di schermo la legge). Restano a vista solo gli avvisi veri, come la calibrazione mancante.
- **Finestre di impostazioni a schede,** una per riquadro e col nome del riquadro. Valgono per «Le mie preferenze» (Tema, Accessibilità, Semplificazione e schermo, Tracker dei turni, Batteria e prestazioni) e per «Configura il tavolo» (Utente Tavolo, Cosa vede il Tavolo, Calibrazione, Ordine di iniziativa, Come usarlo).
  - Si va da una scheda all'altra con le frecce e la scheda scelta resta anche quando la finestra si aggiorna.
  - Il tracker ora ha una scheda sua nelle preferenze.
- **Combattimento:** «Tattica» passa da tendina a suggerimento.
- **Correzione:** «Come usarlo» in «Configura il tavolo» mostrava i passi per svelare le zone. Ora spiega come collegare il Tavolo.

## 0.75.0 — Scheda Tavolo dello Schermo riorganizzata
Richiesta dell'utente: togliere il banner del turno, sistemare il layout rotto e dividere i comandi per frequenza d'uso.
- **Banner del turno rimosso** dal Tavolo, dallo Schermo e dalle impostazioni: ora lo fa meglio l'ordine di iniziativa a ritratti.
- **Layout rotto, corretto:**
  - La riga delle azioni del tracker, dalla v0.71.1, usava lo stesso nome di classe del pannello Tavolo, `fvee-tb`. Il pannello finiva stretto al centro e le colonne venivano tagliate in basso. La riga ora si chiama `fvee-tbar`.
  - Le schede non si allungano più tutte alla stessa altezza.
- **Tre gruppi:**
  1. **Durante la partita**, sempre a vista:
     - Inquadratura (mostra ciò che vedo, centra sul token, scena intera, zoom);
     - Svela e nascondi zone (le istruzioni ora sono in «Come si usa»);
     - Immagini a sorpresa;
     - Ordine di iniziativa, con l'interruttore e la scorciatoia «Aspetto sul Tavolo…».
  2. **Preparazione e all'occorrenza**, una tendina chiusa di base che resta come la lasci: Atmosfera (meteo e oscurità), Griglia sul Tavolo, Scala fissa o libera.
  3. **Configurazione**, nella finestra «Configura il tavolo»: utente del Tavolo, permessi, **calibrazione del monitor** e **aspetto dell'ordine di iniziativa** (contenuto, disposizione, copie, dimensione). Questi ultimi due erano nello Schermo.
- **Configura il tavolo:** i pulsanti non si allungano più a riempire tutta la scheda. Chiudendo la finestra, il righello sparisce dal Tavolo.
- **Riga delle azioni del tracker:** con lo Schermo del Master aperto non si vede più attraverso il pannello.

## 0.74.0 — Tracker a ritratti sul Tavolo, con tutte le scelte
Richiesta dell'utente: «fammi entrambe le versioni potendo scegliere sia tra la versione minimale, sia la disposizione, sia se doppio o singolo».
- **Sul Tavolo l'elenco di nomi diventa il tracker essenziale:**
  - cerchi con il ritratto uniti da una linea, senza riquadro;
  - oro per gli alleati, rosso per i nemici;
  - chi è di turno è più grande e ha il nome sotto, chi viene dopo ha l'anello bianco, chi ha già agito è più tenue e chi è a terra ha il teschio;
  - sotto ogni cerchio una linea dei PF: proporzionale per i personaggi dei giocatori, a gradini per i nemici;
  - le icone delle condizioni sul bordo, e il round in un cerchietto.
- **Restano le regole di segretezza del Tavolo:** solo i combattenti visibili ai giocatori e il nome dei mostri solo se il Master lo mostra già sulla mappa.
- **Scelte del Master** nello Schermo, scheda Tavolo, sezione «Combattimento sul Tavolo», valide per il mondo:
  - **Contenuto:** Tutti; Minimale (precedente, attuale e successivo); Misto (tutti in basso, minimale nella copia capovolta). Misto è la scelta di base.
  - **Disposizione:** Di lato (in basso a destra, e la copia capovolta in alto a sinistra) oppure Al centro dei bordi, sopra il banner se c'è. Di lato è la scelta di base.
  - **Copie:** Doppio, ripetuto capovolto per chi siede dall'altra parte, oppure Singolo, solo in basso. Con Singolo anche il banner del turno compare solo in basso.
  - **Dimensione:** Piccolo, Medio o Grande.
- Il tracker si aggiorna quando cambiano PF e condizioni dei combattenti.

## 0.73.0 — Tracker: avviso o banner, suono di guerra, dimensione
Richieste dell'utente.
- **«Tocca a te»: o l'avviso o il banner.** Se la scheda di quel personaggio è aperta, sul PC o sul telefono, basta il suo banner e l'avviso non compare. Con la scheda chiusa o ridotta, l'avviso compare come prima.
- **Suono di guerra:** al posto del «ding» ci sono i suoni epici di combattimento di Foundry:
  - tamburi di guerra quando tocca a te;
  - un corno quando sei il prossimo.
  - Si attivano con la preferenza «Suono di guerra quando tocca a me», che resta spenta di base, e usano il volume interfaccia di Foundry.
- **Dimensione del tracker:** nuova preferenza Piccolo, Medio o Grande (Medio di base). Vale solo su questo dispositivo, si somma allo zoom dell'accessibilità e cambia sia i cerchi in alto sia la riga delle azioni.
- Per il Tavolo ci sono due esempi nella tela di progetto, «ritratti al centro» e «ritratti di lato», in attesa di scelta.

## 0.72.0 — Tracker dei turni, passo 2: gli extra
- **Condizioni sul cerchio:**
  - icone piccole in basso a destra, al massimo 3 e poi «+n»;
  - prima concentrazione, prono e avvelenato;
  - una clessidra azzurra per l'azione preparata;
  - il lettore di schermo le elenca tutte.
- **Toccare un ritratto:**
  - centra la mappa sulla pedina e mostra un segnale **solo sul tuo schermo** (il segnale normale di Foundry lo vedrebbero tutti);
  - per il Master apre anche lo Schermo sul combattimento, con quel combattente già scelto, cioè la sua scheda veloce.
- **«Tocca a te» e «Sei il prossimo»** (solo giocatori):
  - un avviso di Foundry una volta per turno, mai all'apertura della pagina;
  - quando sei il prossimo il tuo ritratto ha un anello bianco fisso, senza animazioni;
  - nuova preferenza «Suono quando tocca a me», spenta di base: un suono leggero al tuo turno.
- **Nemici non visti:** ai giocatori non compaiono i nemici che le loro pedine non vedono (visione o nebbia).
  - Alleati sempre visibili. Il Master vede tutti; i nascosti restano tratteggiati.
  - Se la scena non usa la visione valgono solo le regole di Foundry.
- **Prestazioni:** il tracker si aggiorna anche quando cambiano condizioni o visione, ma si ridisegna solo se qualcosa è davvero cambiato.
- Prossimo, passo 3: la versione piccola per il Tavolo.

## 0.71.2 — Schermo del Master: elenco dei turni con l'aspetto del tracker
Richiesta dell'utente: «aggiorna anche il tracker nello schermo».
- L'elenco resta completo per il Master: PF, CA, azioni, iniziativa e il pulsante per il Tavolo.
- Ritratti rotondi con l'anello del lato, come nel tracker: oro per gli alleati, rosso per i nemici, grigio per i neutrali. L'immagine segue la stessa regola: ritratto, poi pedina.
- Chi è di turno ha il doppio anello, e l'etichetta «DOPO» indica chi viene dopo, saltando chi è a terra. Chi ha già agito in questo round è più tenue, tranne il combattente scelto.
- La linea dei PF ha gli stessi colori del tracker.
- **Correzione:** la funzione che decide il lato non si rompe più se mancano le costanti di Foundry, come nelle prove.

## 0.71.1 — Tracker dei turni più pulito ed essenziale
Richiesta dell'utente: la v0.71.0 era troppo grande e il riquadro occupava troppo schermo. Come modello ha mostrato un esempio con cerchi piccoli in alto e una riga sottile in basso.
- **In alto:**
  - solo cerchi con il ritratto, uniti da una linea sottile, senza riquadro né sfondo;
  - chi è di turno ha il cerchio appena più grande con un doppio anello, chi ha già agito è sbiadito, e il round è in un piccolo cerchio all'inizio;
  - niente più nomi né testi sotto i ritratti. Resta solo il nome piccolo di chi è di turno, che si può spegnere.
- **PF:** una linea sottile sotto ogni cerchio. Per gli alleati è proporzionale ai PF; per i nemici, ai giocatori, va a gradini secondo lo stato.
- **Colori:** oro per gli alleati, rosso per i nemici.
- **In basso,** sopra la barra delle macro, una riga sottile senza riquadro:
  - pallini colorati «Azione · Azione bonus · Reazione»; quelle usate sono barrate;
  - i metri o piedi rimasti;
  - «⌛ Fine turno».
- **Lettore di schermo:** nome, lato, PF o stato e «Ora» o «Dopo» restano nel testo del pulsante.
- **Alto contrasto:** linea e anelli più netti, e la riga in basso su fondo nero.
- **Telefono:** cerchi in alto a tutta larghezza, azioni subito sotto.
- **Correzione:** una regola del modulo annullava la spaziatura della fila, così il cerchio di turno e la sua linea dei PF venivano tagliati.

## 0.71.0 — Tracker dei turni «Ritratti in fila», passo 1
È lo stile A scelto dall'utente (disegni: https://claude.ai/artifact/3t3E98BCYwZhB3kfDp3NG7).
- **Una fila di ritratti sopra la mappa** durante un combattimento iniziato, in alto al centro, tra i menu laterali di Foundry.
  - Parte dal turno attuale (grande, bordo dorato), poi chi viene dopo (etichetta «DOPO»), poi il segno «Round N+1» e chi ha già agito (sbiadito).
  - Un segno «Round» rotondo apre la fila. I combattenti a terra hanno il teschio e l'immagine grigia.
- **Immagini:** il ritratto dell'attore, se no la pedina, se no le iniziali.
- **Alleato, nemico o neutrale:** colore (blu, arancio, grigio) e anche simbolo (scudo, spada, cerchio).
- **PF e stato:**
  - gli alleati mostrano i PF con la barra (rossa sotto il 25%);
  - i nemici mostrano ai giocatori solo lo stato generico: Illeso, Ferito, Gravemente ferito, Quasi a terra, A terra;
  - i nomi dei nemici seguono le regole della pedina, come sul Tavolo;
  - il Master vede tutto, e i nascosti tratteggiati;
  - i giocatori non vedono i nascosti.
- **Quando tocca a un tuo personaggio:**
  - si vedono le azioni rimaste: Azione, Azione bonus, Reazione e Movimento. Quelle usate sono barrate e hanno ✕, non solo un colore diverso;
  - c'è il pulsante «Fine turno», che usa il passaggio di turno di Foundry. Il Master lo ha sempre.
- **Riga «Ora / Dopo».** Toccare un ritratto centra la mappa sulla pedina.
- **Accensione:**
  - il Master lo accende o spegne per il mondo («Tracker dei turni (per tutto il mondo)», acceso di base);
  - ogni giocatore, nelle preferenze del modulo, sezione «Tracker dei turni», sceglie per il proprio dispositivo: mostra il tracker, azioni rimaste, «Fine turno», PF e stato, riga «Ora / Dopo».
- **Accessibilità:**
  - ogni ritratto è un pulsante che dice nome, lato, PF o stato, «Ora» o «Dopo»;
  - segue scala, alto contrasto e font leggibile del giocatore;
  - al 200% la fila scorre di lato senza uscire dallo schermo.
- **Telefono:** tutta la larghezza in alto. I nomi compaiono solo sul turno attuale, e le azioni stanno su una riga che scorre.
- **Prestazioni:** nessun controllo continuo. Si ridisegna una volta per fotogramma, solo quando cambiano il combattimento, i combattenti o gli attori in gara. Niente animazioni né sfocature.
- Non compare sul Tavolo, che avrà la sua versione piccola nel passo 3.

## 0.70.0 — Ricerca, passo 3: il Master sceglie i compendi dei giocatori
- **Nuova finestra per il Master:** Impostazioni del modulo → «Compendi della ricerca dei giocatori» → «Scegli i compendi».
  - Spunte raggruppate in «Incantesimi, oggetti e privilegi», «Mostri e personaggi», «Diari e regole».
  - Per ogni compendio si vede il pacchetto d'origine e il numero di voci.
  - «Tutti» e «Nessuno» per gruppo, con il conteggio accesi/totale aggiornato subito.
  - Un avviso indica i compendi che i permessi di Foundry già nascondono.
- **Di base sono tutti accesi.** Si salvano solo i compendi spenti, quindi quelli dei moduli installati in futuro sono accesi senza fare nulla.
- **Il Master nella sua ricerca vede sempre tutto.** Per i giocatori spariscono le voci dei compendi spenti, anche da preferiti e recenti.
- **Correzione:** «Mostra altri», che serve a caricare altri 60 risultati, compariva anche dentro una voce aperta, vicino a «Indietro», e confondeva. Ora c'è solo nella lista.
- La ricerca approfondita è completa (passi 1–3).

## 0.69.0 — Ricerca, passo 2: trascina, preferiti e recenti, ordina, confronta
- **Trascinare:** ogni risultato si può trascinare.
  - Sulla nostra scheda viene aggiunto come con «Aggiungi alla scheda». Funziona anche dai compendi e dalla barra laterale di Foundry. Solo chi possiede il personaggio può farlo, e non dentro i campi di testo. La scheda mostra un bordo tratteggiato mentre ci si passa sopra.
  - Sulla mappa o su una scheda di dnd5e vale come un trascinamento dai compendi di Foundry.
- **Preferiti:** la stella su ogni riga e nel dettaglio salva la voce. Si salvano al massimo 60 preferiti, solo su questo dispositivo.
- **Recenti:** le ultime 12 voci aperte. Si possono svuotare.
- **Pagina iniziale:** a ricerca vuota mostra preferiti e recenti, solo delle categorie che il Master permette.
- **Ordina per:** pertinenza (di base), nome, livello o GS, rarità, fonte. Le voci senza quel valore vanno in fondo. La scelta resta salvata sul dispositivo.
- **Confronta:** il pulsante su ogni riga o nel dettaglio mette la voce in un vassoio in alto. Le voci a confronto sono al massimo due; la terza sostituisce la più vecchia.
  - «Confronta» le mostra affiancate, o una sotto l'altra quando la finestra è stretta.
  - Con lo stesso nome (per esempio «Longsword» 2024 e SRD) si aggiunge la fonte.
- **Accessibilità:** pulsanti da 44 px. I lettori di schermo dicono «Aggiungi ai preferiti: nome» e «Metti a confronto: nome», con lo stato premuto o no.
- Prossimo passo 3: il Master sceglie quali compendi usano i giocatori.

## 0.68.0 — Ricerca approfondita, passo 1: filtri, testo, due lingue
Richiesta dell'utente: una ricerca approfondita come quella del modulo installato **Asset Librarian**, presa come modello di idee (codice nostro) e resa più semplice e accessibile. Passo 1 di 3.
- **Filtri a lato** sui dati veri di dnd5e. Per ogni valore si vede quante voci ci sono.
  - **Incantesimi:** livello, scuola, lista di classe (dal registro di dnd5e), tempo di lancio, concentrazione e rituale.
  - **Oggetti:** tipo, sottotipo, rarità, sintonia, proprietà, maestria.
  - **Privilegi:** tipo e categoria.
  - **Mostri:** grado di sfida da–a, tipo di creatura, taglia, habitat.
  - **Fonte:** il libro d'origine, per tutti.
- **Includi / escludi:**
  - un tocco include il valore (verde ✓), un secondo lo esclude (rosso, barrato ✕), un terzo lo toglie;
  - valori dello stesso gruppo valgono in «o», gruppi diversi in «e»;
  - i conteggi tengono conto degli altri filtri, e i valori senza risultati si spengono;
  - «Togli i filtri» li azzera tutti.
- **Sfogliare senza scrivere:** si sceglie una categoria e si usano solo i filtri, per esempio «Incantesimi · Livello 2 · Chierico».
- **Testo cercato anche nella descrizione:** prima vengono le voci trovate nel nome, poi quelle trovate nel testo, con il pezzo di testo trovato («Nel testo: …»).
- **Italiano e inglese:** con la traduzione dei compendi (Babele) si cerca anche nel nome originale, che compare piccolo sotto quello tradotto.
- **Finestra:** più larga, con i filtri a sinistra (gruppi a tendina) e la lista a destra. Primi 60 risultati e «Mostra altri». Finestra opaca per leggere bene.
- **Telefono:** il pulsante «Filtri (n)» apre il pannello a tutto schermo, e «Mostra N risultati» lo chiude.
- **Accessibilità:**
  - valori e risultati alti 44 px;
  - i lettori di schermo dicono «incluso» o «escluso» e il numero;
  - il fuoco resta sul valore toccato.
- **Prestazioni**, misurate dal vivo: 4276 voci indicizzate in 0,65 secondi (circa 3 MB di testo), una volta per sessione. Ogni ricerca dura 3 ms.
- La ricerca dello schermo del Master usa lo stesso motore, quindi ora trova anche le parole nelle descrizioni e i nomi inglesi.
- Prossimi passi:
  - 2: trascinamento, preferiti e recenti, ordinamento, confronto;
  - 3: il Master sceglie quali compendi usano i giocatori.

## 0.67.0 — Ricerca veloce per i giocatori, con i filtri del Master
Richiesta dell'utente: i giocatori cercano rapidamente incantesimi, oggetti, regole e altro, come nello schermo del Master.
- **Dove si apre:**
  - nella scheda, con il pulsante largo «Cerca incantesimi, oggetti, regole…» sotto il ritratto;
  - nel menu a sinistra di Foundry, con lo strumento «Cerca nel manuale» negli strumenti dei token.
- **Cosa cerca:** lo stesso indice dello schermo del Master, cioè ogni compendio che il giocatore può vedere (dnd5e e qualsiasi modulo, anche installato in futuro) e i contenuti del mondo.
  - Ai giocatori mostra solo i documenti e le pagine di diario che hanno il permesso di vedere. Le parti segrete non compaiono.
  - Le parole si possono scrivere in qualsiasi ordine e senza accenti. Prima compare chi inizia con la ricerca, poi i contenuti del mondo, poi l'edizione delle regole del mondo.
- **Filtri del Master per ogni mondo:** in Configura impostazioni → Impostazioni dei moduli ci sono cinque interruttori «Ricerca dei giocatori: incantesimi / oggetti / privilegi, talenti e classi / diari e regole / mostri».
  - Di base i mostri sono spenti, così le schede dei mostri non rivelano PF e CA.
  - Una categoria spenta sparisce dai filtri e dai risultati dei giocatori. Il Master cerca sempre tutto.
- **Finestra:**
  - campo grande;
  - filtri a pillola «Tutto · Incantesimi · Oggetti · Privilegi · Diari», solo quelli permessi;
  - risultati alti 44 px con icona, livello o tipo e compendio di origine;
  - Invio apre il primo risultato.
- **Dal risultato:**
  - **Mostra in chat**, lo stesso riassunto dello schermo, senza segreti;
  - **Aggiungi a {personaggio}**, con conferma, per incantesimi, privilegi e oggetti. Niente doppioni di incantesimi e privilegi, e i consumabili si sommano. Classi, sottoclassi, specie e background restano esclusi, perché passano dagli avanzamenti di dnd5e;
  - **Scheda completa**, la scheda di dnd5e.
- **Preferenza del singolo giocatore, accesa di base:** Impostazioni rapide → «Ricerca veloce (incantesimi, oggetti, regole)». Spegnerla toglie il pulsante e lo strumento.
- Verifica dal vivo come giocatore, su PC e telefono: «fire» dà 40 risultati, i Mostri non compaiono tra i filtri e non è stato scritto nulla nel mondo.

## 0.66.0 — Attacco extra, tiro chiuso = azione ridata, Master fermato con conferma
Tre segnalazioni dell'utente sull'economia d'azione (scheda e ruota).
- **Azione finita ma ancora usabile:** succedeva al Master, che prima poteva sempre usare tutto senza avviso.
  - Ora anche per il Master «Usa» si vede tratteggiato. Premendolo, un riquadro chiede «Azione già usata… Usa lo stesso?», con «Annulla» come scelta predefinita.
  - Vale nella scheda e nella ruota. Per i giocatori «Usa» resta spento come prima.
- **Attacco extra:**
  - Il primo attacco con arma spende l'Azione. Gli altri attacchi concessi da Attacco extra fanno parte della stessa Azione e non ne spendono un'altra.
  - Gli attacchi con arma restano usabili con la scritta «Stessa Azione». Sul gruppo Azione compare «Attacco extra: ancora 1 attacco con questa Azione», e nella ruota lo spicchio Azione dice «ancora N attacchi».
  - Incantesimi e altre azioni restano bloccati, perché l'Azione è spesa.
  - Il numero di attacchi viene dal privilegio di dnd5e («extra-attack», «two-extra-attacks», «three-extra-attacks») o dal nome («Extra Attack (2)», «Attacco extra»). Ripartono da zero a ogni turno.
  - «Annulla» sull'ultimo attacco ridà quell'attacco. Sul primo ridà l'Azione.
- **Finestra dei dadi chiusa dopo «Usa»:** prima l'Azione restava spesa.
  - Ora in combattimento, se chiudi la finestra del tiro (attacco, danni o cure che dnd5e apre subito dopo l'uso) senza tirare, l'uso viene annullato: l'Azione torna disponibile, i consumi tornano indietro e il messaggio d'uso sparisce. Compare «Tiro chiuso: … non è stato usato».
  - Il giocatore lo chiede al Master collegato (query di Foundry), che scrive il registro. Il Master accetta solo un uso dello stesso giocatore e recente.
  - Fuori combattimento dnd5e si comporta come sempre.
- Il Master deve ricaricare Foundry una volta per avere la nuova richiesta.

## 0.65.0 — Salire di livello dalla scheda del modulo
Richiesta dell'utente: poter salire di livello nella scheda del personaggio del modulo. Si usa la strada ufficiale di dnd5e 5.3.3, la stessa del selettore di livello della sua scheda: punti ferita, privilegi, aumenti di caratteristica e scelta della sottoclasse vengono da dnd5e.
- **Pulsante «Sali al livello N»** sempre visibile sotto il ritratto, alto 44 px. Lo vede solo chi possiede il personaggio, che sale di livello da solo.
  - Se il mondo usa i punti esperienza, sopra il pulsante ci sono i PE («PE 6500 / 14000») e una barra verso il prossimo livello. La barra è leggibile anche dai lettori di schermo.
  - Quando i PE bastano, il pulsante si illumina e compare «Hai abbastanza PE: puoi salire al livello N».
  - Con il livellamento a tappe (senza PE) i PE non si vedono e il pulsante resta lì.
  - Al livello 20 diventa «Livello massimo». Senza classe spiega come aggiungerne una.
- **Più classi:** un riquadro chiede quale classe sale, con un pulsante grande per classe («Ladro: 2 → 3»). Si può annullare.
- **Finestra degli avanzamenti di dnd5e:** si apre come nella sua scheda. Finché non la completi non cambia nulla, e chiudendola si annulla tutto.
  - Se il mondo ha gli avanzamenti spenti, o non c'è nulla da scegliere, cambia solo il livello.
  - Sul telefono la finestra è opaca e larga quanto lo schermo.
- **«Togli un livello»**, solo in Modifica, per correggere un errore: un pulsante per classe («Monaco: 5 → 4»).
  - dnd5e chiede se annullare anche quello che il livello aveva dato.
  - Non si scende sotto 1: per togliere una classe si usa «Rimuovi».
- Verifica dal vivo su PC e telefono: la finestra degli avanzamenti si è aperta e chiusa senza confermare, e nel mondo non è stato scritto nulla.

## 0.64.0 — Diario «Riassunti» più bello e leggibile
Richiesta dell'utente: la sezione del diario deve essere più accattivante e più scorrevole da leggere. Cambia solo l'aspetto in lettura; il testo salvato resta identico e in modifica si usa l'editor normale di Foundry.
- **Preferenza del singolo giocatore, accesa di base:** Impostazioni rapide → «Diario «Riassunti» più leggibile». Vale solo per il diario «Riassunti» e solo su questo dispositivo.
- **Foglio chiaro e caldo** con testo scuro, molto contrastato. Il titolo della pagina è grande.
  - Righe al massimo di circa 68 caratteri, testo più grande (1,1 rem) e interlinea ampia (1,7), così l'occhio non si perde andando a capo.
- **Data e presenti** stanno in un riquadro in cima, con le etichette in maiuscoletto.
- **Sezioni con colore e icona:**
  - Luoghi: verde con segnaposto;
  - Persone: viola con gruppo;
  - Cosa è successo: ruggine con libro;
  - Da ricordare: oro con stella, e il testo è evidenziato;
  - Note veloci: blu con piuma.
  - Il testo di ogni sezione ha un filo leggero dello stesso colore. Un titolo aggiunto dal giocatore diventa una sezione neutra.
- **Note veloci come linea del tempo:** un punto per ogni nota e l'ora con il round in una pillola.
- **Accessibilità del giocatore applicata anche qui:**
  - alto contrasto: nero, bianco e colori accesi;
  - font ad alta leggibilità;
  - ingrandimento fino al 250%.
- **Telefono e finestre strette:** l'indice delle pagine va sopra il foglio, alto al massimo un terzo, e il foglio occupa tutta la larghezza.
  - Sul telefono si toglie il minimo di 680 px che Foundry impone alla finestra del Diario.
  - La larghezza si misura solo quando cambia, senza controlli continui.
- Niente ombre, sfocature o animazioni. Lo stile sta in `styles/diary.css`, caricato da `base.css`, quindi l'aggiornamento non chiede di riavviare Foundry.

## 0.63.0 — Fase 7, passo 5, aiuto 2: «Nota veloce» nel Diario
- **Preferenza del singolo giocatore, spenta di base:** Impostazioni rapide → «Diario: “Nota veloce”».
- **Pulsante «Nota veloce»** in cima al Diario, accanto a «Sessione di oggi» se è acceso anche quello. Ogni pulsante compare solo con il suo aiuto acceso.
  - Si apre un riquadro piccolo che in alto mostra l'ora e, se c'è un combattimento in corso, il round (es. «21:14 · Round 3»). Il cursore è già nel campo: scrivi una riga e premi Invio.
  - La riga va **in fondo alla pagina di oggi** del diario «Riassunti», sotto il titolo **«Note veloci»**, che si crea la prima volta. Se la pagina di oggi non c'è, si crea già pronta (aiuto 1).
  - Il Diario non si apre: compare solo «Nota aggiunta a …» e si continua a giocare. Se la nota è vuota o chiudi il riquadro con Esc, non si scrive nulla.
  - Il testo viene salvato così com'è, senza HTML.
- **Tasto a scelta:** in Configura i comandi c'è «Nota veloce nel Diario», senza nessun tasto assegnato di base. Funziona solo se l'aiuto è acceso.
- Nota: se la stessa pagina è aperta in modifica nello stesso momento, salvando la modifica si sovrascrive la nota appena aggiunta. Conviene aggiungere le note quando la pagina non è in modifica.

## 0.62.1 — «Ricaricare la pagina?» mai schiacciato su iPhone
- Dallo screenshot dell'utente (Safari su iPhone, Impostazioni rapide → «Solo scheda, senza mappa»): il riquadro «Ricaricare la pagina?» restava basso, con il titolo e i pulsanti ma senza il testo.
  - Ora l'altezza di questo riquadro, e di tutti i riquadri di conferma sul telefono, segue sempre il contenuto. Al massimo occupa l'altezza dello schermo e poi scorre, e nessuna parte si stringe a zero.
  - Verificato anche forzando il riquadro a 60 px: resta intero, alto 179 px, e il testo si vede.
- Dalle Impostazioni rapide prima si ridisegna il pannello e poi compare la domanda, così il riquadro non viene rimisurato a metà.

## 0.62.0 — Fase 7, passo 5, aiuto 1: «Sessione di oggi» nel Diario
Primo degli aiuti per chi scrive i riassunti nel Diario di Foundry. Ogni aiuto è una preferenza del singolo giocatore, spenta di base.
- **Preferenza:** Impostazioni rapide → «Diario: “Sessione di oggi”». Vale solo su questo dispositivo.
- **Pulsante «Sessione di oggi (Riassunti)»** in cima alla scheda Diario, grande (44 px), solo per chi ha acceso l'aiuto.
  - Apre la pagina di oggi nel diario di gruppo **«Riassunti»**, già pronta: «Sessione N — data», poi la data per esteso, i presenti (giocatori collegati con il loro personaggio, e il Master), e le sezioni **Luoghi · Persone · Cosa è successo · Da ricordare** come titoli, che compaiono anche nell'indice del Diario.
  - Se la pagina di oggi c'è già, apre quella: mai doppioni. Il numero continua dalla sessione più alta già scritta.
- **Diario di gruppo «Riassunti»:** uno per mondo, condiviso con tutti i giocatori come Proprietari, così ognuno può aggiungere e modificare le pagine. Il modulo lo riconosce da un suo segno, non dal nome: il Master può rinominarlo o spostarlo in una cartella.
  - Di base un giocatore non può creare diari in Foundry (serve il ruolo Fidato): la prima volta lo chiede al Master collegato (query di Foundry), che lo crea una volta sola. Se il Master non è collegato, un avviso lo dice.
  - Se il Master toglie a un giocatore il permesso di Proprietario, il pulsante lo spiega invece di fallire.
- Niente controlli continui: il diario appena creato dal Master si aspetta con un aggancio di Foundry, per al massimo 5 secondi.

## 0.61.0 — Fase 7 (telefono), passo 4: «Solo la scheda del personaggio» anche sul PC
- **Nuovo nome:** la «Modalità telefono» si chiama **Solo la scheda del personaggio**. Le scelte sono «Automatico (telefono e schermi piccoli)», «Sempre (anche sul PC)» e «Mai». È la stessa impostazione per dispositivo di prima: chi l'aveva già scelta non deve rifare nulla.
- **Sul PC la scheda usa tutto lo schermo con la disposizione larga:**
  - le schede (Combattimento, Incantesimi…) stanno in alto, tutte con il nome, invece della barra a icone del telefono;
  - la colonna del personaggio a sinistra è più comoda e il contenuto è centrato;
  - con molto spazio, i riquadri vanno su due colonne («Il tuo turno» resta largo);
  - il pulsante della ruota sta in basso a destra e non resta una fascia vuota in fondo.
  - Sul telefono non cambia nulla.
- **Sul PC niente schermo intero del browser** al primo clic: serviva solo sul telefono.
- **Mappa spenta a scelta anche sul PC:** la prima volta compare «Spengo la mappa su questo dispositivo?», con un testo per il computer. La scelta si cambia sempre da Impostazioni rapide → «Solo scheda, senza mappa».

## 0.60.0 — Menu rapido: ruota a spicchi vera e bersaglio dalla ruota
Scelte dell'utente: «ruota a spicchi vera» e «spicchio Bersaglio + chiesto all'attacco».
- **Ruota a spicchi:** il menu rapido è un unico disco diviso in fette che si toccano, separate da un filo scuro, con il foro al centro. Prima erano riquadri sparsi attorno al centro.
  - Ogni fetta ha il suo colore, l'icona (o l'immagine dell'azione), il nome e lo stato. La ruota sta sempre dentro lo schermo e le scritte dentro la fetta.
  - Toccata o con il fuoco da tastiera, la fetta si riempie del suo colore e il testo diventa scuro. Il contorno del fuoco seguirebbe il riquadro e non la fetta, quindi il segnale è il riempimento.
  - Una fetta già usata o non disponibile ora è scura a righe, con il nome barrato: si riconosce anche senza colori.
  - In alto contrasto le fette sono nere con fili bianchi, e il fuoco è giallo.
  - Il foro centrale chiude la ruota (anello 1) o torna indietro (anello 2) e scrive il nome dell'anello.
  - Dal 150% di zoom ci sono al massimo 5 azioni per anello, così le scritte restano più grandi.
- **Bersaglio dalla ruota:**
  - Nell'anello 1 c'è lo spicchio **Bersaglio**, con il nome di chi hai scelto. Apre un anello con i nemici che vedi, i più vicini prima, con distanza, «non lo vedi» e «alleato». Ci sono anche **Nessuno**, che toglie il bersaglio, e la lista completa.
  - Scegliere un nemico funziona come T su Foundry: un bersaglio alla volta, toccandolo di nuovo lo togli.
  - Se usi un attacco, o un incantesimo con tiro per colpire o tiro salvezza, **senza bersaglio**, la ruota apre prima l'anello dei nemici, con al centro «Bersaglio per …». Tocchi il nemico e l'azione parte. «Nessuno» la fa partire senza bersaglio, Indietro torna all'attacco.
  - **Con la mappa spenta** Foundry non ha segnalini su cui mirare: lo spicchio dice «serve la mappa» ed è spento, e gli attacchi partono come prima.

## 0.59.0 — Fase 7 (telefono), passo 3: il secondo anello con le azioni vere
- **Anello 2:** nel menu rapido, toccando Azione, Azione bonus, Reazione o Incantesimi si apre un secondo anello con le azioni vere del personaggio (armi, incantesimi, privilegi, oggetti), ognuna con la sua icona.
  - Toccarne una fa la stessa cosa del pulsante «Usa» nella lista (stesso flusso di dnd5e). L'anello si chiude e parte l'azione.
  - Valgono le stesse regole della lista: se ora non si può (azione già usata, non è il tuo turno), lo spicchio è spento e dice «usata» o «non ora». Il Master può sempre.
  - Ci stanno al massimo 7 azioni: prima quelle usabili ora, poi attacchi, incantesimi, privilegi e oggetti. L'ultimo spicchio, «Tutte nella lista» o «Altre n nella lista», porta alla lista filtrata.
  - Al centro c'è la freccia **Indietro** per tornare all'anello 1. Con la tastiera, Esc nell'anello 2 torna all'anello 1 con il fuoco sullo spicchio di partenza, e Esc nell'anello 1 chiude.
  - Lo spicchio Movimento, e quelli senza azioni, portano alla lista come prima.
- **Spicchi leggibili:**
  - con 8 spicchi sono un po' più piccoli e si dispongono su un ovale quando lo schermo è alto, così non si toccano nemmeno al 200% sul telefono;
  - gli spicchi spenti sono pieni, non trasparenti, anche con i temi «vetro»: tratteggio, nome barrato e icona grigia;
  - i nomi lunghi vanno su due righe al massimo.
- L'anello cambia senza ridisegnare la scheda: nessun costo in più per batteria o processore.

## 0.58.2 — Telefono: gettoni su una riga, «Ricarica ora» grande
- **«Il tuo turno» sul telefono:** Azione, Azione bonus e Reazione stanno sempre sulla stessa riga. Prima il «?» si prendeva spazio accanto ai gettoni e li mandava su due colonne, tranne quando era aperto. Ora il «?» chiuso sta in fondo a destra, accanto alla barra del movimento; aperto, la spiegazione va sotto, a tutta larghezza.
- **Riquadro «Ricarica ora»:** è largo e leggibile come l'avviso della mappa. «Ricarica ora» è il pulsante predefinito.
- **Tutti i riquadri di conferma sul telefono,** anche quelli di Foundry: larghi quasi tutto lo schermo, centrati, testo e pulsanti grandi, e pieni (il testo sotto non si legge più attraverso i pulsanti).

## 0.58.1 — Invito del menu rapido al suo posto, avvisi leggibili sul telefono
- **Invito «Prova il menu rapido»:** ora sta su una riga sua sotto i gettoni. Prima stava accanto e mandava Azione, Azione bonus e Reazione su due righe.
- **Avvisi sul telefono (Safari):**
  - Il riquadro «Aggiungi alla schermata Home» compare solo **dopo** la risposta a «Spengo la mappa?». Prima uscivano insieme e uno copriva l'altro.
  - Gli avvisi di Foundry usano tutta la larghezza del telefono: Foundry li stringeva al 60% e il testo andava a capo parola per parola. Ora sono pieni, non trasparenti, e il testo della scheda sotto non si legge più attraverso.
  - L'avviso della mappa si misura sulla parte visibile dello schermo di Safari e non esce mai: al massimo scorre.

## 0.58.0 — Fase 7 (telefono), passo 2: menu rapido ad anello, a scelta del giocatore
- **Menu rapido ad anello (preferenza per dispositivo, spenta di base):** Impostazioni rapide → «Menu rapido ad anello in combattimento». Non è mai obbligatorio: le liste della scheda restano come prima.
  - In combattimento compare un pulsante rotondo in basso a destra (sul telefono in basso al centro, sopra le schede). Apre un anello con **Azione, Azione bonus, Reazione, Movimento e Incantesimi**.
  - Ogni spicchio dice il suo stato: «pronta», «usata», il motivo per cui ora non si può (es. «Non è il tuo turno»), i piedi di movimento rimasti, gli slot liberi. Gli spicchi già usati hanno il bordo tratteggiato e il nome barrato, quindi si riconoscono anche senza colori.
  - Toccare uno spicchio porta alla lista giusta: Azione, Bonus e Reazione aprono la lista filtrata; Movimento porta alla barra del movimento; Incantesimi apre la scheda Incantesimi. Le opzioni concrete dentro l'anello arrivano nel passo 3.
  - Tastiera: le frecce girano tra gli spicchi, Esc o il pulsante × al centro chiudono, e il fuoco torna al pulsante rotondo. Il tocco sul fondo scuro chiude.
  - L'anello si adatta allo spazio, anche al 200%; il pulsante cresce con lo zoom ma non oltre 1,5×. Nessuna animazione continua; con «Riduci movimento» non c'è nemmeno quella d'apertura.
- **Invito:** finché il menu è spento, nella sezione «Il tuo turno» compare «Prova il menu rapido». La × lo nasconde per sempre su quel dispositivo (`radialInviteDismissed`).
- **Avviso della mappa più largo:** il riquadro «Spengo la mappa?» non è più schiacciato (fino a 460 px, testo più grande, pulsanti alti 44 px che vanno a capo).

## 0.57.0 — Fase 7 (telefono), passo 1: mappa spenta con avviso
Scelte dell'utente per la Fase 7: versione dentro Foundry, menu radiale più liste, mappa spenta con un avviso, Player Pilot ignorato (vedi ROADMAP).
- **Mappa spenta con avviso:** la prima volta che un dispositivo entra in modalità telefono compare «Spengo la mappa su questo telefono?». Vale anche per chi ci entra ingrandendo la pagina.
  - Le risposte sono **Sì, spegni e ricarica** (predefinita) oppure **No, tienila accesa**.
  - La risposta resta su questo dispositivo, in un'impostazione client nascosta (`phoneMapAsked`), e si cambia da Impostazioni rapide → «Solo scheda, senza mappa».
  - Se l'avviso viene chiuso senza scegliere, ricompare al prossimo accesso. Se la mappa è già spenta, non compare.
- **Player Pilot:** se è attivo nel mondo, sul telefono una nota lo dice una volta sola (`phonePilotNoticed`). Il modulo non lo tocca.
- **Avviso «schermo almeno 1366×768»:** sul telefono era un falso allarme che copriva metà schermo, e Foundry lo rimetteva a ogni rotazione.
  - In modalità telefono ora sparisce appena compare: si osservano solo i nuovi avvisi, nessun controllo continuo.
  - Sul computer resta com'è.
- **Verificato dal vivo** come Master test in modalità telefono forzata, solo nel browser di prova:
  - con «No» la mappa resta accesa e l'avviso non torna dopo la ricarica;
  - con «Sì» la mappa si spegne, la pagina si ricarica e la scheda resta a tutto schermo;
  - nessun errore.
- Prove: `dev-tests/n57.test.mjs` (9 controlli).

## 0.56.1 — Menu laterali a zoom alto
- **Binario di destra al 200%:** come Master era alto 1283 px su uno schermo da 900. Non scorreva (la rotella non faceva niente) e le ultime voci, fino a «Impostazioni», non si raggiungevano.
  - Ora ogni binario, a destra e a sinistra, non supera l'altezza dello schermo e scorre.
  - Misurato dal vivo: 866 px, con la rotella si arriva in fondo.
- **Pulsanti dei binari:** lo zoom si ferma al 150%, cioè 60 px invece di 80: sempre sopra i 44 px consigliati per le dita, e al 200% entrano quasi tutte le voci.
- **Binario aperto:** i nomi lunghi («Incontri di Combattimento») vanno a capo invece di finire con «…».
- Prove: `n56.test.mjs` (14 controlli). Giro dal vivo come Master test e Player4 al 200%.

## 0.56.0 — Schermo del Master a zoom alto (scelte M1–M4 e richieste dell'utente)
- **Bug:** al 200%, passando da Tavolo a Combattimento, dentro Combattimento restava il pannello Tavolo. Ora, cambiando modalità, la colonna torna sempre alla prima della modalità.
- **Menu delle modalità:** quando lo spazio è poco (zoom alto o finestra stretta) la testata cambia così:
  - a sinistra ci sono solo le schede della modalità: in Generale Gruppo · Regole · Ricerca · Strumenti, in Combattimento Combattimento · Regole · Ricerca · Strumenti;
  - a destra un menu a tendina con la modalità attuale, da cui si passa alle altre due;
  - Esc chiude prima il menu, e un tocco fuori lo chiude;
  - «Tavolo» non è più una scheda dentro Combattimento: si raggiunge dal menu.
- **Scorrimento:** al 200% «Cosa posso fare» e la scheda del combattente scorrono ciascuno per conto suo. Prima scorreva tutto insieme, oltre 3000 px. La striscia dei turni resta ferma in alto, e lo spazio vuoto sotto i turni è sparito.
- **M1:** dal 150% in su lo schermo si apre alto, a ¾ dello schermo. Il pulsante lo abbassa, e la scelta è salvata per questo dispositivo: nuova impostazione client `gmScreenTallZoom`, separata da quella dello zoom normale.
- **M2:** la striscia dei turni sfuma a destra quando c'è altro da scorrere, e il turno attuale viene sempre portato in vista (`ResizeObserver` e scorrimento, nessun controllo continuo).
- **M3:** il titolo «Calibrazione del monitor» va a capo invece di essere tagliato.
- **M4:** i nomi più lunghi di 18 caratteri usano il carattere leggibile, un po' più piccolo. «Perrin (Halfling Monk)» ora sta su due righe.
- **Ritocchi:**
  - nel Gruppo nome e giocatore stanno accanto al ritratto (lo stile dei pulsanti li centrava);
  - nella testata stretta il pulsante «abbassa» resta sulla prima riga.
- Prove: `dev-tests/n56.test.mjs` (11 controlli). Giro dal vivo come Master test al 200% vero (`doppel-gm56.mjs`) e come Player4 su computer e telefono.

## 0.55.2 — Giro del Doppelganger come Master (utente «Master test», Assistente GM)
Primo giro dal vivo come Master, in sola lettura: niente tiri, salvataggi, spostamenti o bersagli. Il Master designato resta il Gamemaster.
- **Vetro davanti alle finestre:** dalla 0.55.1 lo schermo del Master può stare davanti alle schede, ma era semitrasparente e la scheda dietro si leggeva attraverso.
  - Ora, davanti a una finestra aperta, diventa pieno; sulla mappa resta di vetro.
  - Il controllo avviene solo quando lo schermo viene davanti.
- **Zoom alto:** prima il passaggio a «una colonna alla volta» guardava solo i pixel dello schermo (1100). Al 200% su un portatile da 1280 restavano tutte le colonne: Generale usciva dal bordo e la testata, con il pulsante per chiudere, finiva fuori. Ora:
  - lo spazio si misura in em, cioè tiene conto dello zoom, con una sonda invisibile e un `ResizeObserver` (nessun controllo continuo);
  - le soglie interne del Combattimento passano da 760/520 px a 54/37 em, quindi «Cosa posso fare» non copre più la lista dei turni al 200%;
  - al 100% non cambia nulla.
- **Una sola colonna:** in Combattimento e Tavolo allo zoom alto non compare più il pulsante «Combattimento» doppione accanto alla modalità.
- **Verificato dal vivo:**
  - ordine delle finestre con clic veri (scheda → schermo → scheda → schermo);
  - clic sulla mappa: lo schermo scende e la linguetta lo riapre;
  - ridisegno in 24–35 ms e cambio modalità in 10–31 ms.
- Prove: `n55.test.mjs`, 19 controlli. Giro: `dev-tests/doppel-gm55.mjs`.

## 0.55.1 — Finestre davanti e dietro, clic sulla mappa, «Vai a» sul telefono
- **Davanti e dietro:** prima lo schermo del Master restava sempre sotto le schede aperte. Non ha cornice, quindi Foundry non lo portava mai davanti: aveva priorità 50, le finestre da 100 in su.
  - Ora usa lo stesso contatore delle finestre.
  - Quando apri lo schermo, o lo tocchi, viene davanti; quando tocchi una scheda, viene davanti la scheda.
  - Provato dal vivo: scheda → schermo → scheda, ogni volta davanti quella toccata.
- **Clic sulla mappa:** con lo schermo del Master aperto, un clic sulla mappa lo fa scendere per mostrarti cosa c'è sotto. Si riapre dalla linguetta 🛡.
  - La tastiera resta alla mappa: il focus non salta sulla linguetta.
  - Il righello sul Tavolo resta com'è.
- **«Vai a» sul telefono:** la riga tagliava di netto l'ultima voce accanto a «Chiudi tutto», e sembravano sovrapposti. Ora:
  - l'ultima voce sfuma, solo quando c'è altro da scorrere;
  - una linea verticale separa la riga da «Chiudi tutto».
  - La sfumatura si ricalcola quando la scheda diventa visibile (`ResizeObserver`, nessun controllo continuo).
- Prove: `n55.test.mjs`, 15 controlli.

## 0.55.0 — Scelte dal rapporto del Doppelganger v0.54 (N1–N7)
L'utente ha scelto la soluzione consigliata per tutti e sette i problemi.
- **N1, nomi italiani:**
  - caratteristiche (Forza, FOR…) e le 18 abilità (Furtività…) in italiano quando la lingua è l'italiano, anche se dnd5e è in inglese;
  - nuovo `scripts/compat/names.js`, che non tocca il sistema né i dati;
  - vale per scheda, Magia, tiri salvezza rapidi, lettore di schermo, schermo del Master (tiri segreti, incantatore del mostro) e resistenze leggendarie;
  - in inglese restano i nomi del sistema.
  - Il «sistema di traduzione dei contenuti» chiesto nella nota è nella lista delle cose da fare (RIPRESA).
- **N2:** «Togli dalla preparazione» non è più un'icona accanto a «Lancia»: è un pulsante con la scritta dentro «Cosa fa?» dell'incantesimo. Dopo averlo premuto si torna alla lista.
- **N3:** «Vai a» sta su una sola riga che scorre di lato, con «Chiudi tutto» fisso in fondo. Sul telefono era alto tre righe, ora una (35 px, misurato dal vivo).
- **N4:**
  - specie e background stanno su due righe, senza il «·» che restava da solo;
  - al computer «Modifica» sta sopra il ritratto, così il nome usa tutta la larghezza.
- **N5:** fuori turno Azione e Azione bonus si chiudono da sole.
  - Se le apri a mano restano aperte fino al tuo turno.
  - Al tuo turno tornano le aperture salvate.
- **N6:** sul telefono il titolo della finestra mostra solo l'icona. Il nome resta nell'intestazione e lo leggono i lettori di schermo; le icone della barra restano a destra.
- **N7:** i gettoni Azione / Azione bonus / Reazione sono alti 44 px sul telefono e sugli schermi touch.
- Prove: `dev-tests/n55.test.mjs` (12 controlli); giro dal vivo su computer e telefono.

## 0.54.1 — Correzione dal giro del Doppelganger
- Telefono con accessibilità al 200%: nel riquadro «Magia» la caratteristica («Intelligence») sbordava di 6 px e la scheda Incantesimi scorreva di lato. Ora il testo va a capo dentro la sua casella; verificato dal vivo, nessuno scorrimento laterale.
- Nuovo giro del Doppelganger: `dev-tests/doppel-v54.mjs` (accessibilità spenta, 125, 150 e 200%, telefono e computer).

## 0.54.0 — Combattimento a tendina con divisori; lettere sempre sul bordo destro
Segnalazioni dell'utente, con due foto.
- **Lettere e usi in posizione fissa anche su computer:**
  - prima, con la finestra larga, nome, lettere e «Lancia» stavano sulla stessa linea, così C/A finivano dove terminava il nome (Alter Self, Dragon's Breath);
  - ora nome e colonna fissa occupano una riga intera, e la colonna sta sempre sul bordo destro (misurato dal vivo: 10–11 px dal bordo in ogni riga, su computer e su telefono).
- **Testo rotto:** «Font of Magic: Regain Spell Slot» si leggeva una lettera per riga, perché i pallini degli usi e i pulsanti schiacciavano il nome. È risolto con la stessa correzione.
- **Combattimento:**
  - i gruppi Azione / Azione bonus / Reazione / Altro sono **tendine** (con numero, freccia e focus visibile), ricordate su questo dispositivo;
  - dentro ogni gruppo ci sono **divisori per tipo**: Attacchi, Incantesimi, Privilegi, Oggetti, mostrati solo quando ce n'è più di uno.
- **La barra delle schede (Combattimento, Incantesimi…) è opaca:** il testo che scorre sotto non si vede più attraverso. La sfocatura è stata tolta (più leggera per il dispositivo).
- Prove: `ux53.test.mjs` (+4 controlli, 19 in tutto); giro dal vivo `live-tour.mjs`.

## 0.53.0 — Passata UX/UI della scheda (L'Illusionista + Il Doppelganger)
Richiesta dell'utente: meno ingombro, slot sempre visibili, simboli in posizione fissa.
- **Incantesimi:**
  - ogni livello (Trucchetti, Livello 1, 2…) è una tendina, ricordata su questo dispositivo;
  - gli **slot rimasti stanno a destra del titolo del livello** (●●○○ 2/4, anche quelli del patto) e si vedono anche col livello chiuso;
  - un livello con slot ma senza incantesimi resta in elenco;
  - «Magia» mostra solo CD, attacco e caratteristica;
  - «Conosciuti ma non preparati» è una tendina chiusa di base.
- **Lettere in posizione fissa:**
  - A/B/R (tempo di lancio o d'uso) stanno sempre nell'ultima colonna a destra, e la C della concentrazione sempre nella colonna prima;
  - il posto resta anche quando la lettera manca;
  - vale per incantesimi, oggetti e privilegi, con quantità e usi nella stessa colonna;
  - la spunta della competenza su «Salvezza» ha un posto fisso, così il testo non si sposta.
- **Meno ripetizioni:**
  - «Azione già usata in questo turno» compare una volta nel titolo del gruppo (Combattimento) o in cima agli incantesimi, non su ogni riga;
  - la spiegazione di «Solo pronti ora» è nel suggerimento del pulsante.
- **Caratteristiche compatte:** il valore grande è a sinistra, nome e punteggio accanto, «Prova» e «Salvezza» affiancate. Su telefono l'altezza è circa la metà.
- **Inventario:** il peso sta a sinistra, «Equipaggiato» e «Usa» sulla stessa riga.
- **Correzione:** il testo sotto «Aggiungi privilegio o talento» usciva dal riquadro; ora va a capo.
- Prove: `dev-tests/ux53.test.mjs` (15 controlli); foto offline `shot-sheet.mjs`; giro dal vivo di tutte le schede `live-tour.mjs`.

## 0.52.0 — Scheda: tiri salvezza rapidi, «Solo pronti ora», inventario, intestazione su telefono
Miglioramenti della scheda già scelti dall'utente.
- **Tiri salvezza nel Combattimento:** nuova sezione «Tiri salvezza» dopo «Effetti attivi»:
  - sei pulsanti (3 per riga su telefono, 6 su computer), con la competenza segnata da bordo e spunta;
  - il lettore di schermo legge «Tiro salvezza di Destrezza: +7, competente»;
  - la sezione è richiudibile, con l'anteprima dei valori, e compare in «Vai a».
- **Incantesimi, «Solo pronti ora»:** il pulsante (aria-pressed, ricordato su questo dispositivo) nasconde gli incantesimi che ora non puoi lanciare.
  - Restano visibili: i trucchetti, quelli a volontà, quelli con usi propri rimasti e quelli con uno slot libero del loro livello o più alto (anche del patto).
  - In combattimento spariscono anche quelli il cui tempo di lancio è già speso, o che non sono a Reazione quando non è il tuo turno.
  - La scheda dice quanti incantesimi sono nascosti e perché; anche i non preparati si nascondono.
  - Dopo il clic il focus resta sul pulsante.
  - Gli slot erano già in cima, nella sezione «Magia».
- **Inventario:**
  - in cima c'è «Equipaggiato» (armi, armature e oggetti indossati), poi «Consumabili», poi il resto per tipo;
  - la barra del carico e la sintonia sono sempre visibili, in cima: prima c'erano solo nel livello «Completo».
- **Intestazione compatta su telefono:**
  - ritratto più piccolo accanto al nome;
  - «Modifica» mostra solo l'icona e resta letta per intero;
  - specie e background stanno nel Profilo, non nell'intestazione.
- **Correzione:** su telefono il pulsante «Aggiungi oggetto/incantesimo» era alto circa 12em; ora è normale.
- Prove: `dev-tests/sheet52.test.mjs` (20 controlli); dal vivo su telefono (320 e 390 px) e su computer: `live-sheet52.mjs`.

## 0.51.1 — Gruppo: chiusa solo nome e utente
Richiesta dell'utente.
- Ogni scheda del Gruppo, chiusa, mostra solo il **nome del personaggio e l'utente associato**.
- **Il nome è il pulsante** che apre tutto il resto: classe, PF, CA, velocità, stato, condizioni, passive, TS, slot, sensi e lingue.
  - Ha una freccia, aria-expanded e il focus visibile; l'apertura è ricordata su questo dispositivo.
  - Il pulsante separato «Dettagli» non c'è più.
- Il ritratto apre sempre la scheda del personaggio.
- Chi sta morendo resta segnalato nel riepilogo in cima anche con le schede chiuse.

## 0.51.0 — «Generale» più ordinato
Miglioramenti scelti dall'utente (a–f), sulle cose già presenti in «Generale».
- **Gruppo, schede a tendina (a + c):**
  - chiusa mostra PF, CA, velocità, lo stato fisso e le condizioni;
  - «Dettagli» apre passive, TS, slot, sensi e lingue (aria-expanded), e l'apertura è ricordata su questo dispositivo.

  Ora tre personaggi entrano nella colonna.
- **Slot a pallini (b):** «1° ●●○» invece di «1 2/3»; il lettore di schermo legge «Livello 1: 2/3».
- **Regole (d):**
  - l'indice «Vai a» porta a una sezione;
  - ogni sezione (Condizioni, Combattimento…) è a tendina, con il numero di voci, e l'apertura è ricordata;
  - «Usate di recente» mostra le ultime 6 voci aperte, su una riga di altezza fissa, così una voce nuova non sposta il testo che stai leggendo;
  - il filtro funziona come prima: apre le sezioni con risultati, e quando lo togli tornano le aperture ricordate.
- **Ricerca (e):** senza parole mostra:
  - le ricerche recenti, come chip da toccare;
  - i mostri della scena, uno per nome, che aprono il riassunto come un risultato.
- **Tiro segreto (f):** «Tiri precedenti» mostra gli ultimi 5 tiri con CD, esiti e ora. Restano solo in memoria e li vede solo il Master.
- Codice: `scripts/apps/gm-general.js` (Regole, Ricerca, storico) e `scripts/apps/gm-prefs.js` (impostazione per dispositivo `gmPrefs`).
- Prove: `dev-tests/general.test.mjs` (18 controlli); foto offline `shot-gm-party.mjs`.

## 0.50.0 — Gruppo: riepilogo, riposo per tutti, stato fisso; copertura senza doppioni
Richieste dell'utente.
- **Combattimento → nemico scelto:** la copertura compariva due volte, a sinistra e nelle azioni del mostro. Ora c'è un solo gruppo «Copertura», a sinistra sotto i comandi del token, per tutti i combattenti.
  - Nelle azioni restano solo le informazioni: «CA 15 (½)» nel menu del bersaglio e l'avviso di copertura totale.
- **Generale → Gruppo, stato fisso:** ogni personaggio ha la riga di stato sempre nello stesso posto, anche quando è tutto spento:
  - Ispirazione, come pulsante;
  - Concentrazione, «In concentrazione / Nessuna concentrazione»;
  - Indebolimento «n/6» con − e +.

  Prima la stella e il cervello comparivano e sparivano nella testata, e l'Indebolimento stava tra le condizioni.
- **Generale → Gruppo, riepilogo in cima:**
  - la Percezione passiva più alta, con chi ce l'ha;
  - chi ha Ispirazione;
  - chi è in concentrazione;
  - chi sta morendo, se c'è qualcuno.
- **Riposo breve / lungo per tutti:**
  - se nel mondo c'è il gruppo principale di dnd5e, usa la sua finestra: si scelgono i membri e i giocatori ricevono la richiesta, così ognuno spende i propri Dadi Vita;
  - altrimenti chiede conferma e fa riposare i personaggi del Gruppo. Nel riposo breve i Dadi Vita non vengono spesi: chi vuole li spende con «Riposo breve» dalla propria scheda.
- Generatore di CD: le colonne non escono più dallo strumento con zoom alto o nomi lunghi.
- Prove: `dev-tests/gmlayout.test.mjs` (12 controlli), `cover.test.mjs` aggiornato; foto offline `shot-gm-party.mjs`.

## 0.49.1 — Banner chiuso su telefono, Tavolo uniforme, Avvisi anche in «Generale»
Segnalazioni dell'utente.
- **Banner del turno su telefono:** sembrava continuare oltre il bordo destro, perché aveva la striscia a sinistra e niente a chiuderlo a destra; non c'era uno sforamento vero, misurato a 360, 375 e 390 px. Ora è un riquadro chiuso, centrato, con margini uguali e angoli arrotondati; la misura resta uguale nei due stati.
- **Schermo del Master → Combattimento → personaggio:** Ispirazione e Indebolimento sono fissi in cima a «Statistiche utili», sopra l'elenco che cambia lunghezza (CD incantesimi, risorse).
  - Il pulsante e il numero hanno larghezza fissa.
  - L'Indebolimento si legge «2/6», e «−» è spento a 0.
- **Tavolo:** le schede sono in quattro colonne bilanciate, tutte alla stessa altezza:
  - Inquadratura + Calibrazione;
  - Svela zone;
  - Atmosfera;
  - Immagini + Combattimento sul tavolo.

  Su schermi più piccoli diventano due colonne. La Calibrazione chiusa resta bassa invece di diventare un riquadro vuoto. La fascia di stato in alto non cambia.
- **«Generale»:** gli stessi Avvisi del combattimento compaiono sotto l'intestazione, così si vedono anche quando non c'è un combattimento (effetti scaduti, coperture...). In Combattimento restano nella colonna, senza doppioni.
  - Il modello è ora condiviso: `templates/partials/gm-notices.hbs`.
- Prove: `dev-tests/gmlayout.test.mjs` (6 controlli); foto offline: `shot-table.mjs`, `shot-gm-v491.mjs`; misura dal vivo, in sola lettura: `live-banner-overflow.mjs`.

## 0.49.0 — Copertura
Decisioni dell'utente: si mette a mano, resta finché il token si muove, la mette il Master su chiunque e il giocatore sul proprio personaggio.
- **Pulsanti «Nessuna · ½ (+2) · ¾ (+5) · Totale»**.
  - Usano gli stati di dnd5e: la CA e i TS di Destrezza contano già il bonus, e una copertura sostituisce l'altra.
  - Il pulsante attivo è premuto (aria-pressed) e il lettore di schermo legge il nome intero, es. «Copertura tre quarti (+5)».
- **Schermo del Master:**
  - un gruppo «Copertura» sul combattente scelto;
  - un gruppo «Copertura del bersaglio» sotto il bersaglio del mostro, per cambiarla senza lasciare il mostro;
  - nel menu dei bersagli la CA mostra la copertura, es. «Perrin · CA 17 (½)»;
  - con copertura totale compare l'avviso «non si può bersagliare direttamente».
- **Scheda del giocatore:**
  - un gruppo «Copertura» nella scheda Vitalità, sezione Stato, solo sul proprio personaggio: quattro in fila se c'è posto, altrimenti 2×2;
  - la riga del bersaglio e l'elenco dei bersagli mostrano la copertura del bersaglio, es. «Capo degli Orchi · 30 ft · Copertura tre quarti (+5)»;
  - la copertura non si ripete tra le condizioni.
- **Si toglie da sola quando il token si muove.** Lo fa una volta sola il Master attivo; un cambio di altezza non conta.
- **Avvisi del Master:** «Perrin si è messo in Mezza copertura (+2)» quando la mette un giocatore, e «Perrin si è mosso: copertura tolta». Ogni avviso ha il suo «Ok».
- Prove: `dev-tests/cover.test.mjs` (20 controlli), `dev-tests/live-cover.mjs` (layout a 100%, 200% e telefono, in sola lettura).

## 0.48.2 — Banner del turno: stessa misura, nome a colori
Richiesta dell'utente.
- **Stessa misura** nel tuo turno e fuori turno (prima «Tocca a te!» diventava più grande): cambia solo il colore.
- **Il nome di chi è di turno** è scritto nel font dei titoli dello stile, più grande e nel colore d'accento: oro per il Master, rosa per lo Stregone, verde per il Druido e così via. Il contrasto va da 5,95:1 a 11:1 su tutti i 13 stili.
- Su schermi stretti (telefono, zoom alto) il round sta sopra e il nome sotto, in entrambi gli stati: i nomi lunghi non cambiano più l'altezza.
- Fondo pieno, senza vetro, così il testo resta leggibile qualunque cosa ci sia dietro.
- Annullata la differenza di misura della 0.48.1.

## 0.48.1 — Banner del turno più evidente
Segnalato dall'utente: su telefono il banner si notava poco.
- Fuori turno ha una striscia e l'icona nel colore dello stile, ed è alto almeno quanto un pulsante.
- Nel proprio turno ha un bordo spesso; su telefono il testo è più grande (1,3 volte) e la striscia più alta.
- Nessuna animazione.

## 0.48.0 — Banner del turno, scheda Vitalità, righe più basse
Richiesta dell'utente.
- **Banner del turno** in cima alla scheda, sempre visibile e fuori dalla parte che scorre: «Round 3 · Turno di: Orco», oppure «Round 3 · TOCCA A TE!» evidenziato.
  - I colori sono quelli dello stile scelto da ognuno: oro con lo stile del Master, l'accento della propria classe per i giocatori.
  - Il contrasto è stato verificato su tutti i 13 stili: il minimo è 7,8:1.
  - La scritta «Tocca a te!» non è più nel titolo del pannello, e anche il bordo «è il tuo turno» usa il colore dello stile.
- **«Non è il tuo turno» una volta sola**, in cima a «Il tuo turno» e agli Incantesimi: «Non è il tuo turno: ora puoi usare le Reazioni». Le righe hanno «Usa» spento senza ripetere la scritta. Gli altri motivi (es. «Azione già usata») restano sulla riga.
- **Fuori turno, le Reazioni vengono prima.** Azione e Azione bonus vanno sotto, con il titolo «nel tuo turno»: restano leggibili, senza trasparenze.
- **Righe più basse:** nome, dati e «Usa» stanno su una riga quando c'è spazio, altrimenti vanno a capo. L'etichetta «Trucchetto / Livello N» sta con gli altri dati.
- **Scheda Vitalità:** Punti ferita e Stato sono un'unica scheda, con questo ordine:
  - PF, barra e Danno/Cura;
  - tiri contro la morte, se servono;
  - Stato: condizioni, Ispirazione, Indebolimento, valori passivi;
  - Riposo breve / lungo.
  
  Sotto restano CA, Velocità, Iniziativa e Competenza.

## 0.47.0 — Scheda Combattimento riordinata
Richiesta dell'utente.
- **«Il tuo turno»** unisce «Azioni del turno» e «Cosa posso fare». Dall'alto in basso:
  - i gettoni Azione / Bonus / Reazione e la barra del movimento (toccarli filtra la lista, come prima);
  - il lungo testo di spiegazione, ora dentro un piccolo «?»;
  - la riga del bersaglio;
  - la lista delle azioni;
  - in fondo «Preparare un'azione» e «Fine turno».
- **Bersaglio:** una sola riga, «Bersaglio: Orco · 2 ft [Cambia]». La lista (nemici, poi alleati) si apre a richiesta e si chiude da sola dopo la scelta.
- **Ultimo tiro:** una riga compatta in fondo alla scheda, per esempio «Ultimo tiro: 18 Attacco · Dart → Orco ✓ colpito», con il bordo verde o rosso. Toccandola si vedono formula e tiri precedenti, e resta aperta quando arriva un tiro nuovo. Il banner del tiro appena fatto non cambia.
- **Effetti attivi** sono subito sotto «Il tuo turno» e partono aperti. «Risorse» sta sotto e parte chiusa, con l'anteprima degli usi.
- **Riposo breve / lungo** esce da Combattimento: due pulsanti sotto i Punti ferita, nella colonna di sinistra.
- **La «i» delle informazioni** è un distintivo fisso sull'angolo dell'immagine, in tutte le liste (azioni, incantesimi, risorse, oggetti, privilegi). Non si sposta più con i pallini, le etichette o la lunghezza del nome.

## 0.46.0 — Scheda del personaggio: sezioni a tendina e indice «Vai a»
Richiesta dell'utente, per scorrere meno nelle schede lunghe.
- **Tendine:** ogni sezione si apre e si chiude toccando il titolo. Il titolo è un pulsante, usabile con la tastiera e con i lettori di schermo (`aria-expanded`). Non ci sono animazioni.
- **Anteprima quando è chiusa:** sotto il titolo compare una riga che va a capo, mai tagliata, per esempio:
  - «Ultimo tiro · 18 · Attacco · Dart»;
  - le azioni rimaste e i metri di movimento;
  - le risorse con gli usi;
  - gli effetti attivi.
- **Indice «Vai a»** in cima alle schede con almeno 3 sezioni (Combattimento, Inventario, Privilegi, Profilo):
  - apre la sezione, la porta in vista e mette il fuoco sul titolo;
  - il titolo non finisce mai sotto la barra delle schede, nemmeno al 200%;
  - le sezioni chiuse hanno il bordo tratteggiato;
  - c'è anche «Chiudi tutto / Apri tutto».
- **Per dispositivo:** aperto e chiuso si ricordano solo su questo client e restano quando la scheda si aggiorna.
- **Di partenza:** in Combattimento sono aperte Azioni del turno, Cosa posso fare e Bersaglio; Ultimo tiro, Risorse, Effetti e Riposo partono chiusi. Le altre schede partono aperte.
- **Azione preparata scatenata:** la sezione «Azioni del turno» si apre da sola, anche se era chiusa, per non nascondere «Usa».

## 0.45.2 — «Lancia» e «Usa» sempre nello stesso posto
Segnalazione dell'utente.
- **Prima:** nella lista degli incantesimi «Lancia» finiva in un punto diverso in ogni riga. Ogni pulsante della riga si spingeva a destra con `margin-left: auto`, quindi con due pulsanti (Lancia + «togli dai preparati») lo spazio si divideva.
- **Ora:** solo il primo pulsante spinge a destra e gli altri gli stanno attaccati. L'icona «togli dai preparati» viene prima di «Lancia», così «Lancia» e «Usa» sono sempre in fondo a destra, nella stessa colonna in ogni riga.
- Controllato dal vivo (sola lettura) su Incantesimi e Combattimento: computer, 200% e telefono.

## 0.45.1 — Incantesimi nella lista del combattimento; «Prepara» sugli incantesimi corretto
Segnalazione dell'utente.
- **Guasto:** «Prepara» su un incantesimo senza concentrazione (es. Dardo incantato) spendeva lo slot e poi si fermava, senza dire niente. dnd5e rifiuta la concentrazione su incantesimi che non la prevedono, e l'errore arrivava dopo il consumo dello slot.
- **Correzione:**
  - lo slot lo spende dnd5e, con la sua finestra;
  - la concentrazione «trattenuta» la crea il modulo (con dnd5e se l'incantesimo la prevede);
  - se qualcosa va storto, compare un avviso.
- **Il riquadro si vede:** dopo «Prepara» dalla scheda Incantesimi, la scheda torna su Combattimento, dove c'è il riquadro «Azione preparata».
- **Incantesimi nella lista «Cosa posso fare» del combattimento**, divisi per Azione / Azione bonus / Reazione, con l'etichetta «Trucchetto» o «Livello N». Ci sono solo quelli utilizzabili (trucchetti, preparati, sempre pronti) e lì si possono anche preparare.
- **Prova:** la prova automatica ora simula il rifiuto di dnd5e, quindi un guasto come questo verrebbe preso.

## 0.45.0 — Incantesimi preparati, regola completa (azioni preparate, passo 3)
- **Preparare un incantesimo** da 1 Azione: nella scheda «Incantesimi» (giocatore) o nella colonna del mostro (Master) compare «Prepara». L'incantesimo si lancia subito, trattenuto:
  - dnd5e chiede lo slot e spende slot e risorse;
  - comincia la concentrazione: quella che c'era finisce;
  - nessun tiro e nessun messaggio;
  - si spende l'Azione.
- **Scatena:** usa la Reazione. Non spende un altro slot, resta al livello scelto e non mostra la finestra. La concentrazione trattenuta finisce; se l'incantesimo richiede concentrazione, parte quella sua.
- **Si perde (lo slot resta speso):**
  - se la concentrazione si rompe, con l'avviso «si dissolve»;
  - all'inizio del turno di chi l'ha preparato;
  - con «Annulla».
- **Il Master** vede negli Avvisi «(slot di livello 2, in concentrazione)». La scheda mostra «Slot di livello 2 già speso · mantieni la concentrazione».
- **Sicurezza:** il Master segna l'incantesimo preparato solo se la concentrazione trattenuta esiste davvero sul personaggio.

## 0.44.0 — Azioni preparate dalla scheda del giocatore (passo 2)
- **Scheda, «Azioni del turno»:** nel proprio turno, con l'Azione ancora libera, c'è «Preparare un'azione». Si sceglie l'azione con «Prepara»: la lista mostra solo le Azioni. Spende l'Azione e lo segna nel registro.
- **Con un'azione preparata:** riquadro «Azione preparata: Dardo» con «Scatena» (usa la Reazione; spento, con il motivo, se è già usata) e «Annulla».
- **Scatenata:** «Usa: Dardo» compare subito nel riquadro. Si può usare fuori turno e conta come **Reazione**, non come Azione; poi l'azione preparata sparisce. Ci sono anche «Non ora» e «Annulla».
- **Il Master:** vede le azioni preparate dei giocatori negli Avvisi e può scatenarle. Per un personaggio l'avviso dice che tira il giocatore dalla sua scheda; con i dadi veri c'è «Segna soltanto», che usa la Reazione.
- **Sicurezza:** il giocatore chiede e il Master attivo esegue, solo se il personaggio è di chi chiede. Senza un Master collegato, la scheda avvisa che non è stato fatto.
- **Ultimi tiri del Master:** si vedono al massimo gli ultimi 12 tiri; lo storico completo resta nella chat.

## 0.43.4 — Ultimi tiri: una lista, attacco + danni, esito chiaro
Richiesta dell'utente.
- **Una sola lista**, non più a due a due. In alto c'è l'ultimo tiro fatto, leggermente evidenziato.
- **Attacco + danni insieme:** se dopo un attacco la stessa creatura tira i danni (o le cure) con lo stesso oggetto, la riga diventa «Attacco + Danno · Dart», con i danni accanto (es. «6 Perforante»).
- **Esito scritto, con icona e colore** (non solo colore):
  - attacchi: «✓ colpito» / «✗ mancato», contro la CA del bersaglio; il critico colpisce sempre e l'1 naturale manca sempre;
  - tiri salvezza e prove con la CD nel tiro: «contro CD 13» e «✓ riuscito» / «✗ fallito»;
  - TS salvato con la resistenza leggendaria: «riuscito (resistenza leggendaria)»;
  - se la CD non è nota, nessun esito inventato.
- Il bordo sinistro della riga è verde (riuscito) o rosso (fallito).
- **Contrasto:** il numero dell'«1 naturale» ha un rosso più scuro (era 3,9:1, ora sopra 4,5:1).
- La scheda del giocatore («Ultimo tiro») non cambia.

## 0.43.3 — Stessa disposizione per giocatori e mostri
Richiesta dell'utente: nello schermo del Master, scegliendo un giocatore o un mostro, la disposizione era diversa.
- Ora è identica per tutti:
  - **a sinistra:** nome e CA, comandi del token, PF, condizioni e durate, registro del turno, ultimi tiri;
  - **a destra:** per i mostri «Cosa posso fare», per i giocatori **«Azioni del turno»** (gettoni, movimento, «Correggi») con le **statistiche utili** (passive, tiri salvezza, CD, risorse, ispirazione, indebolimento).
- Spariscono i vuoti e gli «Ultimi tiri» su tre colonne che c'erano prima nella scheda del giocatore.
- Lo schermo stretto o ingrandito segue le stesse regole per entrambi.

## 0.43.2 — «Tira» direttamente nell'avviso
Segnalazione dell'utente: non si trovava «Tira» dopo «Scatena».
- Dopo **Scatena**, l'avviso stesso mostra:
  - **Tira**, **Segna soltanto** e **Non ora**, accanto ad **Annulla**;
  - il bersaglio scelto, con l'indicazione che si cambia nella colonna del mostro.
  - Il focus va su «Tira».
- Non serve più cercare il pulsante dentro la riga del kit, che appariva sbiadita perché l'Azione del mostro era già spesa.
- Le azioni preparate stanno in cima alla fascia Avvisi, perché si usano durante il turno degli altri.
- Il bersaglio mostrato nell'avviso è quello calcolato per il mostro che scatena.

## 0.43.1 — «Scatena» che si vede, «Lascia» diventa «Annulla»
Segnalazione dell'utente: «Scatena» non sembrava funzionare.
- **Scatena** porta subito la vista sulla riga dell'azione preparata, aperta nella colonna del mostro, con il focus su «Tira».
  - L'avviso cambia in «Scatenata: scegli il bersaglio e premi «Tira» nella sua riga (usa la Reazione)».
  - Prima la riga si apriva fuori vista, e sembrava che non succedesse nulla.
- **Bersaglio giusto:** scatenando, il bersaglio si ricalcola per il mostro che scatena (il nemico visibile più vicino), invece di restare quello scelto per l'ultima creatura guardata.
- **«Lascia» si chiama «Annulla»**, come richiesto. Il pulsante del riquadro di scatto che rimanda a dopo si chiama **«Non ora»**, per non avere due «Annulla» diversi.
- Controllo dal vivo del Doppelganger (solo in memoria, nessun tiro): `dev-tests/live-ready.mjs`.

## 0.43.0 — Azioni preparate dei mostri
Fase «Azioni preparate», passo 1 di 3 (schermo del Master).
- **«Preparare»** (tra le azioni comuni del kit) non spende più l'Azione da solo.
  - Chiede quale azione tenere pronta: le azioni preparabili si illuminano, si apre la riga e si preme **Prepara**.
  - L'Azione viene spesa, e il registro del turno scrive «Preparare: Ascia».
  - Non si scrive nessun innesco: si ricorda solo quale azione è pronta.
- **Negli Avvisi:** «Orco ha un'azione preparata: Ascia. «Scatena» usa la sua Reazione.», con **Scatena** e **Lascia**.
  - Se la Reazione è già stata usata, «Scatena» è spento e l'avviso lo dice.
- **Scatena:** apre l'azione preparata nel kit di quel mostro, evidenziata. Tirarla o segnarla spende la **Reazione**, non un'altra Azione. Dopo, l'azione preparata sparisce.
- **Scadenza:** all'inizio del turno successivo di chi l'ha preparata, l'azione non usata scade, con un messaggio.
- Gli incantesimi preparati arriveranno nel passo 3 (slot subito e concentrazione).
- Prove: `dev-tests/ready.test.mjs`.

## 0.42.1 — Correzioni dal giro del Doppelganger
- **Avvisi richiudibili.**
  - Toccando «Avvisi 3» la fascia si piega in una riga: 23 px, oppure 49 px con lo zoom al 200%.
  - Resta piegata anche quando lo schermo si ridisegna, e si riapre da sola quando arriva un avviso nuovo.
  - Il titolo si raggiunge da tastiera e ha il contorno del focus.
- **Fascia più bassa:** l'elenco degli avvisi scorre oltre `min(22vh, 12em)`, così con lo schermo basso e il testo ingrandito non copre l'ordine di iniziativa e il kit.
- **«Scaduto»:** l'icona dell'effetto sta nella riga e non va più a capo da sola sopra il testo.
- Controllo dal vivo del Doppelganger (sola lettura): `dev-tests/live-durations.mjs`.

## 0.42.0 — Durate degli effetti e Avvisi del Master
Fase «Durate e ricariche», passo 3 di 3.
- **Avvisi: una sola fascia per tutte le notifiche** in cima alla colonna del combattimento, con il numero di avvisi aperti.
  - Ci vanno le resistenze leggendarie, gli effetti scaduti e l'esito della ricarica del turno (prima stava dentro «Cosa posso fare»).
  - Le domande future (tiri salvezza, reazioni) useranno la stessa fascia.
  - Con molti avvisi la fascia scorre da sola e non spinge giù il resto.
- **Durate nella scheda del combattente:** sotto le condizioni, ogni effetto con durata mostra quanto manca (es. «Benedizione ⌛ 1 round»). Quelli all'ultimo round sono in ambra.
- **Effetto scaduto:** Foundry lo marca come scaduto e lo spegne, senza toglierlo. Negli Avvisi compare «Scaduto: Avvelenato su Perrin. Toglierlo?».
  - **Togli** lo cancella, insieme alla condizione che porta.
  - **Tieni** lo lascia attivo senza più durata: si toglie a mano.
  - Funziona anche fuori dal combattimento, per i personaggi dei giocatori. Solo il Master vede la domanda.
- Prove: `dev-tests/durations.test.mjs`.

## 0.41.0 — Resistenze leggendarie
Fase «Durate e ricariche», passo 2 di 3.
- **Domanda sul tiro salvezza fallito.** Quando un mostro del combattimento con resistenze leggendarie fallisce un TS, in cima alla colonna del combattimento compare: «Adult Black Dragon · TS COS 9 contro CD 15 → fallito. Usare una resistenza leggendaria?» con **Usa resistenza** e **No**.
  - «Usa» usa la funzione di dnd5e (`system.resistSave`): una resistenza in meno e il tiro diventa riuscito anche in chat.
  - «No» toglie la domanda per quel tiro, senza spendere nulla.
  - Se la CD non è nota, la domanda lo dice («se ha fallito»).
  - Solo il Master la vede; i mostri senza resistenze (o che le hanno finite) non fanno domande.
- **Contatore** nella colonna «Cosa posso fare»: «Resistenze leggendarie ◆◆◇ 2/3», con **Usata** (dado vero al tavolo) e il pulsante per rimetterne una.
- Prove: `dev-tests/legres.test.mjs`.

## 0.40.0 — Ricarica 5–6 dei mostri
Fase «Durate e ricariche», passo 1 di 3.
- **Tiro a inizio turno.**
  - Quando tocca a un mostro, il Master attivo tira in segreto (solo ai Master) la ricarica di ogni capacità già usata, con il tiro di dnd5e (`uses.rollRecharge`: 1d6 contro il numero della ricarica; se riesce, gli usi tornano).
  - Se nel mondo è attiva la «Ricarica automatica» di dnd5e, il modulo non tira una seconda volta.
- **Nello schermo del Master.**
  - Ogni capacità con ricarica dice «⟳ 5–6 · pronta» (verde) oppure «in ricarica» (ambra).
  - In cima alla colonna «Cosa posso fare» c'è l'esito del turno, es. «Acid Breath · 3 → non ancora».
- **A mano.** Aprendo una capacità in ricarica:
  - **Tira ricarica**, per tirare adesso;
  - **Ricaricata**, per il dado vero al tavolo: rimette gli usi senza tirare.
- **Anche i tiri di dnd5e** (pulsante sulla scheda o ricarica automatica del sistema) compaiono nell'esito (`dnd5e.postRollRecharge`).
- Nuova impostazione del mondo «Ricarica dei mostri (5–6)»: «Automatica a inizio turno» (di serie) o «Solo a mano».
- Prove: `dev-tests/recharge.test.mjs`. Controlli del Doppelganger dal vivo: `dev-tests/live-gm-flows.mjs`.

## 0.39.2 — Schermo del Master stretto o ingrandito: il layout si adatta davvero
Trovato dal nuovo giro del Doppelganger.
- **Le regole «poco spazio» del combattimento non scattavano.** La griglia del combattimento non aveva un contenitore sopra di sé, e un elemento non può interrogare sé stesso con `@container`. Ora la colonna del combattimento misura la larghezza.
  - A 1280 px con zoom 200% la scheda di un PG non è più divisa in due colonne strettissime, con il nome che spariva.
- **Menu «Correggi»:** se aprendolo uscirebbe dalla colonna (es. a 1200 px), si sposta verso l'interno.
- **Finestra molto stretta (≤ 38em):**
  - i turni vanno a capo invece di nascondersi a destra della striscia;
  - i comandi della testata («Fine combattimento») vanno a capo invece di uscire dal bordo.
- Doppelganger: il rilevatore non si blocca più sugli elementi SVG.

## 0.39.1 — Bersaglio del mostro che resta, elevazione giusta, comandi del token uguali
- **Bersaglio del mostro.**
  - Scegliendo un bersaglio dalla tendina (es. il drago) e poi un'azione, tornava il bersaglio precedente (Perrin).
  - Causa: la tendina aveva `data-action`, che in ApplicationV2 scatta al **clic**, cioè prima della scelta. Il valore nuovo non veniva mai letto.
  - Ora lo schermo ascolta `change` e ridisegna, con avviso «alleato» e distanza aggiornati.
- **Elevazione.**
  - Con la freccia su lo schermo mostrava 0,38 invece di 1.
  - Causa: durante l'animazione del token Foundry scrive nel documento i valori intermedi (`Token#animateFrame`), e il ridisegno li leggeva.
  - Ora si legge il valore salvato (`_source.elevation`), relativo alla base del livello come fa la mappa (v14 `canvas.level.elevation.base`), con l'unità della scena.
- **Comandi del token nella scheda di un PG.** Visibile, Bersaglio, Elevazione… erano più alti che nei mostri, perché si stiravano all'altezza del blocco accanto. Ora hanno la stessa misura, e anche «Statistiche utili» non si stira più.
- Prove: nuovi casi in `dev-tests/combat.test.mjs`.

## 0.39.0 — Rapporto del Doppelganger corretto, griglia del Tavolo regolabile
Correzioni scelte dal rapporto del Doppelganger (tutte le soluzioni consigliate).
- **Griglia sul Tavolo regolabile** (segnalazione dal tavolo).
  - Prima il Tavolo forzava la griglia ad almeno l'85% di opacità e 3 px, qualunque cosa dicesse la scena.
  - Ora in Schermo del Master → Tavolo → Atmosfera c'è «Griglia sul Tavolo»: **Marcata** (opacità 10–100% e spessore 1/2/3/5 px) oppure **Come la scena**.
  - Il Tavolo si aggiorna subito (impostazione del mondo `tableGrid` con `onChange`).
- **Giocatore, telefono (P1, P2, P4).**
  - Con l'ingrandimento la struttura si ferma al 125%; il resto ingrandisce solo i testi (fino a ×1,4, `--fvee-boost`). Al 200% il nome non va più una lettera per riga.
  - Intestazione stretta: ritratto in alto, nome a tutta larghezza.
  - Barra in basso: solo icone, il nome si legge sotto la sezione aperta (resta per i lettori di schermo).
  - Nel titolo della finestra solo il nome del personaggio.
- **Giocatore, computer (P3).** Le schede della scheda vanno a capo invece di uscire dal bordo.
- **Schermo del Master (G1–G5).**
  - Con poco spazio (finestra stretta o ingrandimento alto, soglie in em) l'ordine dei turni diventa una striscia in alto e sotto restano scheda e azioni; scorre tutto insieme.
  - Le righe delle azioni del mostro, il bersaglio e il menu «Correggi» non sbordano più.
  - Nomi interi nell'ordine dei turni e nella scheda del combattente (fino a due righe).
  - Pulsanti di almeno ~35 px (elevazione, mini-pulsanti, Annulla, occhio delle zone).
  - Pulsanti dei PF e azioni comuni sempre leggibili; senza quantità il campo si illumina con «Scrivi quanto».
  - Tavolo: campi dentro le loro schede, etichette «Si vede sul tavolo» non tagliate, cursori con barra larga e pallino grande.
- **Danni automatici (L1, L2, L3).**
  - «Danni applicati» compare solo quando il Master conferma (risposta `fvee.applyDamageDone`, attesa massima 5 s).
  - Altrimenti compare «Danni NON applicati» con il motivo (nessun Master, bersaglio fuori dal combattimento…).
  - Con più bersagli, prima del tiro (`dnd5e.preRollAttackV2`) un avviso chiede di sceglierne uno.
  - «Mancato» resta scritto nel pannello Ultimo tiro della scheda.
- Prove: nuovi casi in `dev-tests/autodmg.test.mjs`. Nuovi controlli del Doppelganger: `doppel-detect.js`, `doppel-gm.mjs`, `doppel-player.mjs`, `doppel-player-scale.mjs`, `doppel-live-gm.mjs`.

## 0.38.0 — Danni applicati da soli, interruttori del Tavolo chiari
- **Danni applicati automaticamente.**
  - Dopo «Attacco e danni insieme», se c'è un solo bersaglio il danno si applica da solo, con tipi, resistenze e immunità di dnd5e (`dnd5e.dice.aggregateDamageRolls` + `Actor5e#applyDamage`, come la carta in chat).
  - Il giocatore non può cambiare i PF di un mostro: la richiesta va al **Master attivo** sul canale del modulo (`fvee.applyDamage`).
  - Il Master controlla che chi chiede possieda l'attaccante, che il bersaglio sia nel combattimento e che i danni siano numeri sensati.
  - Il danno resta collegato all'uso (`originatingMessage`), quindi «Annulla» ridà i PF.
  - Senza bersaglio, un avviso.
- **Banner e ordine di iniziativa sul tavolo.** Con il CSS rotto (fino alla 0.37.0) gli interruttori accesi e spenti sembravano uguali: toccandoli per «accenderli» si spegnevano.
  - Ora dicono chiaramente «Si vede sul tavolo» oppure «Nascosto», con un occhio.
  - Una riga spiega che compaiono solo a combattimento iniziato.
  - A ogni tocco il Tavolo si ridisegna subito (`TableSocket "hud"`).
- Prove: nuovi casi in `dev-tests/autodmg.test.mjs`.

## 0.37.0 — Attacco e danni insieme, Tavolo leggibile, Ultimi tiri senza barre
- **Attacco e danni insieme** (telefono: la chat non si vede).
  - Dopo il tiro per colpire, se colpisce (o non c'è un bersaglio con CA nota), i danni si tirano subito, doppi se critico. Se manca, o con un 1 naturale, niente danni e un avviso.
  - I danni restano collegati all'uso (`originatingMessage`), quindi «Annulla» funziona.
  - Il kit del mostro non è toccato.
  - È una preferenza per giocatore, attiva di base: «Attacco e danni insieme» (`scope: "client"`).
  - API: `dnd5e.postUseActivity`, `dnd5e.rollAttackV2`, `AttackActivity#rollDamage`.
- **Sezione Tavolo: pulsanti invisibili.** Un commento CSS spezzato, presente dalla v0.26.0, faceva scartare la regola che dà il colore (`--tb`). «Svela: clicca sulla mappa» era testo scuro su fondo scuro, e le scelte attive («Scala fissa», il raggio scelto) sembravano spente. Corretto; nessun altro file CSS ha errori simili.
- **Svela e nascondi zone:**
  - tre passi brevi nella scheda (dimensione e muri → «Svela» e clic sulla mappa → l'occhio sbarrato la rinasconde);
  - il titolo «Zone svelate» sopra i gettoni;
  - un testo quando non ce ne sono.
- **Ultimi tiri nello schermo del Master:** sono passati dalla colonna stretta dei turni (righe tagliate, barre in due direzioni) alla colonna centrale. Ora sono schede su due colonne (una ad alto ingrandimento), con il testo che va a capo e nessuna barra interna.
- **Scheda al telefono, oggetti:**
  - il nome occupa tutta la riga e le etichette vanno sotto: prima il nome si schiacciava su tre righe;
  - la quantità è un'etichetta ben leggibile «×5» (rossa a 0), letta anche dai lettori di schermo;
  - sparisce l'etichetta «—» di chi non costa azioni.
- Banco visivo offline: `dev-tests/static-gm.mjs`, `shot-table.mjs`, `shot-combat.mjs` (modelli e CSS veri, foto con WebKit). Prove: `dev-tests/autodmg.test.mjs`.

## 0.36.1 — Correzioni: schermo bloccato dopo «Svela», dardi e sagome con «Annulla»
- **Schermo del Master morto dopo «Svela: clicca sulla mappa»:** `show()` mette la classe `is-open` un fotogramma dopo (per l'animazione). Intanto la nuova zona faceva ridisegnare lo schermo, e `_onRender` lo vedeva chiuso e rimetteva `inert`. Ora lo stato aperto/chiuso è un valore vero (`shown`), non la classe. Valeva anche per «Piazza l'area».
- **Dardi, frecce, armi da lancio:** dnd5e li scala al **tiro per colpire**, non nell'uso (`AttackActivity#rollAttack`). «Annulla» ora legge gli attacchi nati da quell'uso (`flags.dnd5e.roll.ammunition` / `attackMode: thrown…`) e ridà 1 per attacco. Se l'ultima munizione era sparita, la ricrea da `roll.ammunitionData`. Le armi che ritornano da sole (`ret`) restano come sono.
- **Sagome d'area:** in Foundry v14 la «sagoma» è una **Regione** (`flags.core.MeasuredTemplate`, stesso id). Annulla ora cancella la Regione, e «Piazza l'area» trova chi è dentro con `RegionDocument#polygonTree.testPoint`. Anche le sagome piazzate dai giocatori con il flusso di dnd5e (`createRegion` con `flags.dnd5e.item`) si collegano all'azione e spariscono con «Annulla».
- Nel registro, sotto la voce, si legge anche «+1 Dardo» e «sagoma d'area».
- Prove: nuovi casi in `dev-tests/undo.test.mjs`.

## 0.36.0 — Annulla preciso, aree, vantaggio, ultimo tiro sul telefono
- **Annulla, corretto:** il danno si collega all'azione che l'ha causato, non più «all'ultima registrata». Prima due colpi diversi finivano sommati sulla voce sbagliata. L'origine viene dal messaggio del danno (`dnd5e.preApplyDamage`: `originatingMessage` / `origin` → `flags.dnd5e.originatingMessage` → voce), oppure dalla voce del kit (`fveeEntry`). Il danno messo a mano con i pulsanti dello schermo non si collega a nessuna azione.
- **Annulla toglie anche la sagoma d'area** piazzata per quell'azione.
- **Concentrazione:**
  - «Termina concentrazione» non faceva nulla: nello schermo c'erano due funzioni `concEnd` e vinceva la vecchia. In più, per i mostri dnd5e non vede le concentrazioni (limite 0).
  - Ora si eliminano tutti gli effetti con quello stato. Vale anche per la ✕ sulle condizioni, per esempio «In concentrazione» e «Concentrating».
- **Attacchi ad area** dal kit del mostro:
  - «Piazza l'area sulla mappa»: lo schermo si abbassa, la sagoma di dnd5e (`AbilityTemplate#drawPreview`) prende chi c'è dentro con `MeasuredTemplate#testPoint`, poi lo schermo torna su.
  - In alternativa si toccano i nomi a mano.
  - Per ognuno: Intero, Metà o Niente.
- **Vantaggio e svantaggio** sugli attacchi tirati dallo schermo: «Svantaggio · Tira · Vantaggio».
- **Bersaglio alleato:** si può colpire (le regole lo permettono), ma un avviso lo dice chiaramente, sia nello schermo sia sulla scheda del giocatore.
- **Scheda del giocatore, «Ultimo tiro»:**
  - risultato grande, con l'esito scritto (colpito/mancato, critico, 1 naturale), annunciato ai lettori di schermo;
  - sotto, i due tiri precedenti;
  - si aggiorna quando arriva o sparisce un tiro.
- Prove: `dev-tests/area.test.mjs`, più nuovi casi in `undo` e `feed`. Il Doppelganger ha controllato prima della consegna (vedi AGENTS.md).

## 0.35.0 — «Annulla» rimette a posto anche gli altri
- **PF degli altri token:** il danno (o la cura) che segue un'azione si collega a quell'azione; «Annulla» ridà i PF tolti, o toglie quelli dati. dnd5e lo segnala con gli hook `dnd5e.damageActor` / `dnd5e.healActor`. Il Master attivo lo collega all'ultima azione registrata nel combattimento (anche la reazione di un altro), entro 3 minuti.
- **Effetti applicati:** quelli nati dall'oggetto usato (`origin`), per esempio Benedizione sui bersagli o la concentrazione di chi lancia, si tolgono. La concentrazione nasce prima del messaggio d'uso: viene presa lo stesso.
- **Oggetti consumati fino a sparire** (ultima pozione, ultima freccia): tornano uguali, come fa il rimborso di dnd5e (`deltas.deleted`). Gli oggetti creati dall'uso si tolgono.
- **Tiri in chat:** oltre al messaggio d'uso, spariscono anche i tiri di attacco e danno nati da quell'uso (`flags.dnd5e.originatingMessage`).
- Nelle «Ultime azioni del turno» si legge cosa verrà rimesso a posto, es. «−12 PF a Drago · Marchio su Drago». Il pulsante lo spiega.
- Durante l'annullamento il ripristino non viene registrato di nuovo, e non chiede un tiro di concentrazione.
- Prove: `dev-tests/undo.test.mjs`.

## 0.34.0 — Bersaglio dalla scheda, Ultimi tiri nello schermo, scheda del telefono sempre aggiornata
- **La scheda si aggiorna da sola anche sul telefono.** Prima, se la scheda aperta era quella registrata in «Configura scheda» (`AccessibleActorSheet`, la solita sul telefono), oggetti, risorse e combattimento non la ridisegnavano: si aggiornava solo la finestra separata. Ora si aggiornano tutte e due. Verificato dal vivo: prima 0 ridisegni, ora 1 per ogni modifica.
- **Bersaglio nella scheda del giocatore** (tab Combattimento, durante il combattimento):
  - gruppi «Nemici che vedi», «Nemici che non vedi» (invisibile: svantaggio; fuori vista: c'è un muro in mezzo), «Alleati e altri»;
  - righe grandi da toccare, con distanza; un tocco sceglie il bersaglio di Foundry (lo usano i tiri di dnd5e), di nuovo lo toglie;
  - per il giocatore niente token nascosti dal Master e niente CA dei nemici.
  - Stesse regole dello schermo del Master, ora in comune (`scripts/rules/targets.js`).
- **Ultimi tiri nello schermo del Master** (colonna di sinistra, sotto l'iniziativa), perché lo schermo copre la chat:
  - chi ha tirato (pallino del colore del giocatore), cosa (attacco, danno, TS…, con l'oggetto) e il totale;
  - contro chi e se ha **colpito o mancato** la CA; critici in verde, 1 naturali in rosso; tipo di danno;
  - anche i tiri nascosti o privati (con l'occhio barrato). Si aggiorna a ogni tiro.
  - Verificato dal vivo sui tiri veri di `ee-lab`: «Perrin · Attacco · Dart = 21 → Adult Black Dragon colpito».
- Prove: `dev-tests/feed.test.mjs`, `dev-tests/live-refresh.mjs`.

## 0.33.0 — Tiro salvezza di concentrazione in vista, con la CD
- Quando chi si concentra subisce danno, dnd5e calcola la CD (metà del danno, minimo 10, massimo 30 con le regole 2024) e manda una richiesta privata in chat, facile da perdere. Ora la stessa richiesta compare anche:
  - nella **scheda del giocatore** (in cima a Combattimento),
  - nello **schermo del Master** (sopra i Punti ferita del combattente scelto),
  - come riquadro: «Concentrazione su *Benedizione* · Tiro salvezza di concentrazione: CD 12 — **Tira**». Più danni = più TS in coda («+1 da fare dopo»).
- **Tira** usa la CD giusta (`Actor5e#rollConcentration({target})`). Riuscito: il riquadro torna normale. Fallito: «Tiro fallito (8 / CD 15)» con **Termina concentrazione** (`Actor5e#endConcentration`, che dnd5e da solo non fa) o **Tienila** (eccezioni decise dal Master).
- Il riquadro viola «Concentrazione su…» resta visibile finché ci si concentra.
- Il Master attivo annota la CD leggendo la richiesta di dnd5e (`data-action="concentration" data-dc`); chi tira aggiorna l'esito (hook `dnd5e.rollConcentrationV2`). Nuovo file `scripts/rules/concentration.js`.
- Prove: `dev-tests/conc.test.mjs`.

## 0.32.0 — Movimento quasi finito: il token avanza fin dove può e si ferma
- **Non più «tutto o niente».** Se lo spostamento chiesto costa più del movimento rimasto, il token avanza **lungo lo stesso percorso** finché ha movimento e si ferma lì; un avviso lo dice («avanza ancora di 5 ft e si ferma lì»). A movimento zero resta fermo.
  - Foundry non lascia accorciare uno spostamento in corso (`preMoveToken` modifica solo `autoRotate` e `showRuler`): il modulo lo rifiuta e ne fa partire subito uno accorciato (`TokenDocument#move`). Il punto d'arrivo si calcola con `TokenDocument#measureMovementPath`, agganciato alla casella se la scena ha la griglia, e non supera mai il movimento rimasto.
  - Verificato dal vivo in `ee-lab`, in sola lettura, con il vero calcolo di Foundry: con 3, 7,5 e 12 rimasti il tratto costa esattamente 3, 7,5 e 12.
- **Annulla spostamento riporta indietro il token.** Prima usa la cronologia di Foundry (`revertRecordedMovement`). Se quella non c'è più, il token torna comunque alla partenza ricordata dal modulo e riprende il movimento.
- Prove: `dev-tests/move.test.mjs` (tratto accorciato a 5 ft, ritorno di riserva); `dev-tests/live-move.mjs`.

## 0.31.0 — Movimento finito = token fermo; Annulla spostamento; menu «Correggi» chiaro; altezza pulita
- **Movimento finito, il token si ferma.** In combattimento, il token di turno non può fare uno spostamento che costa più del movimento rimasto (hook `preMoveToken`). L'avviso dice quanto resta e quanto costerebbe.
  - Vale anche per il Master. Per superarlo apposta (spinte, eccezioni) c'è «Movimento senza vincoli» di Foundry.
  - Non si bloccano annullamenti, incolla, teletrasporti e pedine fisiche (quelle si segnano a mano).
- **Annulla spostamento** (schermo del Master e scheda del giocatore, nel proprio turno): il token torna dov'era prima dell'ultimo spostamento (`TokenDocument#revertRecordedMovement`) e riprende quei piedi. Anche Ctrl+Z di Foundry ora restituisce il movimento: prima l'annullamento veniva scartato perché Foundry lo segnala come «displace».
  - Ogni spostamento è ricordato con il suo id di Foundry; un trascinamento arrivato a pezzi conta come uno.
- **«…» diventa «Correggi»** con due parti spiegate:
  - «Azioni in più in questo turno»: quando usarlo (Azione impetuosa, Velocità…), con il numero tra − e +;
  - «Ricomincia il turno»: per gli errori, rende di nuovo disponibili azioni e movimento.
- **Altezza:** niente più «10.7517999999999974 ft». Il numero è arrotondato e ogni clic si aggancia alla casella (da 10,75: su → 15, giù → 10), sia nello schermo sia nel menu del token.
- Prove: `dev-tests/move.test.mjs`; foto `shots/dragon-adjust.png`.

## 0.30.0 — Termina il turno dalla scheda; la pagina non salta; elevazione giusta anche senza griglia
- **«Termina il turno»** nella scheda del personaggio, sotto le Azioni del turno, solo quando tocca a te. Primo tocco: «Tocca di nuovo per confermare» (4 secondi); secondo tocco: turno passato (`Combat#nextTurn`, lo stesso «End Turn» del tracker di Foundry). Così un tocco per sbaglio sul telefono non passa il turno.
- **La pagina non torna in cima** quando tocchi un filtro o un gettone, o quando la scheda si aggiorna (turni, azioni segnate): Foundry conserva lo scorrimento (`scrollable` nelle PARTS).
- **Elevazione nello schermo del Master:** la scena di prova è *senza griglia* (distanza 1, nessuna unità), quindi un clic alzava di 1. Ora:
  - con la griglia si usa la sua casella;
  - senza griglia si usa la casella standard di D&D, 5 ft (1,5 m se la scena è in metri).
  - Stessa regola nel menu del token (`scripts/rules/grid-step.js`). L'unità mostrata è «ft» se la scena non ne ha.
- **Movimento senza griglia:** niente più «24.08/25 ft», ora i numeri sono tondi (un decimale in metri).
- Prove: `dev-tests/turn.test.mjs`. Verificato dal vivo sul telefono (WebKit) come Giocatore Test: scorrimento 804 → 804 px dopo il filtro, pulsante alto 58 px, «24/25 ft».

## 0.29.0 — Elevazione: un clic = una casella
- **Menu del token** (tasto destro o doppio clic): accanto al campo Elevazione ci sono «▼» e «▲», grandi come gli altri pulsanti. Ogni clic sposta il token di **una casella della scena**: 5 ft con la griglia in piedi, 1,5 m con la griglia in metri. Il nome mostra l'unità, es. «Elevazione (m)».
  - Le frecce scrivono «+5» / «-5» nel campo di Foundry e lo inviano: passa dal movimento di Foundry (`_onSubmitElevation` → `TokenDocument#move`), con muri e livelli. Il campo si può ancora scrivere a mano.
  - Valgono anche per i giocatori sui propri token e per le pedine fisiche.
- **Schermo del Master** (riga sotto il nome del combattente): la casella si misura sulla scena **del token**, non su quella che stai guardando. Il pulsante dice di quanto sposta, es. «Più in alto (5 ft)».
- Prove: `hud.test.mjs` (scena in metri: +1.5 / -1.5) e `combat.test.mjs` (due clic = 3 m).

## 0.28.0 — Azioni finite = niente più azioni; più azioni per turno; filtro dai gettoni
- **Azioni finite, «Usa» spento.** Durante il combattimento, se l'Azione (o l'Azione bonus, o la Reazione) è già usata, nella scheda il pulsante «Usa» / «Lancia» si spegne e scrive il motivo («Azione già usata in questo turno»). Fuori dal proprio turno si spengono Azione e Azione bonus; la Reazione resta.
  - Vale anche dalle altre schede e dalle macro: l'hook `dnd5e.preUseActivity` ferma l'uso per i giocatori, con un avviso.
  - Il Master non viene mai bloccato: può sempre forzare.
- **Più azioni nello stesso turno.** Il gettone mostra quante ne restano, es. «Azione 1/2». Usare *Azione impetuosa* aggiunge da sola un'Azione in questo turno; per altri casi (Velocità…) il Master usa «+1» nel menu «…» dello schermo.
- **Filtro dai gettoni.** Nella scheda, toccare Azione / Azione bonus / Reazione mostra in «Cosa posso fare» solo quelle; di nuovo (o «Mostra tutto») torna tutto. Se non ce ne sono lo dice, es. per la Reazione ricorda l'Attacco di opportunità. Fuori dal combattimento ci sono gli stessi filtri come pulsanti sopra la lista.
- **Telefono:** il riquadro Iniziativa è grande come Classe Armatura e Velocità (in Safari il pulsante interno non riempiva il riquadro).
- Prove: `dev-tests/block.test.mjs`. Verificato dal vivo a misura di telefono in WebKit come Giocatore Test (`dev-tests/live-phone.mjs`).

## 0.27.1 — Correzione: finestra del tiro schiacciata in Safari
- In **Safari** (Mac e iPad) le finestre di dnd5e per il tiro e per l'uso di una capacità potevano schiacciarsi sul titolo: si vedevano solo il nome e i tre pulsanti, sovrapposti. La causa è che Safari calcolava a zero l'altezza del contenuto, una colonna che può scorrere.
  - Il contenuto ora misura la sua altezza vera.
  - Rete di sicurezza: se la finestra risulta comunque più bassa del contenuto, si allunga da sola e torna in cima.
  - La correzione vale sempre, anche con la «Finestra del tiro grande e semplice» spenta.
- Verificata dal vivo in `ee-lab` con il motore di Safari (WebKit), anche schiacciando la finestra apposta: torna intera. Script: `dev-tests/live-webkit.mjs`.

## 0.27.0 — Incantesimi e privilegi si aggiungono dalla scheda accessibile
- **«Aggiungi incantesimo»** nella sezione Incantesimi: ricerca nei compendi e nel mondo, filtro per livello (Trucchetti, 1°…9°) e «Solo la lista della mia classe». Gli incantesimi della tua classe hanno l'etichetta e compaiono per primi; quelli già presenti sono segnati. dnd5e li collega da solo alla classe giusta, come quando si trascinano sulla scheda standard.
- La sezione **Incantesimi** compare sempre per chi possiede il personaggio, anche quando non ne ha ancora nessuno. Prima non c'era proprio, quindi il primo incantesimo non si poteva aggiungere.
- **Preparare:** «Prepara» sugli incantesimi non preparati (ora visibili anche al livello Essenziale) e un pulsante per togliere la preparazione su quelli preparati. In alto il contatore «Mago: preparati 2/5».
- **«Aggiungi privilegio o talento»** nella sezione Privilegi, sempre presente per chi possiede il personaggio.
- Funziona per il giocatore sul suo personaggio e per il Master su qualunque personaggio.
- Prova offline: `dev-tests/sheet-add.test.mjs`.

## 0.26.0 — Menu del token chiaro, comandi del token nello schermo, pannello Tavolo rifatto
- **Menu del token (tasto destro):** ogni pulsante ha il suo nome e mostra lo stato (Nascosto, Bersagliato, In combattimento, tipo di movimento). Resta della stessa misura sullo schermo anche con la mappa rimpicciolita. Le condizioni sono un elenco con icona e nome, le attive in alto e in giallo, e il pulsante «Condizioni» mostra quante sono attive. Foundry funziona come prima: clic per aggiungere o togliere, tasto destro per l'icona grande. Preferenza per dispositivo «Menu del token chiaro».
- **Comandi del token nella scheda del combattente** (schermo del Master): Visibile / Nascosto, Bersaglio, Elevazione con le frecce, Miniatura fisica, Impostazioni del token. Sono quelli del tasto destro che servono in combattimento; condizioni e tipo di movimento c'erano già.
- **Pannello Tavolo rifatto:** stato del Tavolo e «Torna alla mappa» sempre in alto. Le schede sono in griglia e ordinate per uso: Inquadratura (tre riquadri grandi, zoom e scala in un'unica riga), Svela zone (raggio a un clic, «Fermati ai muri» come interruttore, zone come gettoni), Atmosfera (meteo con icone, buio applicato quando lasci il cursore), Immagini (con anteprima), Combattimento (interruttori Acceso/Spento). La calibrazione è chiusa in fondo e si apre da sola solo quando serve.
- Prove offline: `dev-tests/table.test.mjs`, `dev-tests/hud.test.mjs`.

## 0.25.1 — Correzioni dopo la prova
- **Finestra del tiro:** ora è ingrandita «in blocco» con lo zoom nativo di Foundry (almeno 1,3×, di più con l'ingrandimento attivo), invece di essere allargata. L'impaginazione resta quella di dnd5e, quindi non si schiaccia più. Restano «Altre opzioni» e i tre pulsanti colorati.
- **Incantesimi nello schermo del Master:** al posto di «CD inc. 17 · Att. +9» nel titolo ci sono due riquadri chiari, «CD tiri salvezza» e «Attacco incantesimi», con spiegazione al passaggio e la caratteristica con cui lancia.
- **Tipi di movimento:** su ogni tipo (piedi, volo, nuoto…) compare quanto resta. Il movimento del turno è uno solo (regola 5e): quanto percorri a piedi si toglie anche dal volo, e viceversa.

## 0.25.0 — Finestra del tiro grande e semplice
- La finestra di dnd5e che compare dopo «Usa» (tiro per colpire, prove, danni) è più larga e si adatta all'ingrandimento del giocatore.
- Svantaggio · Normale · Vantaggio sempre in quest'ordine, grandi e colorati (rosso, oro, verde), con una spiegazione al passaggio.
- Le opzioni rare (modalità del tiro, caratteristica, modo d'attacco, munizioni) stanno in «Altre opzioni», chiuso di base: dnd5e funziona come prima.
- Anche la finestra di uso di una capacità (slot, consumi) è più larga.
- Preferenza per dispositivo «Finestra del tiro grande e semplice» (attiva di base).

## 0.24.0 — Una sola fonte di verità, annulla tutto, movimento per tipo
- **Gettoni in un solo posto.** Per i mostri, Azione, Azione bonus, Reazione e Leggendarie stanno solo in testa a «Cosa posso fare» e fanno anche da filtro della lista; per i PG stanno nella scheda centrale. Tolte le schede-filtro e i pulsanti doppi.
- **↺ su ogni gettone usato** per ridare l'azione (correzione), anche quando il giocatore ha sbagliato.
- **Registro «Ultime azioni del turno»** per mostri e PG, con **Annulla** su ogni voce: ridà l'azione e ripristina slot, usi e azioni leggendarie consumati da dnd5e, e toglie i messaggi in chat (anche il tiro dei danni). Vale anche per un incantesimo lanciato per sbaglio.
- **Più azioni per turno:** menu «⋯» con +1 Azione / Azione bonus / Reazione (Azione impetuosa, Velocità…); i gettoni mostrano «1/2».
- **Slot incantesimo come gettoni** (esagoni pieni = disponibili), per mostri e PG; «Incantesimi» filtra la lista.
- **Righe stile BG3:** icona del costo a sinistra (cerchio, triangolo, rombo; livello dell'incantesimo; costo leggendario).
- **Bersaglio:** diviso in «Nemici che vede», «Nemici che NON vede» (muri, token nascosti, invisibili) e «Altri»; distanza accanto al nome; di base il nemico visibile più vicino. Il Master può sempre scegliere chiunque.
- **Movimento per tipo:** quando sposti il token, la velocità segue l'azione di movimento di Foundry (volo, nuoto…); cambiando tipo si sottrae quanto già percorso (regola 2024). I costi doppi (terreno difficile, strisciare, scalare/nuotare senza velocità) li calcolano già Foundry e dnd5e. Per le pedine fisiche il tipo si sceglie con un clic. «Rialzati» quando il combattente è prono (metà movimento).
- Correzione: il drago che volava usava la velocità a piedi.
- Prove offline ora in `dev-tests/` nel progetto (non distribuite), con foto della vista (`sh dev-tests/shot.sh`).

## 0.23.0 — Le azioni si segnano da sole
- Quando un giocatore (o il Master) usa una capacità dalla scheda, l'Azione, l'Azione bonus o la Reazione del suo personaggio si spegne da sola, nella scheda e nello schermo del Master. Lo fa il client del Master leggendo il messaggio di uso di dnd5e; il giocatore non deve segnare nulla.
- Il Master può sempre correggere a mano dallo schermo.
- Scheda del giocatore: il testo ora dice che le azioni si segnano da sole.
- Correzione: le azioni leggendarie usate dalla colonna del mostro venivano contate due volte (dnd5e le consuma già da solo).

## 0.22.0 — Combattimento più ordinato, movimento automatico
- Modalità Combattimento a tutta larghezza: il pannello accanto (Regole, Ricerca…) è chiuso di base; un clic lo apre, un secondo clic lo chiude.
- Testata compatta: Turno prima, Turno dopo e Fine combattimento sulla riga del titolo. Testo dell'intera vista un po' più piccolo.
- Lista: riga compatta con nome sempre leggibile, iniziativa sul ritratto, barra e numero dei PF, CA, le tre forme delle azioni e le leggendarie rimaste.
- Scheda del combattente a blocchi con titolo (Azioni del turno, Punti ferita, Condizioni, Statistiche utili); per i PG su due colonne. PF: un solo campo con Danno, Cura, Temp e Imposta.
- Le colonne si adattano allo spazio del pannello, non dello schermo: niente più sovrapposizioni.
- Mostri: clic su Azione, Azione bonus, Reazione o Leggendarie → la colonna mostra solo quel tipo (filtri anche in alto). Ogni capacità si apre con un clic e chiede «Come la usi?»: **Segna soltanto** oppure **Tira**.
- Azioni comuni da segnare (Scatto, Disimpegno, Schivata, Aiuto, Nascondersi, Preparare, Attacco di opportunità); pulsante per segnare o liberare a mano ogni gruppo.
- Azioni leggendarie con rombi grandi (pieno = disponibile, vuoto = speso).
- Movimento: quando sposti un token sulla mappa nel suo turno, il movimento si scala da solo (misura di Foundry; il teletrasporto non conta). Le pedine fisiche restano a mano.

## 0.21.0 — «Cosa posso fare» dei mostri (combattimento, passo 4)
- Schermo del Master, modalità Combattimento: quando il combattente scelto è un mostro compare una terza colonna con le sue capacità, divise per tipo (Azioni, Azioni bonus, Reazioni, Leggendarie, Incantesimi). Mai per i PG.
- Ogni riga: bonus per colpire o CD, danni in breve, usi rimasti o ricarica, costo leggendario, riassunto e un esempio d'uso.
- **Tira**: usa la capacità con dnd5e (consuma usi e slot) e tira per colpire; i messaggi in chat vanno solo ai Master. Il risultato viene confrontato con la CA del bersaglio scelto (Colpito / Mancato / Critico). Poi «Tira i danni» e «Applica il danno» o «Applica la metà» (con resistenze e immunità di dnd5e).
- **Segna soltanto**: per chi tira i dadi veri. Consuma la capacità senza tiro e senza messaggio.
- In entrambi i casi l'Azione, l'Azione bonus, la Reazione o le azioni leggendarie si segnano da sole.
- Incantesimi: CD e attacco del mostro, a volontà / al giorno / slot, avviso se è già concentrato.
- Tattica: consigli originali secondo tipo di creatura, intelligenza e PF rimasti.

## 0.20.0 — Azioni del turno stile Baldur's Gate 3 (combattimento, passo 3)
- Per ogni combattente: Azione (cerchio verde), Azione bonus (triangolo arancio), Reazione (rombo viola), barra del movimento (gialla) e, per i mostri leggendari, i rombi delle azioni leggendarie.
- Schermo del Master: nella scheda del combattente le segni con un clic; movimento a caselle (+1, +2, annulla), Scatto (raddoppia il movimento e usa l'Azione), azzera. Nella lista le tre forme in piccolo per ogni combattente.
- A ogni nuovo turno le azioni del combattente di turno tornano disponibili (regole 2024), lo fa il Master attivo.
- Azioni leggendarie: usano il conteggio di dnd5e (resources.legact), lo stesso della scheda del sistema.
- Scheda accessibile del giocatore (anche sul telefono): riquadro «Azioni del turno» in sola lettura, con «Tocca a te!» quando è il suo turno.
- Lo stato è nei flag del combattente, mai nei dati del personaggio.

## 0.19.0 — Scheda del combattente e trascinamento (combattimento, passo 2)
- La modalità «Preparazione» si chiama ora «Generale».
- Ricerca: i mostri si trascinano sulla mappa per creare il token (se vengono da un compendio, Foundry li importa; un mostro già importato viene riusato, senza copie). Oggetti e incantesimi si trascinano sulle schede, i diari sulla mappa. Durante il trascinamento lo schermo si fa trasparente.
- Combattimento: ogni riga mostra PF (barra e numero) e CA. Accanto alla lista la scheda del combattente scelto (di base quello di turno):
  - PF da scrivere direttamente (per chi tira i dadi veri), oppure Danno, Cura e PF temporanei di una quantità; il danno consuma prima i temporanei;
  - condizioni da aggiungere e togliere, concentrazione da terminare, tiri contro morte quando un PG è a 0;
  - solo PG: passive, tiri salvezza, CD, slot, risorse, ispirazione e indebolimento.
- La lista e la scheda si aggiornano da sole quando cambiano PF, condizioni o effetti.

## 0.18.0 — Modalità dello schermo del Master (combattimento, passo 1)
- In testa allo schermo tre modalità: Preparazione (le 4 colonne di sempre), Combattimento, Tavolo.
- I comandi del Tavolo non aprono più una finestra separata: sono nella modalità Tavolo, a tutta larghezza.
- Combattimento: lista di iniziativa con turno attuale, round, Turno prima / Turno dopo / Fine combattimento (o Iniziativa dei PNG / Inizia combattimento prima di partire). Combattenti nascosti e sconfitti sono segnati.
- Clic su un combattente: lo selezioni e la tua mappa va su di lui. Pulsante scacchiera: inquadra il Tavolo su di lui.
- Accanto al combattimento un pannello a scelta: Regole, Ricerca, Strumenti o Tavolo.
- Lo schermo passa da solo a Combattimento quando il combattimento parte e torna a Preparazione quando finisce; puoi sempre cambiare a mano. Un pallino rosso segnala il combattimento in corso.
- Durante «Svela: clicca sulla mappa» lo schermo scende per lasciare libera la mappa, poi risale.

## 0.17.0 — Mappa a riposo
- Preferenze → «Batteria e prestazioni» → «Mappa a riposo» (acceso di base, solo per questo dispositivo): dopo 5 secondi senza attività la mappa si ridisegna 10 volte al secondo invece di 30–60; al primo movimento del mouse, tocco, tasto, spostamento di token o comando al Tavolo torna subito normale.
- Un token che si muove tiene la mappa sveglia per 6 secondi, così l'animazione del movimento resta fluida.
- Con il meteo animato nella scena il riposo resta spento.
- Non salva niente: cambia solo la velocità in memoria; la velocità normale resta quella di Foundry (o del risparmio batteria).

## 0.16.0 — Risparmio batteria
- Nuovo agente nel team: Il Golem di Ferro (prestazioni ed energia).
- Preferenze → «Batteria e prestazioni»: «Risparmio batteria» (Automatico, Sempre acceso, Spento). In automatico si accende su telefoni e tablet, mai sul Tavolo.
- Il risparmio usa le impostazioni grafiche di Foundry di questo dispositivo: 30 fotogrammi al secondo, qualità bassa, niente risoluzione Retina, luci ferme. Nel modulo toglie vetro e animazioni. Spegnendolo tornano i valori di prima.
- «Solo scheda, senza mappa»: spegne la mappa su questo dispositivo (impostazione di Foundry «nessun canvas»).
- Quando un'impostazione di Foundry lo richiede, il modulo propone di ricaricare la pagina.

## 0.15.0 — Esplorazione manuale e atmosfera (fase tavolo, passo 5)
- Comandi del Tavolo: «Svela: clicca sulla mappa» crea una zona visibile del raggio scelto (1–10 caselle), fermandosi ai muri oppure no. Usa una luce di Foundry con «Fornisce visione», segnata dal modulo.
- Elenco delle zone svelate con «Nascondi» per ognuna; «Ricopri tutta la mappa» toglie le zone e azzera la nebbia esplorata della scena (con conferma).
- Atmosfera: meteo della scena (pulsanti con gli effetti di Foundry) e oscurità animata.
- Il clic usato per svelare non seleziona né deseleziona token; Esc o tasto destro annullano.

## 0.14.0 — Turno, tracker e immagini (fase tavolo, passo 4)
- Tavolo: banner del turno su due lati (in alto capovolto, in basso dritto) con round, chi agisce e chi viene dopo; si ingrandisce un attimo a ogni cambio di turno.
- Tavolo: ordine di iniziativa compatto in due angoli opposti (in basso a sinistra, e capovolto in alto a destra); il turno attuale è evidenziato, gli sconfitti barrati.
- Segretezza: i combattenti nascosti non compaiono; il nome di un mostro si vede solo se lo mostri già ai giocatori sulla mappa, altrimenti compare «Nemico», «Alleato» o «Creatura».
- Comandi del Tavolo: immagini a sorpresa a tutto schermo (scelta file o ritratto del token selezionato) con didascalia su due lati, e «Torna alla mappa».
- Banner e tracker si accendono e spengono dal pannello.

## 0.13.0 — Inquadratura e scala calibrata (fase tavolo, passo 3)
- Nuovo pannello «Comandi del Tavolo» dal pulsante a scacchiera dello schermo del Master.
- Inquadratura: «Mostra ciò che vedo», «Centra sul token scelto», «Scena intera», zoom avanti e indietro.
- Scala fissa: 1 casella = 2,5 cm reali (misura modificabile), con calibrazione guidata del monitor (righello sul Tavolo da misurare). In scala fissa lo zoom è bloccato; «Scala libera» lo sblocca.
- I comandi viaggiano sul canale del modulo e il Tavolo accetta solo quelli di un Master; modalità e calibrazione restano salvate nel mondo.
- Sul Tavolo il limite minimo di zoom di Foundry è sbloccato, per non falsare la scala sulle scene piccole.

## 0.12.1 — Pulizia delle preferenze
- Tolte dal pannello Preferenze e dalle impostazioni le voci che non facevano nulla o erano superate:
  - sezione «Assistente di turno» (assistente, apertura automatica, suggerimenti tattici, dettaglio) e l'impostazione di mondo «Consenti suggerimenti ai giocatori»: torneranno con la fase dell'assistente di turno;
  - «Vista rapida per il Master»: sostituita dallo schermo del Master;
  - «Profilo di visualizzazione: Tavolo»: sostituito dall'utente Tavolo.
- Le scelte salvate in precedenza restano innocue e vengono ignorate.

## 0.12.0 — Miniature fisiche (fase tavolo, passo 2)
- Master: nel menu del token (tasto destro) nuovo pulsante a pedina «Miniatura fisica». Salva solo un segno sul token.
- Tavolo: un token con miniatura fisica mostra solo una base colorata, senza immagine, nome né barre.
- I PG virtuali hanno un anello del colore del giocatore; mostri e PNG virtuali restano come sono.
- Colore della base: il colore del giocatore proprietario; per gli altri il colore della disposizione (ostile rosso, neutrale giallo, amico azzurro).

## 0.11.0 — Vista del Tavolo (fase tavolo, passo 1)
- Il browser collegato come utente Tavolo mostra solo la mappa: niente interfaccia di Foundry né del modulo, niente cursore.
- Griglia marcata (almeno 3 px, opaca all'85%), riapplicata a ogni cambio scena o griglia.
- Note sulla mappa nascoste sul Tavolo; nessun token selezionato, così vale la visione di tutti i PG osservati.
- All'apertura della scena il Tavolo la inquadra intera.
- Master e giocatori non vedono nessuna differenza.

## 0.10.1 — Correzione utente Tavolo
- Se nel mondo c'è già un utente «Tavolo» (o «Table»), il modulo lo usa invece di provare a crearne un altro (Foundry non accetta nomi doppi).
- Se la creazione fallisce, ora compare un messaggio invece di nulla.
- La proposta iniziale riappare una volta e si chiude per sempre solo rispondendo Sì o Non ora.
- Nuovo pulsante a scacchiera nello schermo del Master per aprire «Schermo del tavolo».

## 0.10.0 — Utente Tavolo (fase tavolo, passo 0)
- Nuovo menu Impostazioni → **Schermo del tavolo** (solo Master, per mondo): crea un utente «Tavolo» o ne sceglie uno esistente, e lo rimuove.
- Al primo avvio di un mondo col modulo attivo, il Master riceve **una sola** proposta di creare il Tavolo.
- Il Tavolo riceve il permesso Osservatore sui personaggi dei giocatori, anche quelli creati dopo (disattivabile).
- La rimozione toglie i permessi dati e, se l'utente l'ha creato il modulo, lo elimina.
- API: `game.modules.get("dnd-foundryvtt-ee").api.table` e `.openTableSetup()`.

## 0.9.0 — Schermo del Master
- Pannello che sale dal basso (Alt+M), alto ½ o ¾, con quattro colonne: Gruppo, Regole 2024 in italiano, Ricerca, Strumenti.
- Tiri segreti di gruppo solo nello schermo, CD, nomi casuali, tesoro.
- Correzione: filtri e pulsanti di Regole, Ricerca e Strumenti non rispondevano.

## 0.8.1 — Vetro su macro, chat, giocatori e scene
## 0.8.0 — Menu laterali a scomparsa con nomi e gruppi; barra macro nascosta in una linguetta

## 0.7.1 — Tema su chat, diari e finestre dnd5e (correzione chat illeggibile e titolo Attack Roll)
## 0.7.0 — Temi «vetro» per classe e per il Master, anche su tutta l'interfaccia

## 0.6.x — Scheda accessibile: dettagli al tocco, colonne che scorrono, modalità telefono, pulsanti
## 0.5.x e precedenti — Preferenze di accessibilità per singolo client, scheda semplificata, avvio rapido
