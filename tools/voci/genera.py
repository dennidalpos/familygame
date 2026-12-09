"""Genera le voci delle storie di FamilyGame con Piper (offline) e ffmpeg.

Uso:  python tools/voci/genera.py [--gioco inquilini|negativo|marea|onda] [--solo ID ...]
Richiede: pip install piper-tts, ffmpeg nel PATH, modelli in tools/voci/models
(python -m piper.download_voices it_IT-paola-medium it_IT-riccardo-x_low).
«Gli inquilini» scrive in web/voce/, le altre storie in web/voce/<gioco>/,
ciascuna con il suo copione.js (sottotitoli identici all'audio).
"""
import argparse, importlib, json, subprocess, sys, tempfile, wave
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME = ROOT.parent.parent / 'gli-inquilini' / 'web'
OUT = GAME / 'voce'
sys.path.insert(0, str(ROOT))
MODELS = ROOT / 'models'

VOICES = {
    'madre': ('it_IT-paola-medium', 1.0),
    'vicini': ('it_IT-riccardo-x_low', 0.98),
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
        'm-chiama2': ('madre', 'Ho lasciato la porta socchiusa. Non chiuderla tu. Non chiuderla mai.'),
        'm-chiama3': ('madre', 'Davide? ... No. Tu non sei Davide. Davide è di sopra, con loro. Tu chi sei?'),
        'm-salvo': ('madre', 'Ti sento dalla strada. Per la prima volta da trent’anni, posso riagganciare.'),
        'm-letto': ('madre', 'A letto. Domani hai scuola. Domani hai sempre scuola.'),
        # Vicino: l'assemblea degli inquilini parla con una voce sola.
        'v-inizio': ('vicini', 'Il registro è in guardiola. Se cancella il suo nome, dobbiamo aprirgli il portone.'),
        'v-aperte': ('vicini', 'Le porte si sono aperte. Il palazzo respira. Aspettalo sotto le insegne rosse.'),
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


@lru_cache(maxsize=2)
def load_voice(model):
    from piper_tts import PiperVoice
    return PiperVoice.load(MODELS / (model + '.onnx'))


def render(key, voice, text, tmp, out=OUT):
    from piper_tts import SynthesisConfig
    model, pace = VOICES[voice]
    raw = Path(tmp) / 'voce.wav'
    with wave.open(str(raw), 'wb') as wav:
        load_voice(model).synthesize_wav(text, wav, SynthesisConfig(length_scale=pace, sentence_silence=.18))
    target = out / f'{key}.mp3'
    encoded = Path(tmp) / 'voce.mp3'
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af',
                    'highpass=f=65,loudnorm=I=-18:TP=-2:LRA=9', '-ac', '1', '-ar', '44100',
                    '-c:a', 'libmp3lame', '-q:a', '3', str(encoded)], check=True)
    encoded.replace(target)
    return target


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--gioco', choices=('inquilini', 'negativo', 'marea', 'onda'), default='inquilini')
    parser.add_argument('--solo', nargs='+', metavar='ID')
    args = parser.parse_args()
    game = args.gioco
    only = set(args.solo or ())
    if game == 'inquilini':
        out, lines = OUT, script_inquilini()
    else:
        # Each story keeps its lines and voices in tools/voci/<gioco>.py (script(), VOICES).
        module = importlib.import_module(game)
        VOICES.update(module.VOICES)
        out, lines = OUT / game, module.script()
    unknown = only.difference(lines)
    if unknown:
        parser.error('ID voce sconosciuti: ' + ', '.join(sorted(unknown)))
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out) as tmp:
        for key, (voice, text) in lines.items():
            if only and key not in only:
                continue
            target = render(key, voice, text, tmp, out)
            print(f'{key:32} {duration(target):5.2f}s  {text}')
    captions = {k: t for k, (_, t) in lines.items()}
    (out / 'copione.js').write_text(
        '// Generato da tools/voci/genera.py: non modificare a mano.\nexport const copione=' +
        json.dumps(captions, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    print(f'{len(only or lines)} clip generate in {out}')


if __name__ == '__main__':
    main()
