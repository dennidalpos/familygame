"""Copione e voci di «Il negativo». Usato da genera.py --gioco negativo."""

from genera import ELSA, GIUSEPPE

VOICES = {
    'sposa': dict(voce=ELSA, rate='-10%', pitch='-2Hz', fx='intima'),
    'invitati': dict(voce=GIUSEPPE, rate='-12%', pitch='-5Hz', fx='coro', coro=[(-3, 19, .5), (3, 33, .4), (-8, 27, .28)]),
}

# Le zone devono coincidere con zones/zona() in app/web/negativo/mappa.js (lo verifica negativo.test.js).
ZONES = {
    'Salone': 'nel salone', 'Cucine': 'nelle cucine', 'Giardino': 'in giardino',
    'Camera degli sposi': 'nella camera degli sposi', 'Scalone': 'sullo scalone',
    'Cantina': 'in cantina', 'Camera oscura': 'nella camera oscura',
}


def slug(s):
    return s.lower().replace(' ', '-')


def script():
    lines = {
        # Fotografa: la sposa, sua sorella, le parla all'orecchio.
        'f-provino': ('sposa', 'Ora hai il volto. Porta la pellicola in camera oscura, prima che prenda il tuo posto.'),
        'o-provino': ('invitati', 'Ha il tuo volto sul rullino. Raggiungila prima che lo sviluppi.'),
        'f-inizio': ('sposa', 'Manca una sedia, eppure nella foto sono seduti tutti. Trova l’intruso. Mi servono tre negativi.'),
        'f-vicino-foto': ('sposa', "Era lì. Nella foto c'era. Ma troppo lontano: avvicinati."),
        'f-mancato': ('sposa', 'Niente. Solo invitati. Conta le facce: ce n’è una in più.'),
        'f-negativo1': ('sposa', 'Sul primo negativo ha una giacca scura, fuori moda di dieci anni. Guarda le mani nella prossima foto.'),
        'f-negativo2': ('sposa', 'Al polso ha l’orologio di papà. Quello che mettemmo nella bara di nostro fratello. Ancora una foto, e avremo il volto.'),
        'f-mano1': ('sposa', 'Ti ha presa per mano. Hai sentito com’è fredda? Non lasciarti portare.'),
        'f-mano2': ('sposa', 'Due volte. Nelle ultime foto sei sempre più sfocata.'),
        'f-pellicola': ('sposa', 'Ti restano poche pose. Scendi in camera oscura: c’è un rullino nuovo.'),
        'f-sviluppo': ('sposa', 'Ecco i negativi. Guarda bene: in ogni foto c’è uno di troppo.'),
        'f-fermo': ('sposa', 'Non restare ferma. Lui si muove solo quando non guardi.'),
        'f-passi': ('sposa', 'Sta correndo. Dietro di te.'),
        'f-vicino': ('sposa', 'È vicino. Non voltarti di scatto: voltati piano, e scatta.'),
        'f-ultimo': ('sposa', 'Un minuto. Poi si spengono le luci e si balla.'),
        'f-vinto': ('sposa', 'Eccoti, accanto a me. Stavolta il tuo viso è rimasto sulla carta.'),
        'f-perso': ('sposa', 'Adesso siamo tutti nella foto di gruppo. Sorridi. Per sempre.'),
        'f-chiama1': ('sposa', 'Qualcuno si è seduto al tavolo sette. Ma il tavolo sette non esiste.'),
        'f-chiama2': ('sposa', 'Ha chiamato il fotografo: è ancora in autostrada. Dice di contarli tutti, in ogni foto.'),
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
        'o-perso': ('invitati', 'La carta si è asciugata. Non c’è più posto per te in quella fotografia.'),
        'o-chiama1': ('invitati', 'Nessuno si ricorda il tuo nome. Ma tutti hanno messo da parte una fetta di torta per te.'),
        'o-chiama2': ('invitati', 'Le altre foto ti chiamano. Ci sei già in trentasei.'),
        'o-sviluppo': ('invitati', 'È scesa in camera oscura. Ti sta cercando nei negativi.'),
        'o-pellicola': ('invitati', 'Le restano poche pose. Falle sprecare.'),
    }
    for z, where in ZONES.items():
        lines[f'f-luogo-{slug(z)}'] = ('sposa', f'Una candela si è spenta {where}. È là.')
        lines[f'o-luogo-{slug(z)}'] = ('invitati', f'La sposa la chiama {where}. Lei risponde sempre.')
    return lines
