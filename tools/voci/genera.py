"""Genera le voci delle storie di FamilyGame con le voci neurali di Microsoft Edge (edge-tts) e ffmpeg.

Uso:  python tools/voci/genera.py [--gioco inquilini|negativo|marea|onda|tutti] [--solo ID ...]
Richiede: pip install edge-tts, ffmpeg nel PATH e una connessione a internet durante la generazione
(il gioco poi usa solo gli MP3, offline). Ogni storia scrive in app/web/voce/<gioco>/,
ciascuna con il suo copione.js (sottotitoli identici all'audio).

Ogni ruolo ha una voce, un ritmo, un'intonazione e un trattamento (vedi FX): la madre al telefono,
l'assemblea come un coro, il banditore all'altoparlante, la regia in cuffia.
"""
import argparse, asyncio, importlib, json, subprocess, sys, tempfile, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent.parent / 'app' / 'web' / 'voce'
sys.path.insert(0, str(ROOT))

ISABELLA, ELSA = 'it-IT-IsabellaNeural', 'it-IT-ElsaNeural'
DIEGO, GIUSEPPE = 'it-IT-DiegoNeural', 'it-IT-GiuseppeMultilingualNeural'

# Trattamenti ffmpeg applicati dopo la sintesi (e dopo l'eventuale coro).
FX = {
    # Vicina, in una stanza piccola: un filo d'aria e una coda corta.
    'intima': 'highpass=f=80,equalizer=f=3200:t=q:w=1.2:g=2,aecho=0.8:0.88:28|47:0.10|0.06',
    # Una voce sola fatta di molte: copie intonate più gravi e più acute, poi una sala.
    'coro': 'highpass=f=70,lowpass=f=7000,aecho=0.8:0.85:60|110|170:0.22|0.15|0.08',
    # L'altoparlante della festa sulla spiaggia: banda stretta, saturazione, eco sul mare.
    'altoparlante': 'highpass=f=380,lowpass=f=3400,acompressor=threshold=0.12:ratio=6:attack=5:release=80,'
                    'volume=1.6,alimiter=limit=0.7,aecho=0.8:0.7:240|520:0.32|0.16',
    # La linea telefonica: banda telefonica e un po' di compressione.
    'telefono': 'highpass=f=330,lowpass=f=3300,acompressor=threshold=0.1:ratio=5:attack=3:release=60,'
                'equalizer=f=1500:t=q:w=1:g=3',
    # La regia in cuffia: asciutta e compressa.
    'cuffia': 'highpass=f=110,lowpass=f=8000,acompressor=threshold=0.15:ratio=3:attack=5:release=100',
    # La voce della casa: scura, nelle stanze vuote.
    'casa': 'highpass=f=70,lowpass=f=5200,aecho=0.8:0.9:80|150|230:0.28|0.2|0.1',
}

# Ruolo -> voce, ritmo, intonazione, trattamento e, per i cori, le copie (semitoni, ritardo ms, volume).
VOICES = {
    'madre': dict(voce=ISABELLA, rate='-12%', pitch='-4Hz', fx='intima'),
    'vicini': dict(voce=DIEGO, rate='-14%', pitch='-6Hz', fx='coro', coro=[(-3, 22, .55), (2, 37, .4), (-7, 15, .3)]),
}

FLOORS = ['al piano terra', 'al primo piano', 'al secondo piano']
# Le zone devono coincidere con names/stairs/zone() in app/web/inquilini/mappa.js (lo verifica test/inquilini-voci.test.js).
ZONES = {
    'Androne': "nell'androne", 'Guardiola': 'nella guardiola del portiere', 'Cantine': 'nelle cantine', 'Caldaie': 'nel locale caldaie',
    'Pianerottolo': 'sul pianerottolo', 'Interno 7': "nell'interno sette", 'Cucina': 'nella cucina di sua madre',
    'Interno 8': "nell'interno otto, quello murato", 'Ballatoio': 'sul ballatoio',
    'Stenditoio': 'allo stenditoio', 'Assemblea': "nella sala dell'assemblea", 'Lavatoio': 'nel lavatoio', 'Soffitte': 'nelle soffitte',
    'Scala A': 'sulla scala A', 'Scala B': 'sulla scala B',
}
FLOOR_ZONES = [
    ['Androne', 'Guardiola', 'Cantine', 'Caldaie', 'Scala A', 'Scala B'],
    ['Pianerottolo', 'Interno 7', 'Cucina', 'Interno 8', 'Scala A', 'Scala B', 'Ballatoio'],
    ['Stenditoio', 'Assemblea', 'Lavatoio', 'Soffitte', 'Scala A', 'Scala B'],
]
# Uscite in ordine di id (app/web/inquilini/mappa.js sites): per piano prima il lato strada (z=-4), poi il retro (z=12).
EXITS = [
    "al piano terra: il portone in fondo all'androne, sulla strada",
    'al piano terra: il cancello del cortile, dietro le caldaie',
    'al primo piano: la finestra della scala antincendio, sul lato della strada',
    'al primo piano: in fondo al ballatoio, sul retro',
    'al secondo piano: oltre lo stenditoio, la scala antincendio sulla strada',
    "al secondo piano: dietro la sala dell'assemblea, la scala antincendio sul retro",
]


