// Synthetische Fahrzeuggeräusche: Testdaten für die Analyse und die Beispiel-Aufnahmen im Demo-Modus.
// Alles wird hier aus Rauschen, Sinustönen und Filtern erzeugt, es steckt keine fremde Aufnahme darin.

export const ARTEN = ['gleichlaufgelenk', 'radlager', 'bremsbelag', 'bremsscheibe', 'keilriemen', 'koppelstange', 'normal'];

export function zufall(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const zwischen = (r, a, b) => a + (b - a) * r();

function gauss(r) {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

// Biquad nach dem Audio-EQ-Cookbook (R. Bristow-Johnson)
function biquad(typ, f, q, sr) {
  const w = (2 * Math.PI * f) / sr;
  const al = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  let b0, b1, b2;
  if (typ === 'band') { b0 = al; b1 = 0; b2 = -al; }
  else if (typ === 'tief') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
  else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

function rms(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s / a.length);
}

function skaliere(a, zielRms) {
  const f = zielRms / (rms(a) || 1);
  for (let i = 0; i < a.length; i++) a[i] *= f;
  return a;
}

function huelle(t, start, ende, rampe) {
  if (t < start || t > ende) return 0;
  return Math.min(1, (t - start) / rampe, (ende - t) / rampe);
}

function abklingend(ziel, sr, t0, f, tau, amp, phase = 0) {
  const s = Math.floor(t0 * sr);
  const laenge = Math.min(ziel.length - s, Math.ceil(tau * 7 * sr));
  for (let i = 0; i < laenge; i++) {
    const t = i / sr;
    ziel[s + i] += amp * Math.exp(-t / tau) * Math.sin(2 * Math.PI * f * t + phase);
  }
}

function stoesse(r, dauer, rate, unruhe, luecken) {
  const zeiten = [];
  let t = zwischen(r, 0.2, 0.6);
  while (t < dauer - 0.1) {
    if (r() > luecken) zeiten.push(t);
    t += (1 / rate) * (1 + (r() * 2 - 1) * unruhe);
  }
  return zeiten;
}

// Fahrgeräusch: Motor, Abrollen, Wind
function hintergrund(r, n, sr) {
  const out = new Float32Array(n);
  const tief = biquad('tief', 900, 0.7, sr);
  const hoch = biquad('tief', 4500, 0.7, sr);
  const f0 = zwischen(r, 48, 78);
  const obertoene = Array.from({ length: 8 }, (_, k) => ({ a: 1 / (k + 1) ** 1.2, p: r() * 6.28 }));
  let braun = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    braun = 0.997 * braun + 0.03 * gauss(r);
    const rausch = tief(braun) * 1.0 + hoch(gauss(r)) * 0.05;
    let motor = 0;
    const f = f0 * (1 + 0.004 * Math.sin(2 * Math.PI * 0.3 * t));
    for (let k = 0; k < obertoene.length; k++) motor += obertoene[k].a * Math.sin(2 * Math.PI * f * (k + 1) * t + obertoene[k].p);
    out[i] = rausch + motor * 0.05;
  }
  return skaliere(out, 0.03);
}

export function erzeuge(art, { sr = 22050, dauer = 12, seed = 1, staerke = 1 } = {}) {
  if (!ARTEN.includes(art)) throw new Error('Unbekannte Art: ' + art);
  const r = zufall(seed * 7919 + ARTEN.indexOf(art) * 104729);
  const n = Math.round(dauer * sr);
  const out = hintergrund(r, n, sr);
  const teil = new Float32Array(n);

  if (art === 'gleichlaufgelenk') {
    const rate = zwischen(r, 2.6, 7);
    const freqs = [zwischen(r, 1800, 2600), zwischen(r, 3200, 4600), zwischen(r, 5200, 7200)];
    for (const t0 of stoesse(r, dauer, rate, 0.08, 0.08)) {
      const a = zwischen(r, 0.6, 1);
      for (const f of freqs) abklingend(teil, sr, t0, f * zwischen(r, 0.97, 1.03), zwischen(r, 0.0015, 0.004), a, r() * 6.28);
      abklingend(teil, sr, t0, zwischen(r, 600, 900), 0.006, a * 0.3);
    }
    skaliere(teil, 0.03 * staerke);
  }

  if (art === 'koppelstange') {
    const rate = zwischen(r, 0.8, 2.2);
    let t0 = zwischen(r, 0.3, 0.8);
    while (t0 < dauer - 0.3) {
      const a = zwischen(r, 0.5, 1);
      const f = zwischen(r, 70, 150);
      abklingend(teil, sr, t0, f, zwischen(r, 0.03, 0.05), a);
      abklingend(teil, sr, t0, f * 2.3, 0.02, a * 0.5);
      abklingend(teil, sr, t0 + 0.004, zwischen(r, 900, 1400), 0.004, a * 0.12);
      // oft schlägt es zweimal kurz hintereinander (Ein- und Ausfedern)
      if (r() < 0.35) abklingend(teil, sr, t0 + zwischen(r, 0.12, 0.2), f * 1.1, 0.03, a * 0.6);
      t0 += -Math.log(Math.max(r(), 0.05)) / rate + 0.25;
    }
    skaliere(teil, 0.06 * staerke);
  }

  if (art === 'radlager') {
    const fc = zwischen(r, 140, 300);
    const fw = zwischen(r, 6, 12);
    const m = zwischen(r, 0.45, 0.75);
    const band = biquad('band', fc, 5, sr);
    const band2 = biquad('band', fc * 2, 6, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      const am = 1 + m * Math.sin(2 * Math.PI * fw * t);
      const anstieg = 0.7 + 0.3 * (t / dauer);
      teil[i] = am * anstieg * (band(gauss(r)) * 1.0 + band2(gauss(r)) * 0.4 + 0.08 * Math.sin(2 * Math.PI * fc * t));
    }
    skaliere(teil, 0.045 * staerke);
  }

  if (art === 'bremsbelag' || art === 'keilriemen') {
    const f = art === 'bremsbelag' ? zwischen(r, 3200, 8000) : zwischen(r, 1500, 3000);
    const phasen = [];
    let t = zwischen(r, 0.5, 1.5);
    while (t < dauer - 1.5) {
      const l = zwischen(r, 1.5, 3.2);
      phasen.push([t, Math.min(t + l, dauer - 0.2)]);
      t += l + zwischen(r, 0.8, 2);
    }
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      let h = 0;
      for (const [s, e] of phasen) h = Math.max(h, huelle(tt, s, e, 0.15));
      const vib = art === 'bremsbelag' ? 1 + 0.004 * Math.sin(2 * Math.PI * 5 * tt) : 1 + 0.06 * Math.sin(2 * Math.PI * 0.7 * tt);
      // Riemen: Zirpen, der Ton setzt mehrmals pro Sekunde kurz aus
      const zirp = art === 'keilriemen' ? 0.55 + 0.45 * Math.max(0, Math.sin(2 * Math.PI * 4 * tt)) : 1;
      phase += (2 * Math.PI * f * vib) / sr;
      teil[i] = h * zirp * (Math.sin(phase) + 0.35 * Math.sin(2 * phase + 0.5) + 0.12 * Math.sin(3 * phase));
    }
    skaliere(teil, 0.035 * staerke);
  }

  if (art === 'bremsscheibe') {
    const b1 = biquad('band', zwischen(r, 1800, 3200), 0.8, sr);
    const b2 = biquad('band', zwischen(r, 900, 1400), 1.2, sr);
    const rau = zwischen(r, 28, 45);
    const rad = zwischen(r, 5, 9);
    const phasen = [];
    let t = zwischen(r, 0.4, 1.2);
    while (t < dauer - 2) {
      const l = zwischen(r, 2.5, 4.5);
      phasen.push([t, Math.min(t + l, dauer - 0.2)]);
      t += l + zwischen(r, 0.8, 1.6);
    }
    for (let i = 0; i < n; i++) {
      const tt = i / sr;
      let h = 0;
      for (const [s, e] of phasen) h = Math.max(h, huelle(tt, s, e, 0.2));
      const mod = (1 + 0.6 * Math.sin(2 * Math.PI * rau * tt)) * (1 + 0.3 * Math.sin(2 * Math.PI * rad * tt));
      teil[i] = h * mod * (b1(gauss(r)) + 0.6 * b2(gauss(r)));
    }
    skaliere(teil, 0.045 * staerke);
  }

  for (let i = 0; i < n; i++) out[i] += teil[i];
  return out;
}

// 16-Bit-PCM-WAV (mono)
export function wavDatei(samples, sr) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  return buf;
}
