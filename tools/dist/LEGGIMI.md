# Installer di «Gli inquilini»

Lo script `build.mjs` crea gli installer per Windows, macOS e Linux. Ognuno contiene il gioco (`server.js`, `rules.js`, `monitor.html`, tutta la cartella `web/` con texture, audio e voci), le sole dipendenze di produzione e il runtime ufficiale di Node.js. Chi installa non deve avere Node.

## Costruire

Dalla cartella `gli-inquilini` (servono Node ≥ 20 e le dipendenze già installate con `npm ci`):

```
npm run dist
```

Opzioni (dopo `--`):

- `--only=win,mac,linux`: costruisce solo alcune destinazioni, ad esempio `npm run dist -- --only=linux`.
- `--node=v26.14.0`: un'altra versione di Node. Quella predefinita è fissata in `build.mjs` (costante `NODE`) perché la build sia ripetibile.
- `--keep-stage`: lascia le cartelle intermedie in `dist/stage` per ispezionarle o provare l'avvio prima di installare.

I file finiscono in `dist/` alla radice del repository (ignorata da git). Gli archivi di Node vengono scaricati da nodejs.org una sola volta in `dist/.cache` e verificati con lo SHA-256 di `SHASUMS256.txt`. Le dipendenze si copiano da `gli-inquilini/node_modules` seguendo il lockfile, senza rete: se una versione installata non corrisponde, la build si ferma. Di `babylonjs` si tiene solo `babylon.js` (il server non usa altro). Data e permessi dei file sono fissi, quindi gli stessi input danno gli stessi archivi zip, tar.gz e deb (con `SOURCE_DATE_EPOCH` si cambia la data).

La versione è il campo `version` di `gli-inquilini/package.json`.

| File | Sistema | Strumento necessario |
| --- | --- | --- |
| `GliInquilini-<ver>-win-x64-setup.exe` | Windows 10/11 x64 | Inno Setup 6, solo su Windows (o variabile `ISCC` con il percorso di `ISCC.exe`) |
| `GliInquilini-<ver>-macos-arm64.zip`, `-macos-x64.zip` | macOS 13.5+ (Apple Silicon / Intel) | nessuno |
| `gli-inquilini-<ver>-linux-x64.tar.gz` | Linux x64 | nessuno |
| `gli-inquilini_<ver>_amd64.deb` | Debian, Ubuntu e derivate x64 | nessuno |

Zip, tar.gz e deb sono scritti da `archive.mjs` in JavaScript puro: si costruiscono anche da Windows. Su macOS e Linux la parte Windows viene saltata.

## Cosa installa ogni pacchetto

**Windows.** Installazione per utente in `%LOCALAPPDATA%\Programs\Gli inquilini`, senza diritti di amministratore (nel dialogo si può scegliere l'installazione per tutti). Crea il collegamento nel menu Start (e, se richiesto, sul desktop) a `Gli inquilini.cmd`, che apre la console con il server e la pagina `/pc` con il QR. Si disinstalla da Impostazioni > App. Al primo avvio Windows Firewall chiede di consentire Node.js sulla rete privata: va permesso, altrimenti i telefoni non si collegano.

**macOS.** Lo zip contiene `Gli inquilini.app` e un `LEGGIMI.txt`. L'app apre una finestra del Terminale con il server e il browser su `/pc`. Ctrl+C o la chiusura della finestra fermano il gioco.

**Linux, .deb.** `sudo apt install ./gli-inquilini_<ver>_amd64.deb` installa in `/opt/gli-inquilini`, aggiunge il comando `gli-inquilini` e la voce «Gli inquilini» nel menu dei giochi (si apre in un terminale). Per aprire il browser serve `xdg-open` (pacchetto `xdg-utils`, consigliato).

**Linux, .tar.gz.** Si estrae dove si vuole. `./gli-inquilini` avvia il gioco; `./installa-collegamento.sh` crea la voce nel menu dell'utente in `~/.local/share/applications`.

## Firma

Gli installer non sono firmati.

- Windows: SmartScreen mostra «PC protetto da Windows»; si procede con «Ulteriori informazioni» > «Esegui comunque». Per firmare in futuro basta impostare `SIGN_CMD` prima della build, ad esempio `SIGN_CMD="signtool sign /fd SHA256 /a"`: il comando riceve il percorso del setup.
- macOS: la prima volta Gatekeeper blocca l'app. Si apre da Impostazioni di Sistema > Privacy e sicurezza > «Apri comunque», oppure con `xattr -dr com.apple.quarantine "/Applications/Gli inquilini.app"`. Firma e notarizzazione richiedono un account Apple Developer e un Mac, quindi non si fanno da Windows. Il binario `node` incluso è già firmato dal progetto Node.js.

## Cosa è stato verificato

Da Windows, con Node v26.14.0:

- Windows: il setup si installa in silenzio per l'utente (`/VERYSILENT /CURRENTUSER`) e crea il collegamento nel menu Start. Il collegamento avvia il `node.exe` incluso e il server risponde su `/pc`. La disinstallazione rimuove cartella e collegamento. Non sono stati provati l'avviso di SmartScreen né la richiesta del Firewall.
- Linux (in WSL Ubuntu 24.04): il tar.gz si estrae con i permessi giusti, il launcher risponde su `/pc` e `installa-collegamento.sh` crea il file `.desktop`. Il .deb si installa con `dpkg -i`, il comando `gli-inquilini` risponde su `/pc` e `dpkg --purge` lo rimuove del tutto. L'apertura del browser con `xdg-open` e la voce di menu in un desktop grafico non sono state provate.
- macOS: gli zip sono integri, i permessi di esecuzione e l'`Info.plist` sono corretti, `node` è Mach-O arm64 / x86_64 e gli script hanno sintassi valida. L'app non è stata avviata su un Mac: l'apertura del Terminale e l'avviso di Gatekeeper vanno provati su un Mac vero.
