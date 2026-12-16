<h1 align="center">FamilyGame</h1>

<p align="center">
  <strong>Four horror duels for two players, two phones and one PC.</strong><br />
  The PC hosts the game on your home network and shows a QR code. Scan it with your phones and play in the browser, with nothing to install.
</p>

<p align="center">
  <img alt="Windows, macOS, Linux" src="https://img.shields.io/badge/host-Windows%20%7C%20macOS%20%7C%20Linux-444" />
  <img alt="Node.js 24.2+" src="https://img.shields.io/badge/Node.js-24.2%2B-5FA04E?logo=nodedotjs&logoColor=white" />
  <img alt="Babylon.js" src="https://img.shields.io/badge/3D-Babylon.js-BB464B" />
  <img alt="Language: Italian" src="https://img.shields.io/badge/game%20language-Italian-009246" />
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-green" />
</p>

<p align="center">
  <a href="https://github.com/dennidalpos/familygame/releases/latest"><strong>⬇ Download for Windows, macOS and Linux</strong></a>
</p>

<p align="center">
  <img src="docs/images/inquilini.png" alt="Gli inquilini: a dark apartment-block corridor seen from the phone, with the current goal and a subtitle from the mother's voice" width="844" />
</p>

---

## Why

Most party games put everyone in front of the same screen. FamilyGame gives each player their own: two people in the same house, each holding a phone, each seeing only what their side of the story allows. One runs, hides or investigates; the other hunts. Voices, sound and the dark do the rest.

- **No app, no account.** The phones open a web page from the PC. Nothing is installed on them and nothing leaves your home network.
- **Asymmetric by design.** Every story has two roles with different goals, controls and information. Roles are drawn at random and swap on every rematch.
- **Short and replayable.** A full match lasts about ten minutes. A 90-second *Collaudo* (test run) mode is there for a quick try.
- **Plays like a game, not a slideshow.** Real-time 3D on the phone, server-side referee, movement prediction, subtitles for every line, and a 60-second grace period if a phone drops off the Wi-Fi.

> The game itself is in **Italian**: menus, voices and subtitles. The code and this page are in English; the detailed docs in `docs/` are in Italian.

## The stories

| | |
|---|---|
| <img src="docs/images/inquilini.png" alt="Gli inquilini" width="420" /> | **Gli inquilini** · *the fugitive vs. the neighbour* · 8 + 3 min<br />Your mother phoned every Sunday for thirty years. She phoned last Sunday too, eleven days after she died. Answer the phone in flat 7, strike your name from the register and get out of the building before the neighbour catches you three times. |
| <img src="docs/images/marea.png" alt="La bassa marea" width="420" /> | **La bassa marea** · *the parent vs. the village* · 10 min<br />The sea has pulled back three kilometres, uncovering the houses of the children the village gave to it. Bring three keepsakes back to your daughter before the tide returns, while the village follows your footprints in the wet sand and rings the bell to flood the channels. |
| <img src="docs/images/negativo.png" alt="Il negativo" width="420" /> | **Il negativo** · *the photographer vs. the extra guest* · 10 min<br />At your sister's wedding, every photo shows one person too many. Frame the intruder three times and develop the proof in the darkroom. While you look at it, it cannot move. When you don't, it reaches for your hand. |
| <img src="docs/images/onda.png" alt="Fuori onda" width="420" /> | **Fuori onda** · *the radio host vs. the presence* · 10 min<br />At 3:17 a listener calls in live and describes your kitchen. Tune the dial to find the room where something moves and put silence on air to drive it back, while the presence re-enacts, gesture by gesture, what the caller describes. |

## How it works

<p align="center">
  <img src="docs/images/pc.png" alt="The /pc page on the computer: story carousel, network picker, QR code and open rooms" width="640" />
  &nbsp;
  <img src="docs/images/phone-catalog.png" alt="The story catalogue on a phone" width="180" />
</p>

1. **On the PC**, start the game. The `/pc` page opens with a QR code and the list of open rooms.
2. **On the first phone**, scan the QR, pick a story, tap *Gioca*, then *Crea stanza*. You get a six-digit room code.
3. **On the second phone**, scan the same QR, tap *Entra con codice* and type the code.
4. **Turn both phones sideways** and tap *Sono pronto*. Headphones are recommended.

