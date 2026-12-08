"""Copione e voci di «La bassa marea». Usato da genera.py --gioco marea."""

# La figlia: voce acuta, lontana, come chiamata dall'altra parte di una spiaggia vuota.
# Il banditore: altoparlante della festa, banda stretta, un po' saturo, con l'eco del porto.
VOICES = {
    'figlia': {
        'model': 'it_IT-paola-medium', 'rate': 22050,
        'piper': ['--length-scale', '1.1', '--noise-scale', '0.8', '--noise-w-scale', '0.9', '--sentence-silence', '0.4'],
        'filter': (
            '[0:a]asetrate={r}*1.2,aresample=44100,atempo=0.86,highpass=f=200,lowpass=f=6500,'
            'acompressor=threshold=-20dB:ratio=3[dry];'
            '[dry]asplit=2[a][b];[b]aecho=0.8:0.7:180|390|720:0.3|0.22|0.14,lowpass=f=2400[wet];'
            '[a][wet]amix=inputs=2:weights=0.85 0.7:normalize=0,apad=pad_dur=0.8,loudnorm=I=-17:TP=-1.5:LRA=9[out]'
        ),
    },
    'banditore': {
        'model': 'it_IT-riccardo-x_low', 'rate': 16000,
        'piper': ['--length-scale', '1.05', '--noise-scale', '0.7', '--noise-w-scale', '0.85', '--sentence-silence', '0.35'],
        'filter': (
            '[0:a]aresample=44100,asetrate=44100*0.94,aresample=44100,atempo=1.064,'
            'highpass=f=420,lowpass=f=3400,acrusher=bits=10:mix=0.25,'
            'acompressor=threshold=-24dB:ratio=6,volume=1.4,'
            'aecho=0.8:0.6:240|520:0.32|0.18,apad=pad_dur=0.8,loudnorm=I=-16:TP=-1.5:LRA=8[out]'
        ),
    },
}

# Devono coincidere con houses/zones/zona() in web/marea/mappa.js (lo verifica marea.test.js).
HOUSES = [('Anna', 'la scarpetta rossa'), ('Tobia', 'il quaderno'), ('Lia', 'il nastro'),
          ('Nino', 'il fischietto'), ('Ester', 'la conchiglia'), ('Pio', 'il biglietto della lotteria')]
ZONES = {
    'Riva': 'sulla riva', 'Canale': 'in un canale', 'Faro': 'sotto il faro',
    'Ponente': 'sul fondale a ponente', 'Levante': 'sul fondale a levante', 'Secca': 'sulla secca, in mezzo al fondale',
}
for child, _ in HOUSES:
    ZONES[f'Casa di {child}'] = f'nella casa di {child}'


def slug(s):
    return s.lower().replace(' ', '-')


def script():
    lines = {
        # Genitore: la figlia lo chiama dalla riva.
        'g-inizio': ('figlia', 'Sono io. Ti hanno lasciato sul fondo, dove prima c’era il mare. Prendi tre cose dalle case dei bambini, e torna a riva prima che torni l’acqua.'),
        'g-conta1': ('figlia', 'Ancora due.'),
        'g-conta2': ('figlia', 'Ancora una.'),
        'g-tre': ('figlia', 'Basta così. Adesso torna a riva. Corri verso le luci della festa, sali da una scaletta.'),
        'g-marea': ('figlia', 'Senti? L’acqua torna. Viene dal faro. Sbrigati.'),
        'g-vicino': ('figlia', 'La lanterna. È qui vicino. Non farti vedere.'),
        'g-presa1': ('figlia', 'Ti ha preso. Ma la nebbia ti copre, per poco, e non lasci impronte. Scappa.'),
        'g-presa2': ('figlia', 'Due. Ancora una, e resti qui, a tavola con gli altri.'),
        'g-fermo': ('figlia', 'Non restare fermo. Il banditore chiama il tuo posto.'),
        'g-canale': ('figlia', 'La campana. Un canale si riempie. Giralo, o passa nell’acqua, piano.'),
        'g-ultimo': ('figlia', 'Un minuto. L’acqua è già alle caviglie.'),
        'g-salvo': ('figlia', 'Sei a riva. Tienimi la mano. Il biglietto lo strappo io.'),
        'g-perso': ('figlia', 'L’acqua è salita. Siediti. La tavola è apparecchiata anche per te.'),
        'g-chiama1': ('figlia', 'Mi hanno messo il vestito della festa. Dicono che stasera tocca a te.'),
        'g-chiama2': ('figlia', 'Le case sono ancora calde. Come se fossero usciti un attimo.'),
        'g-chiama3': ('figlia', 'Non guardare il faro. Il faro conta quelli che lo guardano.'),
        # Paese: il banditore della lotteria parla all'altoparlante.
        'p-inizio': ('banditore', 'Il numero estratto è sceso sul fondale. Riportalo al mare. Tre colpi, prima che risalga sulla riva.'),
        'p-impronte': ('banditore', 'Segui le impronte nella sabbia bagnata. Spariscono in fretta. Nell’acqua non restano.'),
        'p-preso': ('banditore', 'Ha preso qualcosa da una casa. I bambini non vogliono.'),
        'p-tre': ('banditore', 'Ha tre nomi in tasca. Torna verso la riva. Aspettalo alle scalette.'),
        'p-marea': ('banditore', 'La marea torna. Il mare viene a riprenderselo.'),
        'p-presa1': ('banditore', 'Un colpo. La nebbia lo nasconde per qualche secondo. Ascolta l’acqua.'),
        'p-presa2': ('banditore', 'Due. Il mare ha fame.'),
        'p-campana': ('banditore', 'Hai suonato la campana della festa. Il canale più vicino si riempie.'),
        'p-passi': ('banditore', 'Corre. Senti lo sciacquio?'),
        'p-ultimo': ('banditore', 'Un minuto. Il paese guarda dalle finestre.'),
        'p-vinto': ('banditore', 'Il mare ringrazia. Sarà una buona stagione.'),
        'p-perso': ('banditore', 'È salito sulla riva. Quest’anno il mare resterà a mani vuote. E allora verrà a prenderne due.'),
        'p-colpi': ('banditore', 'Non c’è fretta. Il fondale è grande, ma la marea è più grande.'),
    }
    for i, (child, thing) in enumerate(HOUSES):
        lines[f'g-cosa{i}'] = ('figlia', f'Hai preso {thing} di {child}. A casa sua lo aspettano ancora per cena.')
    for z, where in ZONES.items():
        lines[f'p-luogo-{slug(z)}'] = ('banditore', f'Attenzione. Il numero estratto si trova {where}.')
    return lines
