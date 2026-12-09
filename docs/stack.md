# Stack

Il progetto ha poche dipendenze di proposito: JavaScript senza framework, senza bundler e senza transpiler. I file in `app/web/` vengono serviti così come sono.

## Runtime

| Componente | Versione | Ruolo |
| --- | --- | --- |
| Node.js | ≥ 24.2 (`engines`, serve `import.meta.main`); v26.14.0 incluso negli installer | Esegue il server. Usa solo moduli ES (`"type": "module"`) |
| [ws](https://github.com/websockets/ws) | 8.23.1 | WebSocket fra telefoni e server |
| [qrcode](https://github.com/soldair/node-qrcode) | 1.5.4 | QR in PNG nella pagina `/pc` |
| [Babylon.js](https://www.babylonjs.com/) (`babylonjs`) | 9.38.1 | Motore 3D WebGL nel browser. Il server lo distribuisce come `/engine.js`, compresso con gzip e con una cache immutabile legata all'hash |

Nel browser non ci sono altre librerie. Il codice dei client è fatto di moduli ES nativi (`<script type="module">`) e l'audio usa la Web Audio API: voci, musiche, effetti e un drone sintetizzato.

I moduli di regole e fisica (`web/<storia>/regole.js`, `mappa.js`, `web/kit/spazio.js`, `web/kit/arbitro.js`) girano sia sul server, che è l'arbitro, sia nel browser, dove servono alla predizione del movimento.

## Sviluppo e test

| Strumento | Versione | Uso |
| --- | --- | --- |
| `node:test` | incluso in Node | Test unitari e d'integrazione (`npm test`) |
| [playwright-core](https://playwright.dev/) | ^1.65.2 | Scenario completo in un browser vero (`npm run test:browser`). Usa Microsoft Edge installato (`channel: 'msedge'`) con SwiftShader per WebGL |

## Contenuti e strumenti

| Strumento | Uso |
| --- | --- |
| [edge-tts](https://github.com/rany2/edge-tts) (Python) | Sintesi delle voci con le voci neurali italiane di Microsoft Edge: Isabella, Elsa, Diego, Giuseppe (`tools/voci/genera.py`). Serve internet solo durante la generazione |
| ffmpeg | Elabora le voci (coro, telefono, altoparlante, riverberi), le normalizza e le converte in MP3; scala le texture |
| Python 3 | Esegue gli script in `tools/voci` e `tools/texture` |
| [Poly Haven](https://polyhaven.com) | 7 materiali CC0 (colore e normal map, 512 px) in `app/web/tex` |
| DM Sans | Carattere dell'interfaccia (`dm-sans.woff2`) |

## Rilascio

| Strumento | Uso |
| --- | --- |
| `tools/dist/build.mjs` | Prepara i pacchetti. Scarica il runtime Node ufficiale una volta, lo verifica con SHA-256 e copia solo le dipendenze di produzione |
| `tools/dist/archive.mjs` | Scrive zip (con zip64), tar.gz e .deb in JavaScript puro, senza strumenti esterni |
| Inno Setup 6 | Crea il setup Windows (`windows.iss`); serve solo su Windows |

Pacchetti prodotti: setup per Windows x64, due zip per macOS (arm64 e x64), tar.gz e .deb per Linux x64. Dettagli in [tools/dist/LEGGIMI.md](../tools/dist/LEGGIMI.md).

## Licenze dei contenuti

- Texture: Poly Haven, CC0 1.0 (`app/web/tex/CREDITI.txt`).
- Carattere: DM Sans, SIL Open Font License 1.1 (`app/web/OFL-DM-Sans.txt`).
- Musiche ed effetti: opere originali (`app/web/CREDITI.txt`).
- Voci: sintetizzate con le voci neurali di Microsoft Edge (edge-tts) da testi originali. I termini del servizio sono pensati per un uso personale: per una distribuzione pubblica conviene rigenerarle con un servizio con licenza commerciale (ad esempio Azure Speech, che offre le stesse voci).
