"""Copione e voci di «Fuori onda». Usato da genera.py --gioco onda."""

# L'ascoltatrice: al telefono in diretta, banda telefonica stretta, un filo di distorsione.
# La casa: la stessa voce, ma dall'interno delle stanze, lenta e con il riverbero delle pareti.
# La regia: il tecnico in cuffia, asciutto, vicino al microfono.
VOICES = {
    'telefono': {
        'model': 'it_IT-paola-medium', 'rate': 22050,
        'piper': ['--length-scale', '1.08', '--noise-scale', '0.7', '--noise-w-scale', '0.85', '--sentence-silence', '0.4'],
        'filter': (
            '[0:a]aresample=44100,highpass=f=380,lowpass=f=3200,'
            'acrusher=bits=11:mix=0.18,acompressor=threshold=-22dB:ratio=5,volume=1.3,'
            'apad=pad_dur=0.6,loudnorm=I=-17:TP=-1.5:LRA=8[out]'
        ),
    },
    'casa': {
        'model': 'it_IT-paola-medium', 'rate': 22050,
        'piper': ['--length-scale', '1.25', '--noise-scale', '0.8', '--noise-w-scale', '0.9', '--sentence-silence', '0.55'],
        'filter': (
            '[0:a]asetrate={r}*0.93,aresample=44100,atempo=1.04,highpass=f=120,lowpass=f=5200,'
            'acompressor=threshold=-20dB:ratio=3[dry];'
            '[dry]asplit=2[a][b];[b]aecho=0.8:0.75:90|210|430:0.35|0.25|0.15,lowpass=f=2600[wet];'
            '[a][wet]amix=inputs=2:weights=0.8 0.8:normalize=0,apad=pad_dur=0.8,loudnorm=I=-18:TP=-1.5:LRA=9[out]'
        ),
    },
    'regia': {
        'model': 'it_IT-riccardo-x_low', 'rate': 16000,
        'piper': ['--length-scale', '1.0', '--noise-scale', '0.6', '--noise-w-scale', '0.8', '--sentence-silence', '0.3'],
        'filter': (
            '[0:a]aresample=44100,highpass=f=90,lowpass=f=7000,'
            'acompressor=threshold=-20dB:ratio=3,apad=pad_dur=0.5,loudnorm=I=-16:TP=-1.5:LRA=7[out]'
        ),
    },
}

# Devono coincidere con gestures in web/onda/mappa.js (lo verifica onda.test.js).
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
        'c-inizio': ('regia', 'Siamo in onda. Sono le tre e diciassette. Gira la manopola: ogni banda è una stanza di casa tua. Dove l’ago si alza, c’è qualcuno che si muove.'),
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
        'c-vinto': ('regia', 'Alba. Chiudiamo. La linea è di nuovo staccata. Come da undici anni.'),
        'c-perso': ('regia', 'Ha finito. Ha preso il tuo posto. Domani sera, in onda, ci va la voce al telefono.'),
        'c-zero': ('regia', 'Nessun silenzio in canna. Rispondi alle chiamate.'),
        # L'ascoltatrice al telefono, per il conduttore.
        'c-chiama': ('telefono', 'Pronto? Sono io. Ti chiamo da casa tua. Ti racconto cosa succede, minuto per minuto.'),
        'c-risposta1': ('telefono', 'Pronto, sono in onda? Volevo dedicare una canzone a una persona che non torna a casa.'),
        'c-risposta2': ('telefono', 'Le chiavi le hai lasciate sul mobile dell’ingresso. Come sempre.'),
        'c-risposta3': ('telefono', 'Non ti ho mai sentito così da vicino. Hai la voce stanca.'),
        'c-quattro': ('telefono', 'Ha quasi finito. Manca solo una cosa, e la casa è sua.'),
        # La presenza: la voce dentro le stanze.
        'p-inizio': ('casa', 'Questa è casa tua, quella vera. Chi conduce è in radio, ma ascolta. Fai quello che racconto, stanza per stanza. Quattro gesti, e la casa ti riconosce.'),
        'p-gesto': ('casa', 'Così. In radio l’hanno sentito. Hanno sentito tutto.'),
        'p-conta1': ('casa', 'Ne mancano tre.'),
        'p-conta2': ('casa', 'Ancora due.'),
        'p-conta3': ('casa', 'L’ultimo. Poi non dovrai più uscire.'),
        'p-ascolta': ('casa', 'Ti sta cercando. La manopola è sulla tua stanza. Muoviti piano, o esci.'),
        'p-silenzio': ('casa', 'Arriva il silenzio. Esci da quella stanza. Subito.'),
        'p-colpo1': ('casa', 'Ti ha fatto tacere. Ricomincia dal corridoio.'),
        'p-colpo2': ('casa', 'Due volte. Ancora una, e torni nella linea staccata.'),
        'p-scampato': ('casa', 'Il silenzio è passato accanto. Non era la tua stanza.'),
        'p-fuori': ('casa', 'La radio tace. Adesso non ti sente nessuno. Fai in fretta.'),
        'p-ultimo': ('casa', 'Sta per albeggiare. Alla luce non si può.'),
        'p-vinto': ('casa', 'Fatto. La casa è tua. Quando torna dalla radio, troverà la tavola apparecchiata.'),
        'p-perso': ('casa', 'È l’alba. Torna nel telefono. Riproveremo domani notte, alle tre e diciassette.'),
        'p-chiama1': ('casa', 'Il frigo ronza come allora. Nessuno l’ha mai spento.'),
        'p-chiama2': ('casa', 'Sul calendario è ancora il mese di undici anni fa.'),
    }
    for i, text in enumerate(GESTI):
        lines[f'c-gesto-{i}'] = ('telefono', text)
    for i, text in enumerate(COSE):
        lines[f'p-cosa-{i}'] = ('casa', text)
    return lines
