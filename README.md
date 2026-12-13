# open cody

Website von Lazar Guskic (Webdesign für kleine Betriebe in Wien), live unter https://guskicstudio.vercel.app

Alle Texte, Bilder und der Code sind eigene Arbeit. Die Seite ist bewusst klein gehalten: reines HTML, CSS und etwa 9 KB JavaScript, ohne Tracking und ohne Cookies.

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
| `src/main.js` | alle Bewegungen und das Kontaktformular |
| `src/styles/` | Design: `main.css` lädt die anderen Dateien in fester Reihenfolge; `dunkel.css` ist eine schwarze Alternative und wird nicht geladen |
| `public/` | Bilder, Schriften, `boot.js`, `robots.txt`, `sitemap.xml`, `llms.txt`, `.well-known/security.txt` |
| `vercel.json` | Sicherheits-Header (CSP, HSTS), Weiterleitungen, Cache-Regeln |
| `scripts/fix404.mjs` | wird nach dem Build ausgeführt und setzt die Pfade der 404-Seite |

## Hinweise

- Das Kontaktformular sendet über Web3Forms an eine Gmail-Adresse. Der Zugangsschlüssel im Code ist dafür öffentlich vorgesehen.
- Ändert sich ein Bild unter `public/figuren/` oder `public/works/`, bekommt die Datei einen neuen Namen, weil Browser sie sieben Tage zwischenspeichern.
