"""Copione e voci di «La bassa marea». Usato da genera.py --gioco marea."""

from genera import ELSA, GIUSEPPE

VOICES = {
    'figlia': dict(voce=ELSA, rate='-6%', pitch='+16Hz', fx='intima'),
    'banditore': dict(voce=GIUSEPPE, rate='-6%', pitch='-3Hz', fx='altoparlante'),
}

# Devono coincidere con houses/zones/zona() in app/web/marea/mappa.js (lo verifica marea.test.js).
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
        'g-inizio': ('figlia', 'Hanno estratto il mio numero. Portami tre oggetti con i nomi dei bambini: li leggerò davanti a tutto il paese.'),
        'g-conta1': ('figlia', 'Ancora due.'),
        'g-conta2': ('figlia', 'Ancora una.'),
        'g-tre': ('figlia', 'Sono alla scaletta della festa. Vedrai la mia lampada. Portami le loro cose.'),
        'g-marea': ('figlia', 'Senti? L’acqua torna. Viene dal faro. Sbrigati.'),
        'g-vicino': ('figlia', 'La lanterna. È qui vicino. Non farti vedere.'),
        'g-presa1': ('figlia', 'Ti ha preso. Ma la nebbia ti copre, per poco, e non lasci impronte. Scappa.'),
        'g-presa2': ('figlia', 'Due. Ancora una, e resti qui, a tavola con gli altri.'),
        'g-fermo': ('figlia', 'Non restare fermo. Il banditore chiama il tuo posto.'),
        'g-canale': ('figlia', 'La campana. Un canale si riempie. Giralo, o passa nell’acqua, piano.'),
        'g-ultimo': ('figlia', 'Un minuto. L’acqua è già alle caviglie.'),
        'g-salvo': ('figlia', 'Mi hanno sentita tutti. Nessuno ha il coraggio di estrarre un altro numero.'),
        'g-perso': ('figlia', 'Dalla riva non ti vedo più. Il banditore ha già ripiegato il mio biglietto.'),
        'g-chiama1': ('figlia', 'Mi hanno messo il vestito della festa. Dicono che stasera tocca a me.'),
        'g-chiama2': ('figlia', 'Le case sono ancora calde. Come se fossero usciti un attimo.'),
        'g-chiama3': ('figlia', 'Non guardare il faro. Il faro conta quelli che lo guardano.'),
        # Paese: il banditore della lotteria parla all'altoparlante.
        'p-inizio': ('banditore', 'Le famiglie aspettano sulla riva. Se vedono quegli oggetti, sapranno cosa abbiamo fatto.'),
        'p-impronte': ('banditore', 'Segui le impronte nella sabbia bagnata. Spariscono in fretta. Nell’acqua non restano.'),
        'p-preso': ('banditore', 'Ha preso qualcosa da una casa. I bambini non vogliono.'),
        'p-tre': ('banditore', 'Sua figlia lo aspetta alla scaletta con una lampada. È lì che porterà le prove.'),
        'p-marea': ('banditore', 'La marea torna. Il mare viene a riprenderselo.'),
        'p-presa1': ('banditore', 'Un colpo. La nebbia lo nasconde per qualche secondo. Ascolta l’acqua.'),
        'p-presa2': ('banditore', 'Due. Il mare ha fame.'),
        'p-campana': ('banditore', 'Hai suonato la campana della festa. Il canale più vicino si riempie.'),
        'p-passi': ('banditore', 'Corre. Senti lo sciacquio?'),
        'p-ultimo': ('banditore', 'Un minuto. Il paese guarda dalle finestre.'),
        'p-vinto': ('banditore', 'Il mare ringrazia. Sarà una buona stagione.'),
        'p-perso': ('banditore', 'Le famiglie hanno riconosciuto gli oggetti. Chiudi il sacchetto. La festa è finita.'),
        'p-colpi': ('banditore', 'Non c’è fretta. Il fondale è grande, ma la marea è più grande.'),
    }
    memories = [
        "Anna. La scarpetta ha ancora la fibbia che le aggiustò suo padre.",
        "Tobia. Sul quaderno aveva scritto la data della prossima festa.",
        "Lia. Riconosco il nastro. Sua madre ne porta ancora uno uguale.",
        "Nino. Con quel fischietto chiamava le barche quando rientravano.",
        "Ester. Aveva inciso il suo nome dentro la conchiglia.",
        "Pio. Sul suo biglietto c’è il mio stesso numero.",
    ]
    for i, memory in enumerate(memories):
        lines[f'g-cosa{i}'] = ('figlia', memory)
    for z, where in ZONES.items():
        lines[f'p-luogo-{slug(z)}'] = ('banditore', f'Attenzione. Il numero estratto si trova {where}.')
    return lines
