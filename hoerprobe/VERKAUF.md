# Verkauf: Notizen

Intern, nicht für Kunden.

## Für wen

Freie Kfz-Werkstätten mit eigener Website, 2–15 Leute. Viele Anfragen kommen per Telefon mit „Es klackert irgendwo“. Der Check macht daraus eine Anfrage mit Fahrzeug, Symptom, Situation und Aufnahme.

## Was die Werkstatt davon hat

- Anfragen kommen vorsortiert: Bauteil-Vermutung, wann es auftritt, wie es klingt, Aufnahme im Anhang.
- Weniger Rückfragen am Telefon, der Kunde kennt vorab den Preisrahmen.
- Auffälliger Auftritt: Das 3D-Modell mit der eigenen Aufnahme bleibt hängen und wird geteilt.
- Keine Cookies, kein Tracking, keine Google-Schriften: kein Banner nötig.

## Was es nicht ist

Keine Diagnose, kein Ersatz für die Probefahrt. So verkaufen und so bewerben. Versprechen wie „erkennt den Defekt per KI“ wären irreführend (UWG) und fallen bei der ersten falschen Einschätzung auf die Werkstatt zurück.

## Vor dem ersten Verkauf

1. **Feldtest:** 20–30 echte Handy-Aufnahmen mit bekannter Ursache aus einer Werkstatt sammeln, durch den Check schicken, Schwellen in `src/analyse/einschaetzung.js` nachstellen. Bis dahin ist die Trefferquote auf echten Aufnahmen unbekannt.
2. **Demo online stellen** (`demo: true`) unter eigener Adresse, damit Werkstätten es am Handy ausprobieren können.
3. Datenschutz-Baustein aus dem README mit der ersten Werkstatt durchgehen.

## Angebot (Vorschlag)

- **Einrichtung** einmalig: Angaben, Farben, Preise, Einbettung in die bestehende Website, eigene Adresse (z. B. `check.werkstatt.at`), Formular-Versand einrichten, Testanfrage. Aufwand etwa 3–5 Stunden.
- **Betrieb** monatlich: Hosting, Updates, Anpassung der Preise auf Zuruf.
- Den Preis an dem messen, was ein zusätzlicher Auftrag pro Monat bringt (eine Gelenk- oder Bremsenreparatur liegt bei mehreren hundert Euro), nicht an den Stunden.

## Lieferumfang je Werkstatt

- [ ] `hoerprobe.config.js` ausgefüllt, `demo: false`, eigene Preise
- [ ] `npm run vercel`, `npm run pruefen` ohne Fehler, `npm test` grün
- [ ] Adresse mit https, Mikrofon am Handy getestet (iPhone und Android)
- [ ] Einbettung auf der Website der Werkstatt getestet
- [ ] Bei Server-Versand: Absender-Domain bestätigt, Testanfrage kommt mit Anhang an
- [ ] Datenschutzerklärung der Werkstatt ergänzt

## Kurztext für Werkstätten

> Ihre Kunden nehmen das Geräusch ihres Autos mit dem Handy auf und sehen sofort, welches Bauteil wahrscheinlich dahintersteckt: als 3D-Modell, mit Ihrem Richtpreis. Die Anfrage kommt mit Fahrzeug, Beschreibung und Aufnahme bei Ihnen an. Sie hören vorab rein und wissen schon am Telefon, worum es geht.
