"""Genera le voci delle storie di FamilyGame con Piper (offline) e ffmpeg.

Uso:  python tools/voci/genera.py [--gioco inquilini|negativo|marea|onda] [--solo ID ...]
Richiede: pip install piper-tts, ffmpeg nel PATH, modelli in tools/voci/models
(python -m piper.download_voices it_IT-paola-medium it_IT-riccardo-x_low).
«Gli inquilini» scrive in web/voce/, le altre storie in web/voce/<gioco>/,
ciascuna con il suo copione.js (sottotitoli identici all'audio).
"""
import importlib, json, subprocess, sys, tempfile, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME = ROOT.parent.parent / 'gli-inquilini' / 'web'
OUT = GAME / 'voce'
sys.path.insert(0, str(ROOT))
MODELS = ROOT / 'models'

# Madre: voce intima, lievemente più grave, in una stanza vuota.
# Assemblea: voce abbassata di 4 semitoni, trascinata, con un sussurro sovrapposto.
VOICES = {
    'madre': {
        'model': 'it_IT-paola-medium', 'rate': 22050,
        'piper': ['--length-scale', '1.18', '--noise-scale', '0.8', '--noise-w-scale', '0.95', '--sentence-silence', '0.35'],
        'filter': (
            '[0:a]asetrate={r}*0.93,aresample=44100,atempo=1.04,highpass=f=110,lowpass=f=6200,'
            'equalizer=f=2600:t=q:w=1.2:g=2.5,acompressor=threshold=-20dB:ratio=3:attack=8:release=180[dry];'
            '[dry]asplit=2[a][b];[b]aecho=0.8:0.55:47|91|163:0.32|0.2|0.12,lowpass=f=3200[wet];'
            '[a][wet]amix=inputs=2:weights=1 0.55:normalize=0,apad=pad_dur=0.6,loudnorm=I=-16:TP=-1.5:LRA=9[out]'
        ),
    },
    'vicini': {
        'model': 'it_IT-riccardo-x_low', 'rate': 16000,
        'piper': ['--length-scale', '1.25', '--noise-scale', '0.7', '--noise-w-scale', '0.9', '--sentence-silence', '0.45'],
        'filter': (
            '[0:a]aresample=44100,asplit=2[x][y];'
            '[x]asetrate=44100*0.79,aresample=44100,atempo=1.12,highpass=f=70,lowpass=f=4200,'
            'acrusher=bits=12:mix=0.18,acompressor=threshold=-22dB:ratio=4[deep];'
            "[y]asetrate=44100*0.9,aresample=44100,atempo=1.11,highpass=f=900,"
            "afftfilt=real='hypot(re,im)*cos((random(0)*2-1)*2*3.14)':imag='hypot(re,im)*sin((random(1)*2-1)*2*3.14)':win_size=512:overlap=0.75,"
            'volume=0.45[hiss];'
            '[deep][hiss]amix=inputs=2:weights=1 0.6:normalize=0,'
            'aecho=0.8:0.6:70|140|260:0.35|0.22|0.12,apad=pad_dur=0.8,loudnorm=I=-16:TP=-1.5:LRA=9[out]'
        ),
    },
}

