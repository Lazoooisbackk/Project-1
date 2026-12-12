# Baukasten (Entwurf)

Eine Vorlage pro Branche, Daten pro Kunde in `kunden/<kunde>/kunde.json`. Nichts außerhalb dieses Ordners wird berührt; der Vite-Build der Hauptseite ignoriert ihn.

```
node baukasten/build.mjs ounji     # → baukasten/dist/ounji/index.html
```

Neuer Kunde: Ordner `kunden/<name>/` mit `kunde.json` (und optional `bilder/`) anlegen, `"vorlage"` wählen, bauen. Fehlt ein Feld, bricht der Build mit der Liste der fehlenden Felder ab.

Vorlagen-Syntax: `{{feld}}`, `{{a.b}}`, `{{root.feld}}` (aus einer Liste heraus), `{{#each liste}}…{{/each}}`, `{{#if feld}}…{{/if}}`. Nicht verschachteln. Werte werden escaped.

`kunden/ounji/kunde.json` enthält Platzhalter, keine bestätigten Kundendaten.
