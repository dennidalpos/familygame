"""Scarica le texture CC0 di «Gli inquilini» da Poly Haven (https://polyhaven.com, licenza CC0).

Uso:  python tools/texture/scarica.py
Scrive gli-inquilini/web/tex/<nome>.jpg (colore) e <nome>-n.jpg (normal OpenGL), 512 px,
e aggiorna CREDITI.txt. Serve ffmpeg nel PATH.
"""
import json, subprocess, tempfile, urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent.parent / 'gli-inquilini' / 'web' / 'tex'
# nome nel gioco -> asset Poly Haven
ASSETS = {
    'muro': 'plastered_wall_02',
    'muro-vecchio': 'blue_plaster_weathered',
    'pavimento': 'dirty_tiles',
    'legno': 'brown_planks_04',
    'pietra': 'concrete_floor_worn_001',
    'metallo': 'rusty_metal_02',
    'soffitto': 'grey_plaster_03',
}
UA = {'User-Agent': 'gli-inquilini-texture-fetch'}


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    credits = ['Texture da Poly Haven (https://polyhaven.com), licenza CC0 1.0 (pubblico dominio).', '']
    with tempfile.TemporaryDirectory() as tmp:
        for name, asset in ASSETS.items():
            files = json.loads(get(f'https://api.polyhaven.com/files/{asset}'))
            for kind, suffix in (('Diffuse', ''), ('nor_gl', '-n')):
                url = files[kind]['1k']['jpg']['url']
                src = Path(tmp) / f'{name}{suffix}.jpg'
                src.write_bytes(get(url))
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(src), '-vf', 'scale=512:512',
                                '-q:v', '4', str(OUT / f'{name}{suffix}.jpg')], check=True)
            credits.append(f'{name}: {asset} — https://polyhaven.com/a/{asset}')
            print(name, asset)
    (OUT / 'CREDITI.txt').write_text('\n'.join(credits) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
