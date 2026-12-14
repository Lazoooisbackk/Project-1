import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pruefe } from '../scripts/pruefen.mjs';
import { vercelText } from '../scripts/vercel.mjs';
import roh from '../hoerprobe.config.js';

const echt = {
  ...roh,
  demo: false,
  betrieb: {
    name: 'Autohaus Beispielhof', ort: 'Graz', adresse: 'Hauptstraße 12, 8010 Graz', telefon: '+43 316 123 456',
    email: 'service@beispielhof.at', whatsapp: '+43 664 1234567', oeffnungszeiten: 'Mo–Fr 8–17',
    website: 'https://www.beispielhof.at', impressum: 'https://www.beispielhof.at/impressum', datenschutz: 'https://www.beispielhof.at/datenschutz',
  },
  einbetten: [],
};

test('Demo-Konfiguration: nur Hinweise, keine Fehler', () => {
  const { fehler, hinweise } = pruefe(roh);
  assert.deepEqual(fehler, []);
  assert.ok(hinweise.some((h) => h.includes('Demo-Modus')));
});

test('echte Konfiguration ohne Platzhalter ist in Ordnung', () => {
  assert.deepEqual(pruefe(echt).fehler, []);
});

test('Platzhalter, fehlende Pflichtangaben und schlechte Werte sind Fehler', () => {
  const kaputt = {
    ...echt,
    betrieb: { ...echt.betrieb, name: 'Werkstatt Muster', impressum: '', whatsapp: '0664 123', email: 'x@' },
    farben: { akzent: '#FFFF66' },
    preise: { ...echt.preise, radlager: [500, 100] },
    einbetten: ['https://www.beispielhof.at/'],
  };
  const { fehler } = pruefe(kaputt);
  for (const teil of ['betrieb.name', 'betrieb.impressum', 'betrieb.whatsapp', 'betrieb.email', 'preise.radlager', 'einbetten']) {
    assert.ok(fehler.some((f) => f.includes(teil)), teil);
  }
});

test('Akzentfarbe zu dunkel für den dunklen Hintergrund', () => {
  const { fehler } = pruefe({ ...echt, farben: { akzent: '#202020' } });
  assert.ok(fehler.some((f) => f.includes('kaum sichtbar')));
});

test('vercel.json muss zur Einbettung passen', () => {
  const mit = { ...echt, einbetten: ['https://www.beispielhof.at'] };
  assert.ok(pruefe(mit).fehler.some((f) => f.includes('npm run vercel')));
  assert.match(vercelText(mit), /frame-ancestors 'self' https:\/\/www\.beispielhof\.at/);
  assert.equal(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'), vercelText(roh));
});
