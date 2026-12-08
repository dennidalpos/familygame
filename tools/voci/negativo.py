"""Copione e voci di «Il negativo». Usato da genera.py --gioco negativo."""

# La sposa: voce da grammofono, un po' acuta, con un tremolio leggero in una sala grande.
# Gli invitati: un coro di tre voci abbassate e sfasate, come una folla che parla insieme.
VOICES = {
    'sposa': {
        'model': 'it_IT-paola-medium', 'rate': 22050,
        'piper': ['--length-scale', '1.12', '--noise-scale', '0.75', '--noise-w-scale', '0.9', '--sentence-silence', '0.4'],
        'filter': (
            '[0:a]asetrate={r}*1.04,aresample=44100,atempo=0.97,highpass=f=240,lowpass=f=5200,'
            'vibrato=f=4.5:d=0.06,equalizer=f=1800:t=q:w=1:g=3,acompressor=threshold=-20dB:ratio=3[dry];'
            '[dry]asplit=2[a][b];[b]aecho=0.8:0.6:60|120|240:0.3|0.2|0.12,lowpass=f=2800[wet];'
            '[a][wet]amix=inputs=2:weights=1 0.6:normalize=0,apad=pad_dur=0.6,loudnorm=I=-16:TP=-1.5:LRA=9[out]'
        ),
    },
    'invitati': {
        'model': 'it_IT-riccardo-x_low', 'rate': 16000,
        'piper': ['--length-scale', '1.2', '--noise-scale', '0.7', '--noise-w-scale', '0.9', '--sentence-silence', '0.45'],
        'filter': (
            '[0:a]aresample=44100,asplit=3[x][y][z];'
            '[x]asetrate=44100*0.84,aresample=44100,atempo=1.19[a];'
            '[y]asetrate=44100*0.93,aresample=44100,atempo=1.075,adelay=35|35[b];'
            '[z]asetrate=44100*1.05,aresample=44100,atempo=0.952,adelay=70|70,volume=0.6[c];'
            '[a][b][c]amix=inputs=3:weights=1 0.8 0.5:normalize=0,highpass=f=90,lowpass=f=4600,'
            'acompressor=threshold=-22dB:ratio=4,aecho=0.8:0.55:80|170:0.3|0.18,apad=pad_dur=0.8,loudnorm=I=-16:TP=-1.5:LRA=9[out]'
        ),
    },
}

# Le zone devono coincidere con zones/zona() in web/negativo/mappa.js (lo verifica negativo.test.js).
ZONES = {
    'Salone': 'nel salone', 'Cucine': 'nelle cucine', 'Giardino': 'in giardino',
    'Camera degli sposi': 'nella camera degli sposi', 'Scalone': 'sullo scalone',
    'Cantina': 'in cantina', 'Camera oscura': 'nella camera oscura',
}


def slug(s):
    return s.lower().replace(' ', '-')


def script():
    lines = {
        # Fotografo: la sposa, sua sorella, gli parla all'orecchio.
        'f-inizio': ('sposa', "Sorellina, fai le foto a tutti. A tutti, hai capito? Anche a quello che nessuno ha invitato. Quando lo guardi, si ferma."),
        'f-vicino-foto': ('sposa', "Era lì. Nella foto c'era. Ma troppo lontano: avvicinati."),
        'f-mancato': ('sposa', 'Niente. Solo invitati. Conta le facce: ce n’è una in più.'),
        'f-negativo1': ('sposa', 'Uno. L’hai preso. Adesso è sulla pellicola, e la pellicola non dimentica.'),
        'f-negativo2': ('sposa', 'Due. Ancora uno, e torna da dove è venuto.'),
        'f-mano1': ('sposa', 'Ti ha presa per mano. Hai sentito com’è fredda? Non lasciarti portare.'),
        'f-mano2': ('sposa', 'Due volte. Nelle ultime foto sei sempre più sfocata.'),
        'f-pellicola': ('sposa', 'Ti restano poche pose. Scendi in camera oscura: c’è un rullino nuovo.'),
        'f-sviluppo': ('sposa', 'Ecco i negativi. Guarda bene: in ogni foto c’è uno di troppo.'),
        'f-fermo': ('sposa', 'Non restare ferma. Lui si muove solo quando non guardi.'),
        'f-passi': ('sposa', 'Sta correndo. Dietro di te.'),
        'f-vicino': ('sposa', 'È vicino. Non voltarti di scatto: voltati piano, e scatta.'),
        'f-ultimo': ('sposa', 'Un minuto. Poi si spengono le luci e si balla.'),
        'f-vinto': ('sposa', 'Tre negativi. Domani, sull’album, lui non ci sarà. Ci sarai tu.'),
        'f-perso': ('sposa', 'Adesso siamo tutti nella foto di gruppo. Sorridi. Per sempre.'),
        'f-chiama1': ('sposa', 'Hai visto lo zio? Era seduto al tavolo sette. Ma il tavolo sette non esiste.'),
        'f-chiama2': ('sposa', 'Il fotografo vero è arrivato tardi. Dice che tu non eri nell’elenco.'),
        'f-chiama3': ('sposa', 'Mi tieni il velo? Ho freddo alle mani. Tu no?'),
        # Ospite: gli invitati parlano con una voce sola.
        'o-inizio': ('invitati', 'Sei tornato al matrimonio. Nessuno ti ha visto entrare. Stai fermo quando lei guarda. Muoviti quando si volta.'),
        'o-guardato': ('invitati', 'Ti guarda. Non respirare. Sei una delle tante facce della festa.'),
        'o-mano1': ('invitati', 'Una mano. La sua è calda. Ancora due, e resterà con te.'),
        'o-mano2': ('invitati', 'Due. Adesso trema quando scatta.'),
        'o-negativo1': ('invitati', 'Ti ha fotografato. Brucia. Per qualche secondo nessuno ti ferma: allontanati.'),
        'o-negativo2': ('invitati', 'Due volte sulla pellicola. Ancora una, e ti cancellano dalla festa.'),
        'o-lampo': ('invitati', 'Un lampo. Lei è da quella parte.'),
        'o-vicina': ('invitati', 'È vicina. Mettiti alle sue spalle.'),
        'o-ultimo': ('invitati', 'Un minuto. Poi la foto di gruppo, e tu sarai al centro.'),
        'o-vinto': ('invitati', 'Ti tiene per mano. Adesso nelle foto ci sei tu, e lei non c’è più.'),
        'o-perso': ('invitati', 'Tre negativi. Ti hanno sviluppato. Domani sarai solo una macchia sull’album.'),
        'o-chiama1': ('invitati', 'Nessuno si ricorda il tuo nome. Ma tutti hanno messo da parte una fetta di torta per te.'),
        'o-chiama2': ('invitati', 'Le altre foto ti chiamano. Ci sei già in trentasei.'),
        'o-sviluppo': ('invitati', 'È scesa in camera oscura. Ti sta cercando nei negativi.'),
        'o-pellicola': ('invitati', 'Le restano poche pose. Falle sprecare.'),
    }
    for z, where in ZONES.items():
        lines[f'f-luogo-{slug(z)}'] = ('sposa', f'Una candela si è spenta {where}. È là.')
        lines[f'o-luogo-{slug(z)}'] = ('invitati', f'La sposa la chiama {where}. Lei risponde sempre.')
    return lines
