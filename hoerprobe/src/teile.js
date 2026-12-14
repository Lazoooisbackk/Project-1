// Texte zu jedem Bauteil: Ergebnis, Dringlichkeit und die Zeilen unter dem 3D-Modell.

export const DRINGLICHKEIT = {
  sofort: { label: 'Nicht weiterfahren', klasse: 'sofort' },
  bald: { label: 'Bald prüfen lassen', klasse: 'bald' },
  planen: { label: 'Beim nächsten Termin', klasse: 'planen' },
};

export const TEIL_INFO = {
  gleichlaufgelenk: {
    name: 'Äußeres Gleichlaufgelenk',
    ort: 'Antriebswelle, Gelenk an der Radseite',
    erklaerung: 'Das Gelenk überträgt die Kraft vom Getriebe auf das gelenkte Rad. Ist die Gummimanschette rissig, verliert es Fett, Schmutz kommt hinein und die Kugeln schlagen aus. Typisch ist ein Klicken beim Abbiegen und Anfahren.',
    dringlichkeit: 'bald',
    dringlichkeitText: 'Ein ausgeschlagenes Gelenk kann brechen. Dann fährt das Auto nicht mehr.',
    leistung: 'Gelenk oder Antriebswelle tauschen',
    szene: 'rad',
    ereignis: { art: 'klicks', label: 'Klicks' },
    bauteilKnopf: 'Nur Gelenk',
    abdeckung: 'Manschette',
    texte: {
      auto: 'Das Rad lenkt ein, die Welle dreht weiter. Die Gummimanschette deckt das Gelenk an der Radseite ab.',
      zerlegt: 'Von innen nach außen: Getriebeseitiges Gelenk, Welle, Manschette, äußeres Gelenk, Radnabe.',
      zusammen: 'Die Antriebswelle verbindet Getriebe und Rad. Das äußere Gelenk sitzt direkt an der Radnabe.',
      bauteil: 'Im Gelenk laufen sechs Stahlkugeln in einem Käfig. Jeder Lichtpuls ist ein Klick aus Ihrer Aufnahme.',
    },
  },
  radlager: {
    name: 'Radlager',
    ort: 'In der Radnabe',
    erklaerung: 'Das Radlager sitzt im Achsschenkel und lässt das Rad leicht drehen. Verschlissen brummt oder mahlt es, wird mit dem Tempo lauter und klingt in Links- und Rechtskurven oft unterschiedlich.',
    dringlichkeit: 'bald',
    dringlichkeitText: 'Ein defektes Lager wird heiß und kann im schlimmsten Fall blockieren.',
    leistung: 'Radlager tauschen',
    szene: 'rad',
    ereignis: { art: 'verlauf', quelle: 'tief', label: 'Brummen' },
    bauteilKnopf: 'Nur Lager',
    abdeckung: 'Gehäuse',
    texte: {
      auto: 'Das Rad dreht sich auf dem Radlager. Ist es verschlissen, brummt es und wird mit dem Tempo lauter.',
      zerlegt: 'Achsschenkel, Radlager, Radnabe und Bremsscheibe, auseinandergezogen.',
      zusammen: 'Das Radlager sitzt im Achsschenkel, die Radnabe dreht sich darin.',
      bauteil: 'Stahlkugeln zwischen Innen- und Außenring. Das Leuchten folgt dem Brummen in Ihrer Aufnahme.',
    },
  },
  bremsbelag: {
    name: 'Bremsbeläge',
    ort: 'Im Bremssattel',
    erklaerung: 'Viele Beläge haben einen Verschleißanzeiger: ein Blechstreifen, der quietscht, wenn der Belag fast aufgebraucht ist. Quietschen kann auch von Belägen kommen, die schwergängig sind.',
    dringlichkeit: 'bald',
    dringlichkeitText: 'Zeitnah prüfen lassen, bevor die Bremsscheibe Schaden nimmt.',
    leistung: 'Bremsbeläge tauschen (je Achse)',
    szene: 'rad',
    ereignis: { art: 'verlauf', quelle: 'ton', label: 'Quietschen' },
    bauteilKnopf: 'Nur Beläge',
    abdeckung: 'Sattel',
    texte: {
      auto: 'Beim Bremsen drückt der Sattel die Beläge gegen die Scheibe.',
      zerlegt: 'Bremssattel, zwei Beläge, Bremsscheibe und Radnabe, auseinandergezogen.',
      zusammen: 'Der Bremssattel umgreift die Scheibe. In ihm sitzen die beiden Beläge.',
      bauteil: 'Am Belag sitzt ein Verschleißanzeiger aus Blech. Das Leuchten folgt dem Quietschen in Ihrer Aufnahme.',
    },
  },
  bremsscheibe: {
    name: 'Bremsscheiben und Beläge',
    ort: 'Bremse am Rad',
    erklaerung: 'Schleift oder kratzt es beim Bremsen metallisch, ist der Belag oft bis auf die Trägerplatte abgenutzt. Dann reibt Metall auf Metall, die Scheibe wird beschädigt und die Bremse verliert an Wirkung.',
    dringlichkeit: 'sofort',
    dringlichkeitText: 'Wenn es beim Bremsen metallisch schleift, bitte nicht weiterfahren und die Bremse umgehend prüfen lassen.',
    leistung: 'Scheiben und Beläge tauschen (je Achse)',
    szene: 'rad',
    ereignis: { art: 'verlauf', quelle: 'hell', label: 'Schleifen' },
    bauteilKnopf: 'Nur Bremse',
    abdeckung: 'Sattel',
    texte: {
      auto: 'Beim Bremsen drückt der Sattel die Beläge gegen die Scheibe. Ist der Belag aufgebraucht, reibt Metall auf Metall.',
      zerlegt: 'Bremssattel, zwei Beläge, Bremsscheibe und Radnabe, auseinandergezogen.',
      zusammen: 'Die Scheibe dreht mit dem Rad. Riefen und ein Grat am Rand zeigen Verschleiß.',
      bauteil: 'Belag bis auf die Trägerplatte abgenutzt. Das Leuchten folgt dem Schleifen in Ihrer Aufnahme.',
    },
  },
  keilriemen: {
    name: 'Keilrippenriemen',
    ort: 'Riementrieb vorne am Motor',
    erklaerung: 'Der Riemen treibt Lichtmaschine, Klimakompressor und oft die Wasserpumpe an. Ist er alt oder zu locker, rutscht er durch und quietscht, besonders nach dem Kaltstart, bei Nässe oder mit eingeschalteter Klimaanlage.',
    dringlichkeit: 'bald',
    dringlichkeitText: 'Reißt der Riemen, lädt die Batterie nicht mehr. Je nach Motor fällt auch die Kühlung aus.',
    leistung: 'Riemen tauschen, Spannrolle prüfen',
    szene: 'riemen',
    ereignis: { art: 'verlauf', quelle: 'ton', label: 'Quietschen' },
    bauteilKnopf: 'Nur Riemen',
    abdeckung: null,
    texte: {
      auto: 'Ein Riemen treibt Lichtmaschine, Klimakompressor und Wasserpumpe an. Die Spannrolle hält ihn straff.',
      zerlegt: 'Riemenscheiben, Spannrolle und Riemen, auseinandergezogen.',
      zusammen: 'Der Riemen läuft von der Kurbelwelle über alle Nebenaggregate.',
      bauteil: 'Ein alter Riemen wird hart und rissig und rutscht durch. Das Leuchten folgt dem Quietschen in Ihrer Aufnahme.',
    },
  },
  koppelstange: {
    name: 'Koppelstange',
    ort: 'Zwischen Stabilisator und Federbein',
    erklaerung: 'Die Koppelstange verbindet den Stabilisator mit dem Federbein. Haben ihre Kugelgelenke Spiel, klappert oder poltert es über Bodenwellen und Kopfsteinpflaster.',
    dringlichkeit: 'planen',
    dringlichkeitText: 'Nicht dringend, aber das Auto neigt sich in Kurven stärker. Beim nächsten Termin tauschen lassen.',
    leistung: 'Koppelstange tauschen (je Seite)',
    szene: 'rad',
    ereignis: { art: 'schlaege', label: 'Schläge' },
    bauteilKnopf: 'Nur Koppelstange',
    abdeckung: 'Feder',
    texte: {
      auto: 'Das Rad federt ein, die Koppelstange nimmt den Stabilisator mit. Ausgeschlagene Gelenke klappern dabei.',
      zerlegt: 'Federbein, Koppelstange mit zwei Kugelgelenken und Stabilisator, auseinandergezogen.',
      zusammen: 'Die Koppelstange verbindet Stabilisator und Federbein.',
      bauteil: 'An beiden Enden sitzt ein Kugelgelenk. Hat es Spiel, schlägt es. Jeder Lichtpuls ist ein Schlag aus Ihrer Aufnahme.',
    },
  },
};