FLOORS = ['al piano terra', 'al primo piano', 'al secondo piano']
# Le zone devono coincidere con names/stairs/zone() in web/map.js (lo verifica voices.test.js).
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
# Uscite in ordine di id (web/map.js sites): per piano prima il lato strada (z=-4), poi il retro (z=12).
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
        'm-inizio': ('madre', "Sei venuto. Lo sapevo. Le porte del palazzo sono chiuse. Nasconditi, e non accendere le luci delle scale: loro contano chi passa."),
        'm-presto': ('madre', "Tra poco aprono le porte. Avvicinati alle scale. Quando suona la campana, non guardare chi c'è sul pianerottolo. Corri."),
        'm-aperte': ('madre', "Adesso. Segui le impronte rosse fino all'insegna uscita. Sono le tue, di quando eri piccolo."),
        'm-vicino': ('madre', "È dietro l'angolo. Trattieni il respiro. Ti sentono respirare."),
        'm-vicino2': ('madre', 'Non voltarti. Se lo guardi in faccia, ti riconosce.'),
        'm-presa1': ('madre', 'Uno. Al terzo colpo ti aprono la porta. Per sei secondi non ti vede. Scappa.'),
        'm-presa2': ('madre', 'Due. Ti sento più leggero. Ti stanno svuotando.'),
        'm-fermo': ('madre', "Non restare fermo. Le lampadine si accendono dove c'è qualcuno da prendere."),
        'm-invisibile': ('madre', "Aspetta. La porta non vede chi non c'è. Torna visibile, poi esci."),
        'm-ultimo': ('madre', 'Un minuto. Poi ti siedi a tavola con noi. Per sempre.'),
        'm-chiama1': ('madre', 'Amore, vieni in cucina. Il latte si fredda. Ti ho messo tre cucchiaini di zucchero, come quando avevi nove anni.'),
        'm-chiama2': ('madre', 'Ho lasciato la porta socchiusa. Non chiuderla tu. Non chiuderla mai.'),
        'm-chiama3': ('madre', 'Davide? ... No. Tu non sei Davide. Davide è di sopra, con loro. Tu chi sei?'),
        'm-salvo': ('madre', "Sei fuori. Bravo. Adesso lasciami la porta aperta... che vengo anch'io."),
        'm-letto': ('madre', 'A letto. Domani hai scuola. Domani hai sempre scuola.'),
        # Vicino: l'assemblea degli inquilini parla con una voce sola.
        'v-inizio': ('vicini', "Il bambino dell'interno sette è scappato di nuovo. Tre colpi, prima che esca. Articolo sette."),
        'v-aperte': ('vicini', 'Le porte si sono aperte. Il palazzo respira. Aspettalo sotto le insegne rosse.'),
        'v-passi': ('vicini', 'Corre. I bambini corrono sempre. È vicino a te.'),
        'v-presa1': ('vicini', 'Un colpo. Per sei secondi non lo vedrai. Ascolta: i bambini non sanno stare zitti.'),
        'v-presa2': ('vicini', 'Due colpi. Apparecchiate un posto in più.'),
        'v-ultimo': ('vicini', 'Manca un minuto. Nessuno lascia il palazzo dopo il tramonto.'),
        'v-vinto': ('vicini', "L'assemblea approva. L'interno sette è di nuovo abitato."),
        'v-perso': ('vicini', 'È uscito. Qualcuno dovrà prendere il suo posto. Tocca a te.'),
        'v-colpi': ('vicini', 'Bussa tre volte, e ti aprirà. Ti apre sempre. È un bambino educato.'),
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


def render(key, voice, text, tmp, out=OUT):
    v = VOICES[voice]
    raw = Path(tmp) / f'{key}.wav'
    subprocess.run([sys.executable, '-m', 'piper', '-m', v['model'], '--data-dir', str(MODELS), '-f', str(raw), *v['piper']],
                   input=text.encode('utf-8'), check=True, capture_output=True)
    target = out / f'{key}.mp3'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-filter_complex', v['filter'].format(r=v['rate']),
                    '-map', '[out]', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '4', str(target)], check=True)
    return target


def main():
    args = sys.argv[1:]
    game = args[args.index('--gioco') + 1] if '--gioco' in args else 'inquilini'
    only = set(args[args.index('--solo') + 1:]) if '--solo' in args else None
    if game == 'inquilini':
        out, lines = OUT, script_inquilini()
    else:
        # Each story keeps its lines and voices in tools/voci/<gioco>.py (script(), VOICES).
        module = importlib.import_module(game)
        VOICES.update(module.VOICES)
        out, lines = OUT / game, module.script()
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for key, (voice, text) in lines.items():
            if only and key not in only:
                continue
            target = render(key, voice, text, tmp, out)
            print(f'{key:32} {duration(target):5.2f}s  {text}')
    captions = {k: t for k, (_, t) in lines.items()}
    (out / 'copione.js').write_text(
        '// Generato da tools/voci/genera.py: non modificare a mano.\nexport const copione=' +
        json.dumps(captions, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    print(f'{len(lines)} clip in {out}')


if __name__ == '__main__':
    main()