def slug(s):
    return s.lower().replace(' ', '-')


def script_inquilini():
    lines = {
        # Fuggitivo: la voce di sua madre lo guida. Forse.
        'm-inizio': ('madre', 'Il telefono del sette sta squillando. Entra, rispondi. Sono tua madre.'),
        'm-presto': ('madre', 'Sta finendo la riunione. Anche senza il registro, tra poco apriranno.'),
        'm-aperte': ('madre', 'La serratura ha scattato. Porta il tuo nome fuori da qui.'),
        'm-vicino': ('madre', "È dietro l'angolo. Trattieni il respiro. Ti sentono respirare."),
        'm-vicino2': ('madre', 'Non voltarti. Se lo guardi in faccia, ti riconosce.'),
        'm-presa1': ('madre', 'Uno. Al terzo colpo ti aprono la porta. Per sei secondi non ti vede. Scappa.'),
        'm-presa2': ('madre', 'Due. Ti sento più leggero. Ti stanno svuotando.'),
        'm-fermo': ('madre', "Non restare fermo. Le lampadine si accendono dove c'è qualcuno da prendere."),
        'm-invisibile': ('madre', "Aspetta. La porta non vede chi non c'è. Torna visibile, poi esci."),
        'm-ultimo': ('madre', 'Un minuto. Poi ti siedi a tavola con noi. Per sempre.'),
        'm-chiama1': ('madre', 'Sul registro in guardiola c’è il tuo nome da bambino. Vai al piano terra. Cancellalo.'),
        'm-chiama2': ('madre', 'Quella notte ti portai via in pigiama. Ho lasciato la porta socchiusa. Non chiuderla tu. Non chiuderla mai.'),
        'm-chiama3': ('madre', 'Davide? ... No. Tu non sei Davide. Davide è di sopra, con loro. Tu chi sei?'),
        'm-salvo': ('madre', 'Ti sento dalla strada. Per la prima volta da trent’anni, posso riagganciare.'),
        'm-letto': ('madre', 'A letto. Domani hai scuola. Domani hai sempre scuola.'),
        # Vicino: l'assemblea degli inquilini parla con una voce sola.
        'v-inizio': ('vicini', 'Il registro è in guardiola. Se cancella il suo nome, il palazzo dovrà lasciarlo andare.'),
        'v-aperte': ('vicini', 'Le porte si sono aperte. Il palazzo respira. Aspettalo davanti alle porte rosse.'),
        'v-passi': ('vicini', 'Corre. I bambini corrono sempre. È vicino a te.'),
        'v-presa1': ('vicini', 'Un colpo. Per sei secondi non lo vedrai. Ascolta: i bambini non sanno stare zitti.'),
        'v-presa2': ('vicini', 'Due colpi. Apparecchiate un posto in più.'),
        'v-ultimo': ('vicini', 'Manca un minuto. Nessuno lascia il palazzo dopo il tramonto.'),
        'v-vinto': ('vicini', "L'assemblea approva. L'interno sette è di nuovo abitato."),
        'v-perso': ('vicini', 'È uscito. Qualcuno dovrà prendere il suo posto. Tocca a te.'),
        'v-colpi': ('vicini', 'Il telefono ha smesso di squillare. Lo aspettiamo in guardiola.'),
    }
    for i, where in enumerate(EXITS):
        lines[f'm-uscita{i}'] = ('madre', f"La porta più vicina è {where}. Vai.")
        lines[f'v-uscita{i}'] = ('vicini', f'Si è aperta una porta {where}. Il freddo entra da lì.')
    for f, zones in enumerate(FLOOR_ZONES):
        for z in zones:
            lines[f'v-luogo-{slug(z)}-{f}'] = ('vicini', f'Le lampadine lo hanno visto... è {ZONES[z]}, {FLOORS[f]}.')
    return lines


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(path)],
                         capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


