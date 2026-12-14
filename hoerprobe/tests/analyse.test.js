import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erstelleFFT } from '../src/analyse/fft.js';
import { analysiere, regelmaessigkeit, wellenform } from '../src/analyse/merkmale.js';
import { einschaetzen, TEILE } from '../src/analyse/einschaetzung.js';
import { erzeuge, ARTEN } from '../scripts/synth.mjs';

const SR = 22050;
const cache = new Map();
function analyseVon(art, opt = {}) {
  const key = art + JSON.stringify(opt);
  if (!cache.has(key)) cache.set(key, analysiere(erzeuge(art, { sr: SR, dauer: 8, ...opt }), opt.sr || SR));
  return cache.get(key);
}

test('FFT findet einen Sinuston im richtigen Bin', () => {
  const n = 1024, fft = erstelleFFT(n);
  const k = 37;
  const sig = Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * k * i) / n));
  const mag = fft.betrag(sig, 0, new Float64Array(n / 2 + 1));
  let max = 0;
  for (let i = 0; i < mag.length; i++) if (mag[i] > mag[max]) max = i;
  assert.equal(max, k);
  assert.ok(Math.abs((mag[k] * 4) / n - 1) < 0.01, 'Amplitude normiert ≈ 1');
});

test('FFT lehnt Größen ab, die keine Zweierpotenz sind', () => {
  assert.throws(() => erstelleFFT(1000));
});

test('Regelmäßigkeit: Takt = 1, Zufall deutlich darunter, ausgelassene Schläge zählen mit', () => {
  const takt = Array.from({ length: 20 }, (_, i) => i * 0.25);
  assert.equal(regelmaessigkeit(takt), 1);
  const mitLuecke = takt.filter((_, i) => i !== 7 && i !== 13);
  assert.equal(regelmaessigkeit(mitLuecke), 1);
  const zufall = [0, 0.1, 0.9, 1.05, 2.4, 2.5, 3.9, 4.1, 5.8];
  assert.ok(regelmaessigkeit(zufall) < 0.5);
  assert.equal(regelmaessigkeit([0, 1, 2]), 0, 'zu wenige Ereignisse');
});

for (const art of ARTEN) {
  test(`nur Aufnahme: ${art} wird erkannt`, () => {
    for (const seed of [1, 2, 3]) {
      const e = einschaetzen(analyseVon(art, { seed }), {});
      const soll = art === 'normal' ? 'unklar' : art;
      const gleichwertig = ['bremsbelag', 'keilriemen'];
      if (gleichwertig.includes(soll)) assert.ok(gleichwertig.includes(e.teil), `${art}/${seed} → ${e.teil}`);
      else assert.equal(e.teil, soll, `${art}/${seed} → ${e.teil}`);
    }
  });
}

test('nur Aufnahme: Sicherheit höchstens 75 %', () => {
  for (const art of TEILE) {
    const e = einschaetzen(analyseVon(art, { seed: 1, staerke: 2 }), {});
    assert.ok(e.sicherheit <= 0.75 + 1e-9, `${art}: ${e.sicherheit}`);
    assert.ok(e.nurAufnahme);
  }
});

test('mit Angaben: Sicherheit höchstens 85 %, in 5er-Schritten', () => {
  const e = einschaetzen(analyseVon('gleichlaufgelenk', { seed: 2 }), { situationen: ['lenken', 'anfahren'], klang: 'klicken' });
  assert.equal(e.teil, 'gleichlaufgelenk');
  assert.ok(e.sicherheit <= 0.85 + 1e-9);
  assert.equal(e.sicherheitProzent % 5, 0);
  assert.ok(e.gruende.some((g) => g.includes('Klicks')));
  assert.ok(e.gruende.some((g) => g.includes('beim Lenken')));
});

test('Quietschen: Situation trennt Bremse und Riemen', () => {
  const a = analyseVon('bremsbelag', { seed: 4 });
  assert.equal(einschaetzen(a, { situationen: ['bremsen'], klang: 'quietschen' }).teil, 'bremsbelag');
  const b = analyseVon('keilriemen', { seed: 4 });
  assert.equal(einschaetzen(b, { situationen: ['kaltstart'], klang: 'quietschen' }).teil, 'keilriemen');
});

test('Widerspruch zwischen Aufnahme und Angaben wird offen benannt', () => {
  const e = einschaetzen(analyseVon('gleichlaufgelenk', { seed: 3 }), { situationen: ['bremsen'], klang: 'quietschen' });
  assert.notEqual(e.teil, 'gleichlaufgelenk');
  assert.ok(e.hinweise.some((h) => h.includes('Gleichlaufgelenk')), e.hinweise.join(' | '));
});

test('Normale Fahrt ohne Angaben: keine Zuordnung, 0 %', () => {
  const e = einschaetzen(analyseVon('normal', { seed: 5 }), {});
  assert.equal(e.teil, 'unklar');
  assert.equal(e.sicherheit, 0);
});

test('Stille wird erkannt und mindert die Sicherheit', () => {
  const still = new Float32Array(SR * 5);
  const a = analysiere(still, SR);
  assert.ok(a.qualitaet.stille);
  const e = einschaetzen(a, { situationen: ['kaltstart'], klang: 'quietschen' });
  assert.ok(e.hinweise.some((h) => h.includes('nichts zu hören')));
  assert.ok(e.sicherheit < 0.4);
  assert.ok(e.gruende[0].includes('kaum eindeutig'));
});

test('kurze, übersteuerte Aufnahme wird gemeldet', () => {
  const sig = erzeuge('gleichlaufgelenk', { sr: SR, dauer: 1.5, seed: 1 });
  for (let i = 0; i < sig.length; i++) sig[i] = Math.max(-1, Math.min(1, sig[i] * 80));
  const a = analysiere(sig, SR);
  assert.ok(a.qualitaet.zuKurz);
  assert.ok(a.qualitaet.uebersteuert);
});

test('andere Abtastraten liefern dieselbe Einschätzung', () => {
  for (const sr of [44100, 48000]) {
    const a = analysiere(erzeuge('gleichlaufgelenk', { sr, dauer: 8, seed: 1 }), sr);
    assert.equal(einschaetzen(a, {}).teil, 'gleichlaufgelenk');
    assert.ok(Math.abs(a.verlaeufe.fps - 86) < 15);
  }
});

test('Ereignisse liegen zeitlich richtig (Klicks des Gelenks)', () => {
  const a = analyseVon('gleichlaufgelenk', { seed: 1 });
  const k = a.ereignisse.klicks;
  assert.ok(k.length > 10);
  for (let i = 1; i < k.length; i++) assert.ok(k[i].t > k[i - 1].t);
  assert.ok(k[k.length - 1].t <= a.dauer);
});

test('Verläufe sind auf 0 bis 1 begrenzt', () => {
  const a = analyseVon('radlager', { seed: 1 });
  for (const name of ['tief', 'hell', 'ton']) {
    for (const v of a.verlaeufe[name]) assert.ok(v >= 0 && v <= 1, name);
  }
});

test('Wellenform: richtige Länge, Werte 0 bis 1', () => {
  const w = wellenform(erzeuge('normal', { dauer: 2 }), 120);
  assert.equal(w.length, 120);
  assert.ok(Math.max(...w) <= 1 && Math.min(...w) >= 0);
  assert.equal(Math.max(...w), 1);
});
