# Architettura

```
 Telefono A ─┐  HTTP: pagine, script, texture, voci          ┌─ Browser del PC
             ├──────────────►  app/server.js  ◄──────────────┤  /pc: QR e stanze
 Telefono B ─┘  WebSocket: input ↑  stato ↓ (20 al secondo)  └─ (solo da 127.0.0.1)
```

Il server è l'unico arbitro. I telefoni inviano soltanto le intenzioni (movimento, sguardo, azioni) e ricevono lo stato filtrato per il loro ruolo. Le regole non si fidano mai del client.

## Server (`app/server.js`)

- **Ascolto:** su `127.0.0.1` e su ogni indirizzo IPv4 privato del PC (10/8, 172.16/12, 192.168/16), oppure solo su `INQUILINI_IP`. Porta predefinita 8091.
- **Richieste accettate:** solo da indirizzi privati o loopback, solo `GET`/`HEAD` e con l'header `Host` uguale all'indirizzo su cui il server ascolta. Questo blocca il DNS rebinding.
- **File statici:** una whitelist di percorsi (`web/`, `kit/`, `tex/`, cartelle delle storie, `voce/<storia>/`) e di estensioni. Tutto il resto risponde 404.
- **Header di sicurezza:** su ogni pagina una CSP stretta (`'self'` e il solo WebSocket del server), `nosniff` e `no-referrer`.
- **`/pc`:** il monitor (`monitor.html`), il QR in PNG (`/pc/qr?ip=…`) e lo stato in JSON (`/pc/status`). Risponde solo se sia la richiesta sia il socket sono su loopback. Dal PC, home e pagine dei giochi rimandano a `/pc`, perché si gioca dai telefoni.
- **Motore 3D:** `engine.js` è `babylon.js` servito dalla memoria, compresso con gzip se il browser lo accetta, con il parametro `?v=<sha256>` e una cache immutabile.
- **HTTPS (facoltativo):** con `INQUILINI_CERT` e `INQUILINI_KEY` server e WebSocket passano a TLS.

## Stanze

Una stanza ha un codice di 6 cifre, una storia (`game`), al massimo due giocatori e uno stato fra `wait`, `play` ed `end`.

- **Creazione:** `{action:'create', game, fast}`. `fast` attiva la modalità «Collaudo». Limiti: 6 creazioni al minuto per IP, 4 stanze aperte per IP, 32 stanze in tutto.
- **Ingresso:** `{code}`, con al massimo 12 tentativi al minuto per IP. La risposta contiene `token`, `game`, `page` e `index`. La pagina `entra.html` usa `page` per aprire la storia giusta.
- **Rientro:** `{token, code}` ripristina il posto e chiude il socket precedente, anche se il limite di tentativi è superato.
- **Uscita:** `{action:'leave'}` chiude la stanza per entrambi.
- **Scadenze:**
  - Una stanza in `wait` si chiude dopo 30 s senza messaggi, una in `end` dopo 90 s.
  - Se il secondo giocatore scade, la stanza torna in `wait`.
  - Durante la partita una disconnessione la mette in pausa per al massimo 60 s, poi la partita viene annullata (`kit/arbitro.js`).
- **Difese:** al massimo 8 socket in attesa per dispositivo, 10 s per completare l'ingresso, messaggi di 1 KB al massimo, controllo dell'`Origin` sul WebSocket.

## Ciclo di gioco

Un timer gira ogni 25 ms (40 tick al secondo). Per ogni stanza:

1. Un giocatore è *online* se ha il socket aperto, è attivo (telefono in orizzontale e pagina visibile) e ha inviato un messaggio negli ultimi 1,5 s.
2. Quando entrambi sono online e pronti (`ready`), parte `start(r)`.
3. `tick(r, dt, online, now)` fa avanzare la partita.
4. Un tick su due il server invia a ciascun giocatore lo stato, meno i campi segreti, più la sua vista personale `view(...)`. Sono quindi 20 aggiornamenti al secondo.

Durante la partita il client invia `{active, ready, round, ...payload}`. Il server applica l'input solo se `round` corrisponde alla manche in corso, così i messaggi vecchi dopo una rivincita vengono scartati.

## Contratto di una storia

Ogni `web/<storia>/regole.js` esporta:

| Export | Significato |
| --- | --- |
| `start(r)` | Prepara la manche: assegna i ruoli (a sorte la prima volta, poi a turno), le posizioni e i contatori, e incrementa `r.round` |
| `tick(r, dt, online, now)` | Avanza la simulazione. Chiude la manche impostando `r.result` e `r.stage = 'end'` |
| `input(r, p, m, now)` | Applica l'input `m` del giocatore `p`, dopo `clampInput` |
| `view(r, u, i, now)` | Vista personale. Ad esempio l'avversario compare solo se è in linea di vista, altrimenti si ricevono una distanza approssimata e degli echi |
| `seconds(r)` | Secondi rimasti, mostrati sul monitor |
| `secret` | Campi di `r` da non inviare mai ai client |

La storia va poi registrata in due punti: in `kit/giochi.js` (id → titolo e pagina) e nell'oggetto `rules` di `server.js`.

## Client

Ogni storia ha la sua pagina (`web/<storia>.html`) e i suoi moduli:

| File | Contenuto |
| --- | --- |
| `client.js` | Collega stanza, comandi, HUD, audio e scena |
| `mappa.js` | Geometria del livello, condivisa con il server |
| `scena.js` | Costruzione della scena Babylon (luci, materiali, oggetti) |
| `regole.js` | Arbitro, eseguito sul server |
| `<storia>.css` | Stile specifico (Gli inquilini usa solo quello comune) |

Parti comuni in `web/kit/` e nella radice di `web/`:

| Modulo | Ruolo |
| --- | --- |
| `kit/stanza.js` | Creazione, ingresso, rientro con token, pronto, rivincita e ciclo di invio dell'input |
| `kit/comandi.js` | Joystick a sinistra, sguardo a destra, tastiera |
| `kit/hud.js` | Obiettivo, freccia, distanza, banner ed effetti |
| `kit/scena.js` | Toolkit Babylon: nebbia, occhio in prima persona, scatole con texture raggruppate per materiale, luci e post-processing con livelli di qualità |
| `kit/spazio.js` | Fisica condivisa: piani, rampe delle scale, contatti, linea di vista |
| `kit/arbitro.js` | Helper per il server: pausa, echi sonori, visibilità dell'avversario, limiti dell'input |
| `kit/giochi.js` | Elenco delle storie giocabili |
| `audio.js` | Voci con sottotitoli, musiche, effetti e drone (Web Audio) |
| `catalog.js`, `index.html` | Home con le schede delle storie |
| `entra.html`, `entra.js` | Ingresso con il codice |
| `guide.js` | Finestra «Come iniziare» |
| `monitor.js`, `monitor.css` | Logica della pagina `/pc` |

Gli inquilini usa la fisica di `kit/spazio.js` come le altre storie. Le sue due scale condividono il pianerottolo del primo piano, e il kit distingue quale rampa si imbocca in base al lato da cui si entra. La scena parte da `kit/scena.js` (motore, nebbia, camera, texture dipinte e grade) e aggiunge i materiali con luce cotta, le luci, le particelle e i livelli di qualità propri del palazzo. `fuga.js` calcola i percorsi verso le uscite con la stessa fisica.