async def synthesize(text, voice, rate, pitch, target):
    """One request to the Edge voices, retried with backoff: the service sometimes drops a connection."""
    import edge_tts
    for attempt in range(6):
        try:
            await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(target))
            if target.exists() and target.stat().st_size > 1000:
                return
        except Exception as e:  # noqa: BLE001 - network errors of every kind are retried
            err = e
        else:
            err = RuntimeError('audio vuoto')
        time.sleep(2 + attempt * 3)
    raise RuntimeError(f'edge-tts non risponde per «{text[:40]}»: {err}')


def shift(semitones):
    """ffmpeg filter that shifts the pitch while keeping the duration."""
    k = 2 ** (semitones / 12)
    return f'asetrate=24000*{k:.5f},aresample=24000,atempo={1 / k:.5f}'


def render(key, role, text, tmp, out):
    spec = VOICES[role]
    raw = Path(tmp) / 'voce.mp3'
    asyncio.run(synthesize(text, spec['voce'], spec.get('rate', '+0%'), spec.get('pitch', '+0Hz'), raw))
    layers = spec.get('coro', [])
    # Edge pads the reading with silence: trim both ends (the pauses between sentences stay natural).
    trim = ('aresample=24000,silenceremove=start_periods=1:start_threshold=-50dB,areverse,'
            'silenceremove=start_periods=1:start_threshold=-50dB,areverse')
    if layers:
        # The chorus: the same reading, shifted and delayed a little, under the lead voice.
        parts = ['[0:a]' + trim + ',asplit=' + str(len(layers) + 1) + ''.join(f'[s{i}]' for i in range(len(layers) + 1))]
        for i, (semi, delay, vol) in enumerate(layers, 1):
            parts.append(f'[s{i}]{shift(semi)},adelay={delay},volume={vol}[l{i}]')
        parts.append('[s0]' + ''.join(f'[l{i}]' for i in range(1, len(layers) + 1)) +
                     f'amix=inputs={len(layers) + 1}:normalize=0:duration=first,{FX[spec["fx"]]}[m]')
        graph = ';'.join(parts)
    else:
        graph = f'[0:a]{trim},{FX[spec["fx"]]}[m]'
    # A short tail so reverbs and echoes are not cut, then loudness matched across every clip.
    graph += ';[m]apad=pad_dur=0.35,loudnorm=I=-17:TP=-1.5:LRA=9[o]'
    encoded = Path(tmp) / 'out.mp3'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-filter_complex', graph, '-map', '[o]',
                    '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '3', str(encoded)], check=True)
    target = out / f'{key}.mp3'
    encoded.replace(target)
    return target


def lines_for(game):
    if game == 'inquilini':
        return script_inquilini()
    # Each story keeps its lines and voices in tools/voci/<gioco>.py (script(), VOICES).
    module = importlib.import_module(game)
    VOICES.update(module.VOICES)
    return module.script()


def generate(game, only, parser):
    lines = lines_for(game)
    out = OUT / game
    out.mkdir(parents=True, exist_ok=True)
    count = 0
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        for key, (role, text) in lines.items():
            if only and key not in only:
                continue
            target = render(key, role, text, tmp, out)
            count += 1
            print(f'{key:32} {duration(target):5.2f}s  {text}', flush=True)
    # Clips no longer in the script are removed, so the folder and the captions stay in step.
    if not only:
        for stale in out.glob('*.mp3'):
            if stale.stem not in lines:
                stale.unlink()
                print('rimossa', stale.name)
    captions = {k: t for k, (_, t) in lines.items()}
    (out / 'copione.js').write_text(
        '// Generato da tools/voci/genera.py: non modificare a mano.\nexport const copione=' +
        json.dumps(captions, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    print(f'{count} clip generate in {out}')


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--gioco', choices=('inquilini', 'negativo', 'marea', 'onda', 'tutti'), default='inquilini')
    parser.add_argument('--solo', nargs='+', metavar='ID')
    args = parser.parse_args()
    only = set(args.solo or ())
    games = ('inquilini', 'negativo', 'marea', 'onda') if args.gioco == 'tutti' else (args.gioco,)
    unknown = only.difference(*(lines_for(g) for g in games))
    if unknown:
        parser.error('ID voce sconosciuti: ' + ', '.join(sorted(unknown)))
    for game in games:
        generate(game, only, parser)


if __name__ == '__main__':
    main()
