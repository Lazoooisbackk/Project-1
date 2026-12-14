# Hörprobe – Geräusch-Check für Kfz-Werkstätten

Ein Widget für die Website einer Werkstatt. Der Kunde nimmt das Geräusch seines Autos mit dem Handy auf (oder lädt eine Datei hoch), beantwortet zwei kurze Fragen und bekommt:

1. eine **Ersteinschätzung**, welches Bauteil wahrscheinlich dahintersteckt, mit Begründung und ehrlicher Sicherheit (höchstens 85 %),
2. das **Bauteil als interaktives 3D-Modell**, synchron zu seiner Aufnahme (jeder erkannte Klick oder Schlag leuchtet auf),
3. Dringlichkeit, Richtpreis der Werkstatt und den **kürzesten Weg zum Termin** (Formular, E-Mail oder WhatsApp).

Die Auswertung läuft komplett im Browser. Die Aufnahme verlässt das Gerät nur, wenn der Kunde eine Anfrage mit Aufnahme abschickt.

Erkannt werden sechs häufige Fälle: äußeres Gleichlaufgelenk, Radlager, Bremsbeläge, Bremsscheiben, Keilrippenriemen, Koppelstange. Passt nichts eindeutig, sagt der Check das offen und leitet zur Werkstatt weiter.

## Starten

Voraussetzung: Node 20 oder neuer.

```
npm install
npm run dev       # Entwicklung, http://localhost:5174
npm test          # Analyse, WAV, Anfrage-Funktion, Prüfskript
npm run build     # fertige Seite nach dist/
npm run preview   # dist/ lokal ansehen
```

Das Mikrofon funktioniert nur über https oder auf localhost.

## Für eine Werkstatt einrichten

Alles, was sich je Werkstatt ändert, steht in `hoerprobe.config.js`:

| Feld | Inhalt |
|---|---|
| `demo` | `true`: Beispiel-Geräusche, Hinweis „Demo“, Beispielpreise, `noindex`. Für die Werkstatt auf `false`. |
| `betrieb` | Name, Ort, Adresse, Telefon, E-Mail, WhatsApp, Öffnungszeiten, Website, Impressum, Datenschutz |
| `farben.akzent` | Akzentfarbe. Die Schrift darauf (hell/dunkel) wird automatisch gewählt, Text in Akzentfarbe wird bei Bedarf abgedunkelt bzw. aufgehellt. |
| `farben.thema` | `'dunkel'` oder `'hell'`. Für helle Websites der Werkstatt meist `'hell'`. |
| `anfrage.endpunkt` | leer: Anfrage über E-Mail-Programm oder WhatsApp des Kunden. `'/api/anfrage'`: über den Server, mit Aufnahme im Anhang. |
| `anfrage.ablauf` | Was nach der Anfrage passiert, in Sätzen der Werkstatt |
| `preise` | Richtpreise je Bauteil in Euro inkl. MwSt. `[von, bis]` oder `null` |
| `einbetten` | Websites, die den Check per iframe einbinden dürfen, z. B. `['https://www.werkstatt.at']` |

Danach:

```
npm run vercel    # schreibt vercel.json (Sicherheits-Header, erlaubte Einbettung)
npm run pruefen   # bricht ab, solange Platzhalter, ungültige Nummern oder fehlende Pflichtangaben drin sind
npm run build
```

Die Preise muss die Werkstatt selbst festlegen. Die Werte in der Vorlage sind Beispiele.

## Ausliefern

**Ohne Server (einfachste Variante):** Den Ordner `dist/` auf einen beliebigen Webspace mit https legen, auch bei einem österreichischen Hoster. Anfragen gehen dann über das E-Mail-Programm oder WhatsApp des Kunden; die Aufnahme kann er über „Aufnahme speichern“ selbst anhängen. Empfohlene Header stehen in `vercel.json` (Content-Security-Policy, `Permissions-Policy: microphone=(self)`).

**Mit Vercel und Formular-Versand:**

