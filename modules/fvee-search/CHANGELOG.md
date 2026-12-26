# Changelog · D&D FoundryVTT-EE · Ricerca

## 1.2.0 — Compendi della ricerca
- **«Scegli i compendi» rifatta:** «Nella ricerca» decide quali compendi si usano, per tutti (Master compreso); «Giocatori» nasconde solo a loro quelli che non servono. In testa a ogni colonna, una spunta per tutto il gruppo.
- La finestra si apre anche dal pannello «Filtri» della ricerca (solo Master). Le scelte già salvate per i giocatori restano.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.1.1 — Meno ingombro
- Pannello «Filtri» più pulito: via «Ordina per» e il testo sotto. I risultati vanno sempre dal più pertinente; come si usano i filtri è nell'ⓘ accanto al titolo.

## 1.1.0 — Ricerca nuova
- **«Cerca nel manuale» rifatta:** elenco a gruppi a sinistra, lettura a destra, comandi sempre fermi in basso. Sul telefono una cosa alla volta: elenco, poi lettura.
- **A campo vuoto** non c'è più una finestra spoglia: quattro riquadri per sfogliare, «Regole al volo», preferiti e recenti.
- **Si cerca in italiano e in inglese:** «palla di fuoco» e «fireball» trovano la stessa voce. I nomi italiani arrivano dal modulo «dnd5e-it-translation», se è installato (anche spento). Ciò che non è tradotto resta in inglese.
- **Regole:** si cercano tutte le pagine dei manuali, una per una, con il riassunto italiano in cima quando c'è. La categoria «Diari» ora si chiama «Regole».
- **Errori di battitura** perdonati («pala di fuoco», «firebal»).
- **Niente doppioni:** una voce del 2014 si nasconde solo se la stessa esiste nel 2024. Per vederle c'è il filtro «Edizione».
- Tastiera: frecce nell'elenco, Invio apre, Esc torna indietro. Regge l'ingrandimento fino al 250%, anche sul telefono.
- Con la rete lenta i nomi si trovano subito e il resto si completa da solo.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.0.3 — La scheda non aspetta più
- I modelli delle finestre sono già dentro il file del modulo: si aprono senza aspettare che Foundry li mandi. Aspetto identico.

## 1.0.2 — Avvio più rapido
- Avvio più rapido, soprattutto con rete lenta: il modulo si carica come un solo file (`dist/`), invece di molti a catena. Funzioni e aspetto identici; i sorgenti restano in `scripts/` e `styles/`.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.0.1 — Stile nel modulo
- Lo stile della ricerca è ora in questo modulo (`styles/search.css`). Aspetto identico.
- Dopo l'aggiornamento riavvia Foundry.

## 1.0.0 — Primo rilascio come modulo a sé
Nasce dal modulo D&D FoundryVTT-EE (fino alla 0.86): ricerca veloce dei giocatori con filtri, preferiti, recenti, confronto e aggiunta al personaggio. Le scelte del Master per il mondo restano. Richiede il Core.
