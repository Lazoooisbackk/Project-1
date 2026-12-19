# Open codey

Website von Lazar Guskic (Webdesign für kleine Betriebe in Wien), live unter https://opencody.at (Domain bei INWX, gehostet bei Vercel; die alte Adresse guskicstudio.vercel.app leitet weiter)

Alle Texte, Bilder und der Code sind eigene Arbeit. Die Seite ist bewusst klein gehalten: reines HTML, CSS und etwa 14 KB JavaScript, ohne Tracking und ohne Cookies.

## Starten

Voraussetzung: Node 20 oder neuer.

```
npm install
npm run dev       # Entwicklung, http://localhost:5173
npm run build     # fertige Seite nach dist/
npm run preview   # dist/ lokal ansehen
```

Ein Push auf `main` baut die Seite auf Vercel (Hosting).

## Aufbau

| Datei oder Ordner | Inhalt |
| --- | --- |
| `index.html` | Startseite mit allen sichtbaren Texten |
| `impressum.html`, `datenschutz.html`, `404.html` | Unterseiten |
| `src/main.js` | alle Bewegungen und die Notiz im Abschnitt Kontakt |
| `src/projekt.js` | Abschnitt „Meine Arbeit“ (OUNJI): Bewegung beim Scrollen, Kiesel mit der Braue, „Klick mich.“ |
| `src/styles/` | Design: `main.css` lädt die anderen Dateien in fester Reihenfolge; `dunkel.css` ist eine schwarze Alternative und wird nicht geladen |
| `public/` | Bilder, Schriften, `boot.js`, `robots.txt`, `sitemap.xml`, `llms.txt`, `.well-known/security.txt` |
| `vercel.json` | Sicherheits-Header (CSP, HSTS), Weiterleitungen, Cache-Regeln |
| `scripts/fix404.mjs` | wird nach dem Build ausgeführt und setzt die Pfade der 404-Seite |

## Hinweise

- Die Notiz im Abschnitt Kontakt sendet über keinen Dienst: Der Knopf „Als E-Mail senden“ öffnet das E-Mail-Programm des Besuchers (mailto-Link), darunter steht die Adresse zum Kopieren.
- Der Start („über den Wolken“, mit dem DC Tower) steht in `src/styles/hero-himmel.css`, das Bild in `public/hero/`. Die Schrift dort ist Inter (SIL-Lizenz).
- Ändert sich ein Bild unter `public/figuren/` oder `public/works/`, bekommt die Datei einen neuen Namen, weil Browser sie sieben Tage zwischenspeichern.
