# Come si gioca

## Cosa serve

- Un PC con Windows, macOS o Linux, che fa da server.
- Due telefoni con un browser recente (Chrome, Safari, Edge o Firefox) e WebGL attivo.
- Una rete Wi-Fi privata condivisa da PC e telefoni (ad esempio quella di casa).
- Le cuffie sono consigliate: voci e suoni fanno parte del gioco.

## Preparare la partita

1. **Sul PC** avvia il gioco con «Avvia gioco.cmd», con il collegamento creato dall'installer oppure con `npm start` nella cartella `app`. Nel browser del PC si apre la pagina `/pc`, che mostra il QR e le stanze aperte.
2. **Sul primo telefono** inquadra il QR. Nella home scegli una storia e tocca «Gioca». Seleziona la durata (partita completa o «Collaudo» di 90 secondi), premi «Crea stanza» e comunica il codice di sei cifre all'altro giocatore.
3. **Sul secondo telefono** inquadra lo stesso QR, tocca «Entra con codice», inserisci le sei cifre e premi «Entra». Si apre da solo la storia scelta.
4. **Per iniziare** ruotate entrambi i telefoni in orizzontale e toccate «Sono pronto». I ruoli vengono assegnati a sorte e a ogni rivincita si scambiano.

Su ogni pagina il pulsante «Guida» riassume questi passaggi.

## Comandi

- **Pollice sinistro:** movimento.
- **Lato destro dello schermo:** sguardo.
- **Pulsanti a schermo:** le azioni della storia (scattare, suonare la campana, mandare in onda il silenzio…).
- In alto compaiono l'obiettivo del momento, la distanza e una freccia verso la meta.
- Da tastiera funzionano anche i comandi per il PC, utili per le prove.

## Le storie

### Gli inquilini
Tua madre ti telefonava ogni domenica, e domenica scorsa l'ha fatto ancora, anche se è morta da undici giorni.
- **Il fuggitivo** risponde al telefono dell'interno 7 e cancella il suo nome dal registro in guardiola. A quel punto, o comunque dopo 8 minuti, si aprono due uscite e le impronte lo guidano fuori. Vince se esce.
- **Il vicino** vince se lo raggiunge tre volte prima che esca, oppure se scadono gli 11 minuti.

### La bassa marea
Il mare si è ritirato di tre chilometri e sul fondale ci sono le case dei bambini sacrificati.
- **Il genitore** prende tre oggetti dalle tavole delle case sommerse e li porta alla figlia, che aspetta sulla scaletta della festa. A metà notte la marea torna e rallenta chiunque sia in acqua.
- **Il paese** segue le impronte nella sabbia bagnata e deve colpire tre volte. Può suonare due volte la campana della festa per allagare il canale più vicino.

### Il negativo
Al matrimonio di tua sorella, in ogni foto c'è una persona in più.
- **La fotografa** scatta tre foto ravvicinate all'intruso, poi sviluppa la prova nella camera oscura in cantina. Finché lo guarda, l'intruso non può muoversi.
- **L'invitato** prende la mano alla fotografa tre volte, sempre alle spalle. Vince anche se la festa finisce o se la macchina resta senza pose.

### Fuori onda
Alle 3:17 un'ascoltatrice chiama in diretta e descrive la tua cucina.
- **Chi conduce** gira la manopola per cercare la stanza in cui si muove qualcosa, perché lì il segnale cresce. Rispondere alle tre linee fa guadagnare silenzi: mandare il silenzio in onda nella stanza giusta respinge la presenza, e tre respinte danno la vittoria, come resistere fino all'alba. Una linea lasciata squillare fa cadere il segnale per qualche secondo.
- **La presenza** compie nella casa i gesti che l'ascoltatrice descrive in onda e vince con quattro su sei.

## Se qualcosa non va

- **Il telefono non apre la pagina.** Controlla che sia sulla stessa rete del PC e non su una rete ospiti o sui dati mobili. Su Windows, al primo avvio, consenti Node.js nel Firewall per le reti private.
- **«Ruota il telefono».** La partita parte e prosegue solo con il telefono in orizzontale.
- **Connessione persa.** La partita si mette in pausa per un massimo di 60 secondi. Riaprendo la pagina si torna nella stessa stanza («Rientra nella stanza»). Dopo 60 secondi la partita viene annullata.
- **Stanza scaduta.** Una stanza in attesa di giocatori si chiude dopo 30 secondi di inattività.
