// Nimmt Terminanfragen entgegen und schickt sie per E-Mail an die Werkstatt (über Resend).
// Umgebungsvariablen: RESEND_API_KEY, ANFRAGE_AN (Empfänger), ANFRAGE_VON (verifizierter Absender),
// optional ERLAUBTE_URSPRUENGE (kommagetrennt, z. B. https://www.werkstatt.at).

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_WAV = 3 * 1024 * 1024;
const MIN_ZEIT_MS = 3000;
const GRENZEN = { name: 100, telefon: 40, email: 200, fahrzeug: 120, nachricht: 2000, einschaetzung: 300, wann: 300, klang: 120 };
const PRO_IP = 5;
const FENSTER_MS = 10 * 60 * 1000;
const zugriffe = new Map();

const antwort = (status, daten) => new Response(JSON.stringify(daten), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

// Steuerzeichen raus, Zeilenumbrüche nur wo erlaubt
function sauber(wert, mehrzeilig = false) {
  const s = typeof wert === 'string' ? wert : '';
  const ohne = s.replace(mehrzeilig ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, mehrzeilig ? '' : ' ');
  return ohne.trim();
}

function ursprungErlaubt(request, env) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const liste = (env.ERLAUBTE_URSPRUENGE || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (liste.length) return liste.includes(origin);
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

function zuOft(ip, jetzt) {
  if (!ip) return false;
  const liste = (zugriffe.get(ip) || []).filter((t) => jetzt - t < FENSTER_MS);
  liste.push(jetzt);
  zugriffe.set(ip, liste);
  if (zugriffe.size > 5000) zugriffe.clear();
  return liste.length > PRO_IP;
}

async function istWav(datei) {
  if (!datei || typeof datei.arrayBuffer !== 'function') return null;
  if (datei.size < 44 || datei.size > MAX_WAV) return null;
  const buf = new Uint8Array(await datei.arrayBuffer());
  const text = (a, b) => String.fromCharCode(...buf.subarray(a, b));
  return text(0, 4) === 'RIFF' && text(8, 12) === 'WAVE' ? buf : null;
}

const base64 = (bytes) => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');

export async function verarbeite(request, env = process.env, senden = fetch, jetzt = Date.now()) {
  if (request.method !== 'POST') return antwort(405, { ok: false, fehler: 'Nur POST.' });
  if (!ursprungErlaubt(request, env)) return antwort(403, { ok: false, fehler: 'Nicht erlaubt.' });
  const laenge = Number(request.headers.get('content-length') || 0);
  if (laenge > MAX_BYTES) return antwort(413, { ok: false, fehler: 'Die Anfrage ist zu groß.' });
  if (!(request.headers.get('content-type') || '').includes('multipart/form-data')) return antwort(415, { ok: false, fehler: 'Falsches Format.' });

  let fd;
  try { fd = await request.formData(); } catch { return antwort(400, { ok: false, fehler: 'Die Anfrage ist unvollständig.' }); }

  // Spam: verstecktes Feld ausgefüllt oder Formular zu schnell abgeschickt. Freundlich antworten, nichts senden.
  if (sauber(fd.get('firma')) || Number(fd.get('zeit') || 0) < MIN_ZEIT_MS) return antwort(200, { ok: true });

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  if (zuOft(ip, jetzt)) return antwort(429, { ok: false, fehler: 'Zu viele Anfragen. Bitte rufen Sie uns an.' });

  const w = {};
  for (const [feld, max] of Object.entries(GRENZEN)) {
    w[feld] = sauber(fd.get(feld), feld === 'nachricht');
    if (w[feld].length > max) return antwort(400, { ok: false, fehler: 'Eine Angabe ist zu lang.' });
  }
  if (w.name.length < 2) return antwort(400, { ok: false, fehler: 'Bitte geben Sie Ihren Namen an.' });
  if (w.telefon.replace(/\D/g, '').length < 6) return antwort(400, { ok: false, fehler: 'Bitte geben Sie eine Telefonnummer an.' });
  if (w.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w.email)) return antwort(400, { ok: false, fehler: 'Die E-Mail-Adresse stimmt nicht.' });
  if (w.fahrzeug.length < 2) return antwort(400, { ok: false, fehler: 'Bitte geben Sie Ihr Fahrzeug an.' });
  if (fd.get('einwilligung') !== 'ja') return antwort(400, { ok: false, fehler: 'Bitte bestätigen Sie die Einwilligung.' });

  const datei = fd.get('aufnahme');
  let wav = null;
  if (datei && typeof datei !== 'string') {
    wav = await istWav(datei);
    if (!wav) return antwort(400, { ok: false, fehler: 'Die Aufnahme ist ungültig oder zu groß.' });
  }

  if (!env.RESEND_API_KEY || !env.ANFRAGE_AN || !env.ANFRAGE_VON) {
    console.error('Anfrage: RESEND_API_KEY, ANFRAGE_AN oder ANFRAGE_VON fehlt.');
    return antwort(500, { ok: false, fehler: 'Der Versand ist noch nicht eingerichtet.' });
  }

  const dauer = Math.max(0, Math.round(Number(fd.get('dauer')) || 0));
  const text = [
    'Neue Anfrage aus dem Geräusch-Check',
    '',
    `Name: ${w.name}`,
    `Telefon: ${w.telefon}`,
    w.email ? `E-Mail: ${w.email}` : null,
    `Fahrzeug: ${w.fahrzeug}`,
    '',
    `Ersteinschätzung: ${w.einschaetzung || 'keine'}`,
    `Wann: ${w.wann || 'keine Angabe'}`,
    `Klang: ${w.klang || 'keine Angabe'}`,
    wav ? `Aufnahme: ${dauer} s, im Anhang (aufnahme.wav)` : 'Aufnahme: nicht mitgeschickt',
    w.nachricht ? `\nNachricht:\n${w.nachricht}` : null,
    '',
    'Die Einschätzung ist automatisch erstellt und ersetzt keine Prüfung.',
    'Die Person hat der Verarbeitung ihrer Angaben zur Terminvereinbarung zugestimmt.',
  ].filter((z) => z !== null).join('\n');

  const nachricht = {
    from: env.ANFRAGE_VON,
    to: env.ANFRAGE_AN.split(',').map((s) => s.trim()).filter(Boolean),
    subject: `Geräusch-Check: ${w.fahrzeug} – ${w.einschaetzung || 'Anfrage'}`.slice(0, 180),
    text,
  };
  if (w.email) nachricht.reply_to = w.email;
  if (wav) nachricht.attachments = [{ filename: 'aufnahme.wav', content: base64(wav) }];

  try {
    const r = await senden('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify(nachricht),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) {
      console.error('Anfrage: Resend antwortet', r.status, await r.text().catch(() => ''));
      return antwort(502, { ok: false, fehler: 'Der Versand hat nicht geklappt.' });
    }
  } catch (err) {
    console.error('Anfrage: Versand fehlgeschlagen', err && err.message);
    return antwort(502, { ok: false, fehler: 'Der Versand hat nicht geklappt.' });
  }
  return antwort(200, { ok: true });
}

export default {
  fetch: (request) => verarbeite(request),
};
