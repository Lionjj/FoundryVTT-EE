/**
 * Regole rapide D&D 2024 — riassunti brevi in italiano scritti per lo schermo del Master.
 * Non sono il testo del manuale: sono promemoria. In caso di dubbio fa fede il Manuale del Giocatore 2024.
 * `en` (v0.93.0): pagina inglese del glossario a cui la ricerca attacca il riassunto.
 * Distanze: metri (piedi tra parentesi), 1,5 m = 5 ft.
 */
export const RULES_IT = [
  {
    id: "conditions",
    title: "Condizioni",
    icon: "fa-solid fa-person-falling-burst",
    entries: [
      { title: "Accecato", en: "Blinded", text: ["Non vede: fallisce le prove che richiedono la vista.", "Chi lo attacca ha vantaggio; i suoi attacchi hanno svantaggio."] },
      { title: "Affascinato", en: "Charmed", text: ["Non può attaccare chi lo ha affascinato né colpirlo con effetti dannosi.", "Chi lo ha affascinato ha vantaggio nelle prove per interagire socialmente con lui."] },
      { title: "Afferrato", en: "Grappled", text: ["Velocità 0 (nessun bonus alla velocità).", "Svantaggio agli attacchi contro chiunque non sia chi lo afferra.", "Chi afferra può spostarlo, ma ogni metro costa il doppio (salvo creature molto più piccole).", "Per liberarsi: azione, prova di Forza (Atletica) o Destrezza (Acrobazia) contro la CD della presa."] },
      { title: "Assordato", en: "Deafened", text: ["Non sente: fallisce le prove che richiedono l'udito."] },
      { title: "Avvelenato", en: "Poisoned", text: ["Svantaggio ai tiri per colpire e alle prove di caratteristica."] },
      { title: "Incapacitato", en: "Incapacitated", text: ["Niente azioni, azioni bonus né reazioni; non può parlare.", "Perde la concentrazione.", "Se è incapacitato quando si tira l'iniziativa, la tira con svantaggio."] },
      { title: "Indebolimento", en: "Exhaustion", text: ["Livelli da 1 a 6, si sommano.", "Ogni livello: −2 a tutti i tiri di d20 e −1,5 m (5 ft) di velocità.", "Livello 6: morte.", "Un riposo lungo toglie 1 livello."] },
      { title: "Invisibile", en: "Invisible", text: ["Vantaggio all'iniziativa (sorpresa).", "Non è influenzato da effetti che richiedono di vederlo.", "Chi lo attacca ha svantaggio; i suoi attacchi hanno vantaggio — a meno che l'altro possa vederlo."] },
      { title: "Paralizzato", en: "Paralyzed", text: ["Incapacitato, velocità 0.", "Fallisce i tiri salvezza di Forza e Destrezza.", "Gli attacchi contro di lui hanno vantaggio; i colpi entro 1,5 m sono critici."] },
      { title: "Pietrificato", en: "Petrified", text: ["Trasformato in sostanza inanimata (peso ×10, non invecchia).", "Incapacitato, velocità 0; attacchi contro con vantaggio.", "Fallisce i TS di Forza e Destrezza; resistenza a tutti i danni; immune ad Avvelenato."] },
      { title: "Prono", en: "Prone", text: ["Può solo strisciare, oppure spendere metà velocità per rialzarsi.", "Svantaggio ai suoi attacchi.", "Attacchi contro: vantaggio entro 1,5 m, svantaggio da più lontano."] },
      { title: "Privo di sensi", en: "Unconscious", text: ["Incapacitato e Prono; lascia cadere ciò che tiene.", "Velocità 0, non è consapevole di ciò che lo circonda.", "Fallisce i TS di Forza e Destrezza; attacchi contro con vantaggio; colpi entro 1,5 m critici."] },
      { title: "Spaventato", en: "Frightened", text: ["Svantaggio a prove e attacchi finché vede la fonte della paura.", "Non può avvicinarsi volontariamente alla fonte."] },
      { title: "Stordito", en: "Stunned", text: ["Incapacitato.", "Fallisce i TS di Forza e Destrezza.", "Gli attacchi contro di lui hanno vantaggio."] },
      { title: "Trattenuto", en: "Restrained", text: ["Velocità 0.", "Attacchi contro con vantaggio; i suoi attacchi con svantaggio.", "Svantaggio ai TS di Destrezza."] }
    ]
  },
  {
    id: "combat",
    title: "Combattimento",
    icon: "fa-solid fa-khanda",
    entries: [
      { title: "Il turno", en: "Your Turn", text: ["Movimento fino alla velocità (divisibile prima e dopo l'azione).", "1 azione + eventuale 1 azione bonus + 1 interazione gratuita con un oggetto.", "1 reazione per round (si recupera all'inizio del proprio turno)."] },
      { title: "Azioni", en: "Action", text: ["Attacco · Scatto (movimento extra pari alla velocità) · Disimpegno (niente attacchi di opportunità) · Schivata.", "Aiuto · Nascondersi · Influenza · Magia · Preparare · Cercare · Studiare · Utilizzare un oggetto."] },
      { title: "Schivata", en: "Dodge", text: ["Fino al prossimo turno: attacchi contro di te con svantaggio (se vedi l'attaccante) e vantaggio ai TS di Destrezza.", "Si perde se sei Incapacitato o con velocità 0."] },
      { title: "Aiuto", en: "Help", text: ["Aiuta un alleato in una prova (con un'abilità o strumento in cui sei competente): avrà vantaggio.", "Oppure distrai un nemico entro 1,5 m: il prossimo attacco di un alleato contro di lui ha vantaggio."] },
      { title: "Nascondersi", en: "Hide", text: ["Serve essere fortemente oscurati o dietro copertura di tre quarti/totale, fuori dalla vista dei nemici.", "Prova di Destrezza (Furtività) CD 15: se riesce sei Invisibile; il totale è la CD per trovarti (Saggezza, Percezione).", "Finisce se fai rumore, attacchi, lanci un incantesimo con componente verbale o vieni trovato."] },
      { title: "Preparare", en: "Ready", text: ["Scegli un innesco percepibile e un'azione: la esegui con la reazione quando l'innesco avviene.", "Un incantesimo preparato richiede concentrazione fino all'innesco."] },
      { title: "Lottare e spingere", en: "Unarmed Strike", text: ["Si fanno al posto di un attacco senz'armi.", "Il bersaglio fa un TS di Forza o Destrezza (a sua scelta) contro CD 8 + mod. Forza + bonus di competenza.", "Lottare: il bersaglio è Afferrato. Spingere: lo allontani di 1,5 m o lo rendi Prono.", "Il bersaglio può essere al massimo di una taglia più grande."] },
      { title: "Copertura", en: "Cover", text: ["Metà: +2 a CA e TS di Destrezza.", "Tre quarti: +5 a CA e TS di Destrezza.", "Totale: non può essere bersagliato direttamente."] },
      { title: "Vedere e non vedere", en: "Unseen Attackers and Targets", text: ["Attaccante non visto: vantaggio. Bersaglio che non vedi: svantaggio.", "Leggermente oscurato (luce fioca, nebbia leggera): svantaggio alle prove di Percezione basate sulla vista.", "Fortemente oscurato (oscurità, nebbia fitta): chi prova a vedere è come Accecato.", "Scurovisione: entro la portata, la luce fioca come intensa e il buio come fioca (senza colori)."] },
      { title: "Attacco di opportunità", en: "Opportunity Attacks", text: ["Reazione: un attacco in mischia contro una creatura che vedi quando esce dalla tua portata.", "Non scatta con Disimpegno, teletrasporto o spostamenti forzati."] },
      { title: "Attacchi a distanza", en: "Ranged Attacks", text: ["Svantaggio oltre la gittata normale (impossibile oltre quella lunga).", "Svantaggio se un nemico che ti vede ed è attivo è entro 1,5 m."] },
      { title: "Critici e vantaggio", en: "Critical Hit", text: ["20 naturale: colpo critico, tiri due volte i dadi del danno.", "Vantaggio e svantaggio non si sommano: se li hai entrambi si annullano."] },
      { title: "Concentrazione", en: "Concentration", text: ["Un solo incantesimo a concentrazione alla volta.", "Quando subisci danni: TS di Costituzione CD 10 o metà del danno (massimo CD 30).", "Finisce anche se sei Incapacitato o muori."] },
      { title: "Due armi", text: ["Dopo aver attaccato con un'arma Leggera, puoi attaccare con un'altra arma Leggera come azione bonus.", "Al secondo attacco non aggiungi il modificatore al danno (salvo se negativo)."] },
      { title: "Sorpresa e iniziativa", en: "Initiative", text: ["Iniziativa: prova di Destrezza.", "Chi è sorpreso tira l'iniziativa con svantaggio."] }
    ]
  },
  {
    id: "exploration",
    title: "Esplorazione",
    icon: "fa-solid fa-compass",
    entries: [
      { title: "CD tipiche", en: "Difficulty Class", text: ["Molto facile 5 · Facile 10 · Media 15 · Difficile 20 · Molto difficile 25 · Quasi impossibile 30."] },
      { title: "Salti", en: "Jumping", text: ["In lungo: tanti piedi quanto il punteggio di Forza (con 3 m di rincorsa); da fermo la metà.", "In alto: 3 + mod. Forza piedi (con rincorsa); da fermo la metà.", "Ogni piede saltato consuma movimento."] },
      { title: "Cadute", en: "Falling", text: ["1d6 danni contundenti ogni 3 m (10 ft), massimo 20d6.", "Si atterra Prono, salvo evitare tutto il danno."] },
      { title: "Trattenere il fiato", en: "Suffocation", text: ["Minuti pari a 1 + mod. Costituzione (minimo 30 secondi).", "Finita l'aria: 1 livello di Indebolimento alla fine di ogni turno; si tolgono tutti quando si torna a respirare."] },
      { title: "Terreno difficile", en: "Difficult Terrain", text: ["Ogni metro costa un metro in più di movimento."] },
      { title: "Luce", en: "Bright Light", text: ["Intensa: si vede normalmente.", "Fioca: leggermente oscurato.", "Buio: fortemente oscurato."] },
      { title: "Ritmo di viaggio", en: "Travel Pace", text: ["Veloce: 4 miglia/ora, 30 al giorno — svantaggio a Percezione.", "Normale: 3 miglia/ora, 24 al giorno.", "Lento: 2 miglia/ora, 18 al giorno — vantaggio a Percezione e Sopravvivenza; si può procedere furtivi."] },
      { title: "Trovare e capire", en: "Search", text: ["Cercare (Saggezza): Intuizione, Medicina, Percezione, Sopravvivenza.", "Studiare (Intelligenza): Arcano, Storia, Indagare, Natura, Religione.", "Influenza (Carisma o Addestrare Animali) per cambiare l'atteggiamento di una creatura."] }
    ]
  },
  {
    id: "rest",
    title: "Riposo e altro",
    icon: "fa-solid fa-campground",
    entries: [
      { title: "Riposo breve", en: "Short Rest", text: ["Almeno 1 ora di attività leggera.", "Si possono spendere Dadi Vita: ciascuno cura il tiro + mod. Costituzione."] },
      { title: "Riposo lungo", en: "Long Rest", text: ["8 ore, di cui almeno 6 di sonno.", "Recupera tutti i PF e tutti i Dadi Vita spesi; −1 livello di Indebolimento.", "Si interrompe con combattimento, danni, incantesimi (non trucchetti) o 1 ora di marcia.", "Al massimo un riposo lungo ogni 24 ore."] },
      { title: "A 0 punti ferita", en: "Dropping to 0 Hit Points", text: ["Privo di sensi; a ogni turno TS contro la morte (d20, nessun modificatore).", "10 o più: successo; meno di 10: fallimento. 3 successi = stabile, 3 fallimenti = morto.", "1 naturale = due fallimenti; 20 naturale = torna a 1 PF.", "Danni mentre è a 0: un fallimento (due se critico). Se il danno rimasto è ≥ PF massimi: morte istantanea."] },
      { title: "Stabilizzare", en: "Stable", text: ["Azione: prova di Saggezza (Medicina) CD 10, oppure un kit del guaritore.", "Una creatura stabile torna a 1 PF dopo 1d4 ore."] },
      { title: "Punti ferita temporanei", en: "Temporary Hit Points", text: ["Non si sommano: si tiene il valore più alto.", "Si perdono per primi; durano fino a un riposo lungo, salvo diversa indicazione."] },
      { title: "Ispirazione eroica", en: "Heroic Inspiration", text: ["Permette di ritirare un dado appena tirato e usare il nuovo risultato.", "Se ne può avere solo una."] }
    ]
  }
];
