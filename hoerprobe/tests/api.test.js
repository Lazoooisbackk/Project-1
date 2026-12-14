import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verarbeite } from '../api/anfrage.js';
import { alsWav } from '../src/audio/wav.js';

const ENV = { RESEND_API_KEY: 'test', ANFRAGE_AN: 'werkstatt@example.com', ANFRAGE_VON: 'check@example.com' };
let ipZaehler = 0;

function anfrage(felder = {}, { origin = 'https://check.example.com', datei, ip } = {}) {
  const fd = new FormData();
  const basis = {
    name: 'Maria Huber', telefon: '+43 660 1234567', email: 'maria@example.com', fahrzeug: 'VW Golf 2016',
    nachricht: 'Klickt beim Abbiegen.\nSeit zwei Wochen.', firma: '', zeit: '12000', einwilligung: 'ja',
    einschaetzung: 'Äußeres Gleichlaufgelenk (85 %)', wann: 'beim Lenken', klang: 'Klicken', dauer: '11',
  };
  for (const [k, v] of Object.entries({ ...basis, ...felder })) if (v !== undefined) fd.append(k, v);
  if (datei) fd.append('aufnahme', datei, 'aufnahme.wav');
  const headers = { 'x-forwarded-for': ip || `10.0.0.${++ipZaehler}` };
  if (origin) headers.origin = origin;
  return new Request('https://check.example.com/api/anfrage', { method: 'POST', body: fd, headers });
}

function postfach(status = 200) {
  const gesendet = [];
  const senden = async (url, init) => {
    gesendet.push({ url, init, body: JSON.parse(init.body) });
    return new Response('{}', { status });
  };
  return { gesendet, senden };
}

test('gültige Anfrage mit Aufnahme wird an Resend geschickt', async () => {
  const p = postfach();
  const wav = new Blob([alsWav(new Float32Array(22050).fill(0.1), 22050)], { type: 'audio/wav' });
  const r = await verarbeite(anfrage({}, { datei: wav }), ENV, p.senden);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true });
  assert.equal(p.gesendet.length, 1);
  const { url, init, body } = p.gesendet[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(init.headers.authorization, 'Bearer test');
  assert.deepEqual(body.to, ['werkstatt@example.com']);
  assert.equal(body.from, 'check@example.com');
  assert.equal(body.reply_to, 'maria@example.com');
  assert.match(body.subject, /VW Golf 2016/);
  assert.match(body.text, /Telefon: \+43 660 1234567/);
  assert.match(body.text, /Nachricht:\nKlickt beim Abbiegen\.\nSeit zwei Wochen\./);
  assert.equal(body.attachments[0].filename, 'aufnahme.wav');
  assert.equal(Buffer.from(body.attachments[0].content, 'base64').subarray(0, 4).toString(), 'RIFF');
});

test('Zeilenumbrüche im Betreff werden entfernt', async () => {
  const p = postfach();
  await verarbeite(anfrage({ fahrzeug: 'Golf\r\nBcc: x@example.com' }), ENV, p.senden);
  assert.doesNotMatch(p.gesendet[0].body.subject, /[\r\n]/);
});

test('Honigtopf und zu schnelles Absenden: ok, aber nichts gesendet', async () => {
  for (const felder of [{ firma: 'Spam GmbH' }, { zeit: '500' }]) {
    const p = postfach();
    const r = await verarbeite(anfrage(felder), ENV, p.senden);
    assert.equal(r.status, 200);
    assert.equal(p.gesendet.length, 0);
  }
});

test('fremder oder fehlender Ursprung wird abgelehnt', async () => {
  const p = postfach();
  assert.equal((await verarbeite(anfrage({}, { origin: 'https://boese.example.net' }), ENV, p.senden)).status, 403);
  assert.equal((await verarbeite(anfrage({}, { origin: null }), ENV, p.senden)).status, 403);
  const erlaubt = { ...ENV, ERLAUBTE_URSPRUENGE: 'https://www.werkstatt.example' };
  assert.equal((await verarbeite(anfrage({}, { origin: 'https://www.werkstatt.example' }), erlaubt, p.senden)).status, 200);
});

test('Pflichtfelder, Längen und Einwilligung werden geprüft', async () => {
  const p = postfach();
  for (const felder of [{ name: 'A' }, { telefon: '123' }, { email: 'kein-mail' }, { fahrzeug: '' }, { einwilligung: undefined }, { nachricht: 'x'.repeat(2001) }]) {
    const r = await verarbeite(anfrage(felder), ENV, p.senden);
    assert.equal(r.status, 400, JSON.stringify(Object.keys(felder)));
    assert.equal((await r.json()).ok, false);
  }
  assert.equal(p.gesendet.length, 0);
});

test('ungültige Aufnahme wird abgelehnt', async () => {
  const p = postfach();
  const r = await verarbeite(anfrage({}, { datei: new Blob(['kein wav'.repeat(10)]) }), ENV, p.senden);
  assert.equal(r.status, 400);
});

test('nur POST, fehlende Einrichtung und Fehler beim Versand', async () => {
  const p = postfach();
  assert.equal((await verarbeite(new Request('https://check.example.com/api/anfrage'), ENV, p.senden)).status, 405);
  const fehler = console.error;
  console.error = () => {};
  try {
    assert.equal((await verarbeite(anfrage(), {}, p.senden)).status, 500);
    assert.equal((await verarbeite(anfrage(), ENV, postfach(422).senden)).status, 502);
    assert.equal((await verarbeite(anfrage(), ENV, async () => { throw new Error('offline'); })).status, 502);
  } finally {
    console.error = fehler;
  }
});

test('mehr als fünf Anfragen pro IP in zehn Minuten werden gebremst', async () => {
  const p = postfach();
  const status = [];
  for (let i = 0; i < 6; i++) status.push((await verarbeite(anfrage({}, { ip: '10.9.9.9' }), ENV, p.senden)).status);
  assert.deepEqual(status, [200, 200, 200, 200, 200, 429]);
});
