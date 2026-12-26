# Changelog · FoundryVTT-EE · Diario

## 1.1.4 — Allineamento
- Rigenerato con la raccolta 0.92.0: nessun cambiamento.

## 1.1.3 — Avvio più rapido
- Avvio più rapido, soprattutto con rete lenta: il modulo si carica come un solo file (`dist/`), invece di molti a catena. Funzioni e aspetto identici; i sorgenti restano in `scripts/` e `styles/`.
- Dopo l'aggiornamento riavvia Foundry e aggiorna tutti i moduli insieme.

## 1.1.2 — La barra non si muove
- La barra in alto resta ferma in ogni scheda e in ogni pagina: «Sessione di oggi» non va più a capo aprendo la Linea del tempo.
- «← indietro» è in cima alla pagina aperta (non nella Linea del tempo: «Sessioni» è già nella barra); contatore e frecce della ricerca stanno dentro la casella.
- La scheda da cui vieni resta accesa mentre leggi una pagina.
- Il titolo «In questa pagina» si legge con tutti i temi (con alcuni era bianco su crema).

## 1.1.1 — Ricerca sul telefono
- La casella di ricerca dice solo «Cerca»: sul telefono e a 250% la scritta non si taglia più. Il nome completo resta per i lettori di schermo.

## 1.1.0 — Diario a schede
- **Si apre sulle sessioni**, dalla più recente: per ognuna presenti, «Da ricordare» e i nomi di NPC e Luoghi. Le altre pagine sono in «Altre pagine»; chi può scrivere ha «Nuova pagina» e «Sessione di oggi».
- **Schede in alto:** Sessioni, NPC (cerchio viola), Luoghi (quadrato verde), Linea del tempo (rombo oro). L'indice di Foundry a sinistra sparisce.
- **NPC e Luoghi come galleria** con ritratto o iniziale: aprendone uno vedi in quali sessioni compare, con la frase intorno al nome; «Apri la scheda» se puoi vederla; «＋ Nuovo» per aggiungerne uno.
- **«In questa pagina»**: accanto alla sessione (sotto, se lo spazio non basta) la volta scorsa, chi e dove compare e in quali altre sessioni.
- **Ricerca nella casella in alto**: filtra sessioni, NPC e Luoghi senza badare a maiuscole e accenti; dentro una pagina colora le parole trovate, «1 di 3» con ↑ ↓, Invio e Maiusc+Invio, Esc svuota.
- Sul telefono il diario occupa tutto lo schermo; con il Core attivo il pulsante EE ha «Diario» e «Nota veloce».
- **Preferenza per dispositivo «Diario a schede»** (accesa): spenta, il diario torna com'era. Cambia solo la vista: nessun dato nuovo nel mondo.

## 1.0.2 — Segue il nuovo Core
- Con il Core della raccolta (`fvee-core`) attivo, il diario segue di nuovo alto contrasto, font leggibile e ingrandimento del giocatore (prima li leggeva dal vecchio modulo unico).

## 1.0.1 — Nome e licenza
- Il modulo si chiama «D&D FoundryVTT-EE · Diario», così nella lista dei moduli sta vicino al modulo principale.
- Licenza MIT.

## 1.0.0 — Primo rilascio come modulo a sé
Nasce dal modulo D&D FoundryVTT-EE (fino alla 0.85.0), con tutto quello che il diario sapeva già fare:
- diario di gruppo «Riassunti», con la pagina della sessione di oggi pronta e la nota veloce;
- collegamenti con «@», che si vedono come nomi;
- pagine NPC, Luoghi e Linea del tempo che si aggiornano da sole;
- «La volta scorsa» in cima alla sessione;
- lettura comoda.

Legge i dati salvati col vecchio nome, e il Master li copia una volta sotto il nuovo.
