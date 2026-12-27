# Changelog · D&D FoundryVTT-EE · Core

## 1.8.0 — Preferenze nelle Impostazioni
- **«Le mie preferenze EE»:** primo pulsante di «Impostazioni e Configurazione», per Master e giocatori. Con l'accessibilità attiva è più alto e il testo cresce fino al 150%.
- Tolti il pulsante EE, il suo menu e la preferenza «Mostra il pulsante EE». Diario e Nota veloce restano nella scheda Diario.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.7.1 — Descrizioni leggibili
- **Capacità dei mostri:** CD, area, danni e bonus d'attacco compaiono con il loro valore. Prima si vedevano codici come «[[lookup @save.dc.value …]]».
- **Combattimento nello Schermo del Master:** stessa correzione nei riassunti delle azioni.
- **Privilegi letti senza un personaggio, anche in chat:** «modificatore di Saggezza» al posto di «@abilities.wis.mod».
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.7.0 — Meno batteria, stesso aspetto
- **«Mappa a riposo» ha un gradino in più:** dopo 30 secondi senza attività la mappa si ridisegna una volta al secondo. Pedine, righelli, segnali, porte e luci la svegliano subito.
- **Mouse sulle finestre del modulo:** la mappa dietro resta a 10 al secondo invece di tornare a 60.
- Con luci animate, video, anello del turno in vista o sullo schermo del Tavolo resta a 10 al secondo; con il meteo resta sempre fluida.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.6.0 — Compendi della ricerca
- **Compendi nuovi senza ricaricare:** quando crei, togli o modifichi un compendio, la ricerca se ne accorge da sola e rilegge solo quello.
- Compendi esclusi dalla ricerca per tutti: valgono anche nello Schermo del Master.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.5.0 — Ricerca nuova
- Motore di ricerca nuovo: nomi italiani e inglesi, singole pagine delle regole con i nostri riassunti, errori di battitura, doppioni 2014 nascosti, prima risposta immediata con i soli nomi.
- I nomi italiani si leggono dal modulo «dnd5e-it-translation», se è installato (anche spento), solo alla prima ricerca. Nessun suo file è copiato qui.
- Senza personaggio non si mostrano più valori senza senso («DC 8», «+0»).
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.4.0 — La scheda non aspetta più
- **Telefono:** la scheda non aspetta più i suoi modelli da Foundry. Su un iPhone vero ci restavano circa 20 secondi, in coda con i dati che D&D scarica all'avvio.
- I modelli delle finestre sono già dentro il file del modulo: si aprono senza aspettare che Foundry li mandi. Aspetto identico.
- «Tempi di avvio» misura anche il canale dati di Foundry e, pure su Safari, quanto il telefono resta bloccato.

## 1.3.1 — «Cerca il punto lento»
- **Telefono, «Tempi di avvio»:** l'apertura della scheda è divisa in passi e il pulsante «Cerca il punto lento» prova sul telefono che cosa la rallenta. Parte solo se lo tocchi; non salva e non invia niente.

## 1.3.0 — Avvio più rapido e «Tempi di avvio»
- Avvio più rapido, soprattutto con rete lenta: ogni modulo della raccolta si carica come un solo file (`dist/`), invece di molti a catena. Funzioni e aspetto identici; i sorgenti restano in `scripts/` e `styles/`.
- **Telefono, «Tempi di avvio»** in «Le mie preferenze»: quanto dura ogni fase dal login alla scheda. Resta sul dispositivo, non salva e non invia niente.
- Su schermi stretti il nome della scheda scelta nelle finestre a schede non resta più tagliato.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.2.1 — Telefono: dritti alla scheda
- Sul telefono non si apre più la configurazione utente davanti alla scheda (Foundry la mostra a chi non ha un personaggio assegnato, quando la pagina è ancora bloccata).
- La mappa si spegne anche sui telefoni che dichiarano al browser un puntatore «da mouse»: prima non erano riconosciuti e la caricavano lo stesso.

## 1.2.0 — Telefono più veloce
- **Telefono: la scheda si apre in meno della metà del tempo** (da 16,2 a 7,3 secondi su un telefono simulato). La mappa è spenta di base, prima che Foundry la carichi: niente domanda e niente ricarica. Si riaccende in «Le mie preferenze» → «Solo scheda, senza mappa». Vale solo per i telefoni: PC, tablet, Master e Tavolo restano com'erano.
- L'avviso «serve uno schermo più grande» sparisce già all'avvio; finché la scheda non è pronta si legge «Apro la scheda…».
- Risparmio batteria: con la mappa spenta non chiede più di ricaricare la pagina e non dà errore.

## 1.1.0 — Diario dal pulsante EE
- Con il Diario 1.1 attivo, il menu del pulsante EE ha «Diario» e «Nota veloce» (comodi sul telefono).
- «Le mie preferenze» mostra il nuovo interruttore «Diario a schede».

## 1.0.1 — Stile diviso e ingrandimento
- Lo stile della Scheda e della Ricerca è passato ai loro moduli; nel Core resta quello comune.
- A 250% la barra delle schede non si schiaccia e i pallini restano di almeno 24 px.
- Tolti 35 testi non più usati (italiano e inglese).

## 1.0.0 — Primo rilascio come modulo a sé
Nasce dal modulo D&D FoundryVTT-EE (fino alla 0.86). Contiene la base comune della raccolta: accessibilità per giocatore, temi di classe, risparmio batteria, «Le mie preferenze», le regole di D&D 5e (economia delle azioni, concentrazione, copertura, durate, ricarica, azioni preparate), il tracker dei turni, il pulsante EE, la modalità telefono e il motore di ricerca. Lo storico precedente è nel CHANGELOG della raccolta.
- **Copia automatica dal vecchio nome, senza cancellare:**
  - le preferenze di ogni dispositivo e i tasti scelti si copiano all'avvio;
  - le impostazioni del mondo e i segni sui documenti (attori, scene e token, combattimenti, utenti, oggetti) li copia il Master, una volta per mondo.
- **Registro comune:** `game.modules.get("fvee-core").api` raccoglie le funzioni di tutti i moduli (apri la scheda, lo Schermo, la ricerca…). Il Core le usa solo se il modulo che le porta è attivo.
- **Il pannello «Le mie preferenze» mostra solo le opzioni dei moduli attivi.**