export const UNKLAR = {
  name: 'Keine eindeutige Zuordnung',
  erklaerung: 'Aus Aufnahme und Angaben lässt sich kein Bauteil sicher ableiten. Am besten hören wir es uns bei einer kurzen Probefahrt selbst an.',
};

// Beispiel-Geräusche im Demo-Modus, mit den typischen Antworten schon vorausgewählt
export const BEISPIELE = [
  { datei: 'gleichlaufgelenk.mp3', titel: 'Klicken beim Abbiegen', situationen: ['lenken', 'anfahren'], klang: 'klicken' },
  { datei: 'radlager.mp3', titel: 'Brummen bei Tempo', situationen: ['tempo'], klang: 'brummen' },
  { datei: 'bremsbelag.mp3', titel: 'Quietschen beim Bremsen', situationen: ['bremsen'], klang: 'quietschen' },
  { datei: 'bremsscheibe.mp3', titel: 'Schleifen beim Bremsen', situationen: ['bremsen'], klang: 'schleifen' },
  { datei: 'keilriemen.mp3', titel: 'Zirpen nach dem Kaltstart', situationen: ['kaltstart', 'stand'], klang: 'quietschen' },
  { datei: 'koppelstange.mp3', titel: 'Poltern über Bodenwellen', situationen: ['bodenwellen'], klang: 'poltern' },
];
