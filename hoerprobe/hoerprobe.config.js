// Alles, was sich je Werkstatt ändert, steht in dieser Datei.
// Nach jeder Änderung: npm run pruefen, dann npm run build.

export default {
  // true: Beispiel-Geräusche zum Ausprobieren, Hinweis „Demo“ und Beispielpreise.
  // Für die Auslieferung an eine Werkstatt auf false stellen.
  demo: true,

  betrieb: {
    name: 'Werkstatt Muster',
    ort: 'Wien',
    adresse: 'Musterstraße 1, 1100 Wien',
    telefon: '+43 1 000 00 00',
    email: 'werkstatt@example.com',
    // Mit Ländervorwahl, z. B. '+43 660 1234567'. Leer lassen, wenn es keinen WhatsApp-Knopf geben soll.
    whatsapp: '+43 660 0000000',
    oeffnungszeiten: 'Mo–Fr 7:30–17:00',
    website: 'https://example.com',
    impressum: 'https://example.com/impressum',
    datenschutz: 'https://example.com/datenschutz',
  },

  farben: {
    // Knöpfe und das markierte Bauteil. Die Schriftfarbe darauf (hell oder dunkel) wird automatisch gewählt.
    akzent: '#FF5A1F',
    // 'dunkel' oder 'hell'. Hell passt meist besser, wenn der Check in eine helle Website eingebettet wird.
    thema: 'dunkel',
  },

  anfrage: {
    // Leer: ohne Server. Die Anfrage geht über das E-Mail-Programm oder WhatsApp des Kunden.
    // '/api/anfrage': über die beiliegende Funktion (Vercel), mit der Aufnahme als Anhang. Siehe README.
    endpunkt: '',
    // Was nach der Anfrage passiert, in der Reihenfolge der Werkstatt
    ablauf: [
      'Wir melden uns bei Ihnen und vereinbaren einen Termin.',
      'Wir hören uns das Geräusch bei einer kurzen Probefahrt selbst an.',
      'Vor jeder Reparatur besprechen wir den Preis mit Ihnen.',
    ],
  },

  // Websites, auf denen der Check per iframe eingebettet werden darf (nur Ursprung, ohne Pfad),
  // z. B. ['https://www.werkstatt-muster.at']. Danach: npm run vercel (schreibt vercel.json).
  einbetten: [],

  // Richtwerte in Euro inkl. MwSt. für Teile und Arbeit, [von, bis]. null = keine Preisangabe zeigen.
  // Diese Werte sind Beispiele: Die Werkstatt muss sie selbst festlegen.
  preise: {
    gleichlaufgelenk: [220, 550],
    radlager: [180, 420],
    bremsbelag: [120, 260],
    bremsscheibe: [280, 560],
    keilriemen: [90, 260],
    koppelstange: [90, 220],
  },
};
