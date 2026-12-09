"""Copione e voci di «Fuori onda». Usato da genera.py --gioco onda."""

from genera import DIEGO, ELSA, ISABELLA

VOICES = {
    'casa': dict(voce=ELSA, rate='-16%', pitch='-8Hz', fx='casa'),
    'telefono': dict(voce=ISABELLA, rate='-8%', pitch='-2Hz', fx='telefono'),
    'regia': dict(voce=DIEGO, rate='+2%', pitch='+0Hz', fx='cuffia'),
}

# Devono coincidere con gestures in app/web/onda/mappa.js (lo verifica onda.test.js).
GESTI = [
    'Adesso è in cucina. Ha acceso il gas. La fiamma è blu, piccola, come la lasci tu.',
    'È in soggiorno. Apparecchia per due. Il tuo piatto, e quello di fronte.',
    'È in camera. Sul letto, dalla tua parte. Il cuscino è ancora caldo.',
    'In bagno. L’acqua della vasca scorre. Sta guardando lo specchio appannato.',
    'All’ingresso. Ha chiuso la porta a chiave. Da dentro. Due giri.',
    'Sul balcone. Stende la tua camicia, quella del primo appuntamento.',
]
COSE = [
    'Accendi il gas, in cucina.', 'Apparecchia per due, in soggiorno.', 'Sdraiati dalla sua parte del letto, in camera.',
    'Apri l’acqua della vasca, in bagno.', 'Chiudi a chiave la porta, all’ingresso.', 'Stendi la sua camicia, sul balcone.',
]


def script():
    lines = {
        # Conduttore: la regia in cuffia.
        'c-inizio': ('regia', 'È ripartito il nastro delle tre e diciassette. Cerca sull’ago la stanza che si sente nella registrazione.'),
        'c-silenzio': ('regia', 'Silenzio in onda. Tre, due…'),
        'c-colpo1': ('regia', 'Preso. L’ago è caduto. Qualunque cosa fosse, è tornata nel corridoio.'),
        'c-colpo2': ('regia', 'Due. Ancora un silenzio, e stanotte la casa resta tua.'),
        'c-mancato': ('regia', 'Niente. Silenzio sprecato. Non era lì.'),
        'c-linea1': ('regia', 'Linea uno. Rispondi.'),
        'c-linea2': ('regia', 'Linea due che squilla.'),
        'c-linea3': ('regia', 'Linea tre. Muoviti, è in attesa.'),
        'c-persa': ('regia', 'Hai lasciato squillare. Il ponte radio è saltato. Per dieci secondi siamo ciechi.'),
        'c-segnale': ('regia', 'Il segnale è tornato.'),
        'c-ultimo': ('regia', 'Un minuto all’alba. Tieni la diretta.'),
        'c-vinto': ('regia', 'La spia si è spenta. Sul nastro è rimasto solo il fruscio della stanza vuota.'),
        'c-perso': ('regia', 'Ha finito. Ha preso il tuo posto. Domani sera, in onda, ci va la voce al telefono.'),
        'c-zero': ('regia', 'Nessun silenzio in canna. Rispondi alle chiamate.'),
        # L'ascoltatrice al telefono, per il conduttore.
        'c-chiama': ('telefono', 'Ascolta il rumore sotto la mia voce. È casa tua, undici anni fa.'),
        'c-risposta1': ('telefono', 'Ti sento ai fornelli. Ti richiamai quella sera, ricordi?'),
        'c-risposta2': ('telefono', 'Avevi preparato due posti. Il mio piatto è ancora lì.'),
        'c-risposta3': ('telefono', 'Ho ancora la tua chiave. Senti come gira nella toppa?'),
        'c-quattro': ('telefono', 'Ha quasi finito. Manca solo una cosa, e la casa è sua.'),
        # La presenza: la voce dentro le stanze.
        'p-inizio': ('casa', 'Quella sera lasciasti due piatti sul tavolo. Rifacciamo le cose in ordine, come sono incise sul nastro.'),
        'p-conta1': ('casa', 'Così. In radio l’hanno sentito. Ne mancano tre.'),
        'p-conta2': ('casa', 'Ancora due.'),
        'p-conta3': ('casa', 'L’ultimo. Poi non dovrai più uscire.'),
        'p-ascolta': ('casa', 'Ti sta cercando. La manopola è sulla tua stanza. Muoviti piano, o esci.'),
        'p-silenzio': ('casa', 'Arriva il silenzio. Esci da quella stanza. Subito.'),
        'p-colpo1': ('casa', 'Ti ha fatto tacere. Ricomincia dal corridoio.'),
        'p-colpo2': ('casa', 'Due volte. Ancora una, e torni nella linea staccata.'),
        'p-scampato': ('casa', 'Il silenzio è passato accanto. Non era la tua stanza.'),
        'p-fuori': ('casa', 'La radio tace. Adesso non ti sente nessuno. Fai in fretta.'),
        'p-ultimo': ('casa', 'Sta per albeggiare. Alla luce non si può.'),
        'p-vinto': ('casa', 'La porta scatta. Stavolta sei tu ad aspettare che rientri. Puoi spegnere la radio.'),
        'p-perso': ('casa', 'Il nastro si è fermato. La chiave è ancora tua, ma questa porta non la riconosce più.'),
        'p-chiama1': ('casa', 'Il frigo ronza come allora. Nessuno l’ha mai spento.'),
        'p-chiama2': ('casa', 'Sul calendario è ancora il mese di undici anni fa.'),
    }
    for i, text in enumerate(GESTI):
        lines[f'c-gesto-{i}'] = ('telefono', text)
    for i, text in enumerate(COSE):
        lines[f'p-cosa-{i}'] = ('casa', text)
    return lines
