# Sviluppo

Tutti i comandi `npm` vanno eseguiti nella cartella `app/`.

## Preparazione

```
cd app
npm ci
npm start
```

`npm start` avvia `server.js`; `node server.js --open` apre anche il browser su `/pc`. Lo fa anche `Avvia gioco.cmd`, che usa `runtime\node.exe` se esiste, altrimenti il Node installato.

## Variabili d'ambiente

| Variabile | Predefinito | Effetto |
| --- | --- | --- |
| `PORT` | `8091` | Porta del server |
| `INQUILINI_IP` | tutti gli IPv4 privati | Ascolta solo su questo indirizzo del PC |
| `INQUILINI_CERT`, `INQUILINI_KEY` | — | Certificato e chiave PEM per HTTPS/WSS. Vanno impostati entrambi |
| `INQUILINI_NO_OPEN` | — | Con `1`, `--open` non apre il browser |

Se la porta è già occupata da un'altra istanza del server, la seconda lo rileva e si limita ad aprire `/pc`.

## Test

| Comando | Cosa verifica |
| --- | --- |
| `npm test` | Test con `node:test` in `app/test/`: sintassi di ogni modulo, server (sicurezza, limiti, stanze, file statici), regole, mappe e copioni di ogni storia, archivi degli installer |
| `npm run test:browser` | `test/browser.js`: due telefoni simulati in Edge con Playwright giocano una partita a ogni storia, con touch emulato. Verifica anche che non ci siano richieste HTTP esterne |
| `npm run test:all` | Esegue entrambi |

Lo scenario browser richiede Microsoft Edge installato. Un errore `ERR_NETWORK_CHANGED` indica un cambio della rete del PC durante la prova: basta ripeterla.

## Voci

Le voci si generano con le voci neurali italiane di Microsoft Edge (edge-tts). Serve internet durante la generazione; il gioco usa poi solo gli MP3, offline.

```
pip install edge-tts
python tools/voci/genera.py --gioco tutti
python tools/voci/genera.py --gioco marea
python tools/voci/genera.py --gioco onda --solo p-inizio p-vinto
```

- Serve ffmpeg nel PATH. Se il servizio chiude una connessione, lo script riprova da solo.
- Ogni ruolo ha voce, ritmo, intonazione e trattamento (`VOICES` e `FX` in `genera.py`): la madre in una stanza piccola, l'assemblea e gli invitati come un coro, il banditore all'altoparlante, l'ascoltatrice al telefono, la regia in cuffia.
- I testi di Gli inquilini sono in `genera.py`; quelli delle altre storie in `tools/voci/<storia>.py` (`script()` e `VOICES`).
- Senza `--solo` lo script rigenera tutto e cancella gli MP3 che non sono più nel copione.
- Lo script scrive `app/web/voce/<storia>/*.mp3` e `copione.js`, i sottotitoli identici all'audio. `copione.js` non va modificato a mano.
- I test controllano che ogni battuta del copione abbia il suo file e che il client della storia la riproduca (`test/copioni.test.js`).

## Texture

`python tools/texture/scarica.py` scarica da Poly Haven i materiali CC0, li scala a 512 px con ffmpeg e aggiorna `app/web/tex/CREDITI.txt`.

## Aggiungere una storia

1. Crea `app/web/<id>/` con `regole.js` (il contratto è descritto in [architettura.md](architettura.md#contratto-di-una-storia)), `mappa.js`, `scena.js`, `client.js` e `<id>.css`.
2. Crea `app/web/<id>.html`, partendo da una pagina esistente: gli id degli elementi sono quelli che si aspetta `kit/stanza.js`.
3. Registra la storia:
   - in `app/web/kit/giochi.js`;
   - in `rules` di `app/server.js`;
   - nella whitelist dei percorsi di `server.js` (cartella della storia e `voce/<id>`);
   - nel catalogo `app/web/catalog.js`, con un'illustrazione `<art>.svg`.
4. Genera le voci con `tools/voci/<id>.py` e aggiungi `--gioco <id>` in `genera.py`.
5. Aggiungi `app/test/<id>.test.js`, inseriscilo nello script `test` di `package.json` ed estendi `test/browser.js`.

## Rilascio

`npm run dist` crea i cinque pacchetti in `dist/`. Opzioni, requisiti e verifiche sono in [tools/dist/LEGGIMI.md](../tools/dist/LEGGIMI.md). La versione è il campo `version` di `app/package.json`.