Left thumb moves, the right side of the screen looks around, and on-screen buttons trigger each story's actions. Full rules and troubleshooting: [docs/giocare.md](docs/giocare.md).

## Getting started

You need a PC on Windows, macOS or Linux, two phones with a recent browser and WebGL, and a private Wi-Fi network shared by all three (your home network, not a guest network).

**With an installer** (Node.js included, nothing else to install). Download the package for the PC from the [latest release](https://github.com/dennidalpos/familygame/releases/latest):

| System | Package |
|---|---|
| Windows 10/11 x64 | `FamilyGame-<version>-win-x64-setup.exe`: installs per user, no admin rights needed, adds a Start menu entry |
| macOS 13.5+ | `FamilyGame-<version>-macos-arm64.zip` (Apple Silicon) or `-macos-x64.zip` (Intel), containing `FamilyGame.app` |
| Debian, Ubuntu | `familygame_<version>_amd64.deb`: `sudo apt install ./familygame_<version>_amd64.deb`, then run `familygame` |
| Other Linux x64 | `familygame-<version>-linux-x64.tar.gz`: extract anywhere and run `./familygame` |

The packages are not code-signed. On Windows, SmartScreen may warn you the first time: choose **More info → Run anyway**. On macOS, allow the app under **System Settings → Privacy & Security → Open Anyway**. Each release lists the SHA-256 of every file in `SHA256SUMS.txt`.

**From source** (requires [Node.js](https://nodejs.org/) 24.2 or later):

```powershell
cd app
npm ci       # once
npm start    # opens http://localhost:8091/pc with the QR code
```

On Windows you can also double-click `Avvia gioco.cmd`. The first time, allow Node.js through the Windows Firewall for private networks.

To build the installers yourself, run `npm run dist` from `app/`; see [tools/dist/LEGGIMI.md](tools/dist/LEGGIMI.md).

## Under the hood

| | |
|---|---|
| **Server** | A single Node.js process ([`app/server.js`](app/server.js)) serving HTTP and WebSocket. It is the referee: rules run on the server, which sends each player only what their role is allowed to see. |
| **Client** | Plain ES modules, no framework, no bundler. 3D with [Babylon.js](https://www.babylonjs.com/), audio with the Web Audio API. The same rule and physics modules run on the server and in the browser for movement prediction. |
| **Rooms** | Six-digit codes, rate-limited joins, reconnect tokens, 60-second pause on disconnect, rooms expire when idle. The `/pc` page is only reachable from the PC itself. |
| **Tests** | `npm test` runs the unit and integration suites with `node:test`; `npm run test:browser` plays full matches in Microsoft Edge through Playwright. |

More in [docs/architettura.md](docs/architettura.md), [docs/stack.md](docs/stack.md) and [docs/sviluppo.md](docs/sviluppo.md), which also explains how to add a new story.

## Project layout

```
Avvia gioco.cmd          Windows launcher (uses runtime\node.exe when present)
app/server.js            HTTP + WebSocket server and match referee
app/monitor.html         the /pc page with QR code and rooms (PC only)
app/web/                 everything the phones download
app/web/kit/             parts shared by every story
app/web/<story>/         rules, client, map and scene of each story
app/web/voce/<story>/    voice lines (MP3) and subtitle script
app/test/                Node tests and the browser scenario
tools/dist/              installer build (Windows, macOS, Linux)
tools/voci/              voice generator (edge-tts + ffmpeg)
tools/texture/           texture download (Poly Haven)
docs/                    play guide, stack, architecture, development (Italian)
```

## Support

Found a bug? [Open an issue](https://github.com/dennidalpos/familygame/issues) with the story, the host OS, the phone and browser, and what happened on each phone.

## License

Code under the [MIT](LICENSE) license. Textures come from [Poly Haven](https://polyhaven.com) (CC0) and the interface font is DM Sans (SIL OFL 1.1). Music and sound effects are original. The voice lines were synthesized with Microsoft Edge neural voices via [edge-tts](https://github.com/rany2/edge-tts) from original scripts and are not covered by the MIT license; see [app/web/CREDITI.txt](app/web/CREDITI.txt).