1. Projekt in Vercel anlegen, **Root Directory: `hoerprobe`**.
2. In `hoerprobe.config.js` `anfrage.endpunkt: '/api/anfrage'` setzen.
3. Bei [Resend](https://resend.com) die Absender-Domain der Werkstatt bestätigen und einen API-Schlüssel anlegen.
4. In Vercel unter Environment Variables setzen:
   - `RESEND_API_KEY`
   - `ANFRAGE_AN`: Empfänger, mehrere mit Komma
   - `ANFRAGE_VON`: bestätigter Absender, z. B. `Geräusch-Check <check@werkstatt.at>`
   - optional `ERLAUBTE_URSPRUENGE`: nur nötig, wenn das Formular von einer anderen Adresse aus abgeschickt wird
5. Eine Testanfrage schicken.

Die Funktion `api/anfrage.js` prüft Herkunft, Pflichtfelder, Längen, Einwilligung und die WAV-Datei (max. 3 MB), filtert Spam (verstecktes Feld, zu schnelles Absenden) und bremst mehr als 5 Anfragen pro IP in 10 Minuten (pro Server-Instanz, kein harter Schutz).

## Auf der Website der Werkstatt einbetten

```html
<div data-geraeusch-check></div>
<script src="https://check.werkstatt.at/einbetten.js" defer></script>
```

Das Script fügt den Check als iframe ein (ohne Kopfbereich) und passt die Höhe laufend an. Die Website der Werkstatt muss in `einbetten` stehen, sonst blockiert der Browser die Einbettung. Sendet die Website selbst eine `Permissions-Policy`, muss sie `microphone` für die Check-Adresse erlauben.

Alternativ einfach verlinken: Die Seite funktioniert auch eigenständig, z. B. unter `check.werkstatt.at`.

## Datenschutz

- Keine Cookies, kein Tracking, keine externen Schriften oder Skripte. Schriften liegen auf dem eigenen Server.
- Die Aufnahme wird im Browser ausgewertet. Übertragen wird sie nur mit der Anfrage, wenn der Kunde „Aufnahme mitsenden“ angehakt lässt und einwilligt.
- Beim Server-Versand laufen die Angaben über Vercel und Resend (Anbieter in den USA). Dafür braucht die Werkstatt Auftragsverarbeitungsverträge und einen Absatz in ihrer Datenschutzerklärung. Die Variante ohne Server kommt ohne beides aus.

Baustein für die Datenschutzerklärung der Werkstatt (vor Verwendung prüfen lassen, keine Rechtsberatung):

> **Geräusch-Check.** Wenn Sie den Geräusch-Check nutzen, wird Ihre Aufnahme ausschließlich in Ihrem Browser ausgewertet und nicht an uns übertragen. Senden Sie uns eine Anfrage, verarbeiten wir Ihren Namen, Ihre Telefonnummer, optional Ihre E-Mail-Adresse, Ihr Fahrzeug, Ihre Nachricht, die automatische Ersteinschätzung und, wenn Sie das wünschen, die Aufnahme, um Ihre Anfrage zu bearbeiten und einen Termin zu vereinbaren (Art. 6 Abs. 1 lit. b DSGVO, auf Ihre Anfrage hin). [Bei Versand über den Server: Für die Übermittlung nutzen wir Vercel und Resend (beide USA) als Auftragsverarbeiter.] Wir löschen die Daten, wenn sie für die Bearbeitung nicht mehr nötig sind, spätestens nach [Frist], sofern keine gesetzlichen Aufbewahrungspflichten bestehen.

## Grenzen (ehrlich)

- **Keine Diagnose.** Der Check gibt eine Ersteinschätzung aus Aufnahme und Angaben. Die Texte sagen das überall, die Sicherheit ist auf 85 % gedeckelt (75 % ohne Angaben). Bitte nicht als „KI-Diagnose“ oder „erkennt jeden Defekt“ bewerben: Das wäre irreführend.
- **Abgestimmt auf künstliche Geräusche.** Die Analyse ist mit synthetisch erzeugten Geräuschen entwickelt und getestet (`scripts/synth.mjs`). Echte Handy-Aufnahmen sind lauter, verhallter, mit Wind und Motor. Vor dem ersten Verkauf sollte sie mit 20–30 echten Aufnahmen aus einer Werkstatt geprüft und die Schwellen in `src/analyse/einschaetzung.js` nachgestellt werden. Im Zweifel antwortet der Check „unklar“ statt falsch.
- Nur die sechs Bauteile. Alles andere landet bei „unklar“ mit Weg zur Werkstatt.
- Die 3D-Modelle sind vereinfachte, selbst gebaute Darstellungen, keine Herstellerdaten.

## Aufbau

```
hoerprobe.config.js     Angaben der Werkstatt
index.html              Seite (Platzhalter %BETRIEB% usw. setzt vite.config.js ein)
src/analyse/            FFT, Merkmale (Klicks, Schläge, Töne, Rauschen, Brummen), Einschätzung, Web Worker
src/audio/              Aufnahme, Laden und Umrechnen, WAV
src/ui/                 Chat-Ablauf, Ergebnis, Wiedergabe, Wellenform, Anfrage
src/viewer/             3D: Radseite (Antriebswelle, Lager, Bremse, Koppelstange), Riementrieb, Ansicht mit Zeitleiste
src/teile.js            Texte je Bauteil
api/anfrage.js          Server-Funktion für den Versand (Vercel, Resend)
public/einbetten.js     Einbettungs-Script für die Website der Werkstatt
scripts/                Prüfskript, vercel.json, Beispiel-Geräusche (synthetisch)
tests/                  node --test
```

Die Beispiel-Geräusche in `public/beispiele/` sind mit `npm run beispiele` aus `scripts/synth.mjs` erzeugt (braucht ffmpeg). Es steckt keine fremde Aufnahme darin.

## Lizenzen

Siehe [LIZENZEN.md](LIZENZEN.md).
