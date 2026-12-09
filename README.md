# FamilyGame

Una raccolta di quattro duelli horror in italiano per due giocatori, ciascuno con il proprio telefono. Il PC fa da server sulla rete di casa e mostra un QR. I telefoni lo inquadrano e giocano nel browser, senza installare nulla.

| Storia | Ruoli | Durata |
| --- | --- | --- |
| **Gli inquilini** | il fuggitivo contro il vicino | 8 + 3 min |
| **La bassa marea** | il genitore contro il paese | 10 min |
| **Il negativo** | la fotografa contro l'invitato in più | 10 min |
| **Fuori onda** | chi conduce la radio contro la presenza in casa | 10 min |

Ogni storia ha anche una modalità «Collaudo» di 90 secondi, utile per una prova veloce.

## Avvio rapido

1. Installa Node.js 24.2 o successivo.
2. In `app/` esegui `npm ci`, una sola volta.
3. Apri `Avvia gioco.cmd` su Windows, oppure esegui `npm start` in `app/`. Si apre la pagina `/pc` con il QR.
4. Collega i due telefoni alla stessa rete Wi-Fi del PC e inquadra il QR.

Chi non vuole installare Node può usare gli installer per Windows, macOS e Linux, che lo includono già: vedi [tools/dist/LEGGIMI.md](tools/dist/LEGGIMI.md).

## Struttura

```
familygame/
├─ Avvia gioco.cmd        avvio su Windows (usa runtime\node.exe se presente)
├─ app/                   il programma
│  ├─ server.js           server HTTP + WebSocket, arbitro delle partite
│  ├─ monitor.html        pagina /pc con QR e stanze (solo dal PC)
│  ├─ test/               test Node e scenario browser
│  └─ web/                tutto ciò che il telefono scarica
│     ├─ index.html, entra.html, <storia>.html
│     ├─ kit/             parti comuni a tutte le storie
│     ├─ inquilini/ marea/ negativo/ onda/   regole, client, mappa, scena
│     ├─ voce/<storia>/   voci MP3 e copione dei sottotitoli
│     └─ tex/             texture CC0
└─ tools/
   ├─ dist/               build degli installer
   ├─ voci/               generatore delle voci (edge-tts)
   └─ texture/            download delle texture (Poly Haven)
```

## Documentazione

- [Come si gioca](docs/giocare.md): preparazione, comandi e obiettivi di ogni storia.
- [Stack](docs/stack.md): tecnologie, versioni, strumenti e licenze.
- [Architettura](docs/architettura.md): server, stanze, protocollo, sicurezza e client.
- [Sviluppo](docs/sviluppo.md): test, variabili d'ambiente, voci, texture e come aggiungere una storia.
- [Installer](tools/dist/LEGGIMI.md): build e contenuto dei pacchetti.
