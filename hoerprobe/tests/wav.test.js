import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alsWav, umrechnen } from '../src/audio/wav.js';

test('WAV-Kopf und Daten stimmen', () => {
  const s = Float32Array.from([0, 0.5, -0.5, 1, -1, 2]);
  const buf = Buffer.from(alsWav(s, 22050));
  assert.equal(buf.toString('ascii', 0, 4), 'RIFF');
  assert.equal(buf.toString('ascii', 8, 12), 'WAVE');
  assert.equal(buf.readUInt32LE(24), 22050);
  assert.equal(buf.readUInt16LE(22), 1);
  assert.equal(buf.readUInt32LE(40), s.length * 2);
  assert.equal(buf.length, 44 + s.length * 2);
  assert.equal(buf.readInt16LE(44 + 2), 16383);
  assert.equal(buf.readInt16LE(44 + 6), 32767);
  assert.equal(buf.readInt16LE(44 + 8), -32768);
  assert.equal(buf.readInt16LE(44 + 10), 32767, 'über 1 wird begrenzt');
});

test('Umrechnen: Länge und Tonhöhe bleiben erhalten', () => {
  const von = 48000, nach = 22050, f = 1000;
  const s = Float32Array.from({ length: von }, (_, i) => Math.sin((2 * Math.PI * f * i) / von));
  const r = umrechnen(s, von, nach);
  assert.equal(r.length, nach);
  let wechsel = 0;
  for (let i = 1000; i < r.length - 1000; i++) if (r[i - 1] < 0 && r[i] >= 0) wechsel++;
  const erwartet = (f * (r.length - 2000)) / nach;
  assert.ok(Math.abs(wechsel - erwartet) <= 2, `${wechsel} vs ${erwartet}`);
  assert.equal(umrechnen(s, 22050, 22050), s);
});
