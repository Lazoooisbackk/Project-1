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

test('Akzentfarbe und Thema werden geprüft', () => {
  assert.ok(pruefe({ ...echt, farben: { akzent: '#202020' } }).fehler.some((f) => f.includes('dunklen Hintergrund')));
  assert.ok(pruefe({ ...echt, farben: { akzent: '#FFE8D0', thema: 'hell' } }).fehler.some((f) => f.includes('hellen Hintergrund')));
  assert.ok(pruefe({ ...echt, farben: { akzent: '#FF5A1F', thema: 'grau' } }).fehler.some((f) => f.includes('farben.thema')));
  assert.deepEqual(pruefe({ ...echt, farben: { akzent: '#FF5A1F', thema: 'hell' } }).fehler, []);
});

test('vercel.json muss zur Einbettung passen', () => {
  const mit = { ...echt, einbetten: ['https://www.beispielhof.at'] };
  assert.ok(pruefe(mit).fehler.some((f) => f.includes('npm run vercel')));
  assert.match(vercelText(mit), /frame-ancestors 'self' https:\/\/www\.beispielhof\.at/);
  assert.equal(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'), vercelText(roh));
});

test('Akzent als Schrift wird auf beiden Themen lesbar gemacht', async () => {
  const { lesbar, kontrast, farbCss } = await import('../src/config.js');
  for (const [farbe, grund] of [['#FF5A1F', '#F6F4F1'], ['#FFD400', '#FFFFFF'], ['#1E40AF', '#1D1A18'], ['#FF5A1F', '#1D1A18']]) {
    const c = lesbar(farbe, grund);
    assert.ok(kontrast(c, grund) >= 4.5, `${farbe} auf ${grund}: ${c}`);
  }
  assert.equal(lesbar('#FF5A1F', '#1D1A18'), '#FF5A1F');
  assert.match(farbCss({ farben: { akzent: '#FF5A1F', thema: 'hell' } }), /\.thema-hell \{ --akzent: #FF5A1F; --akzent-text: #140C08; --akzent-schrift: #[0-9A-F]{6}; \}/);
});
