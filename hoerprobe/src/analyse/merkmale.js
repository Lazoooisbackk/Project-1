// Merkmale einer Aufnahme: Klicks, Schläge, Töne, Brummen, Rauschen.
// Rein rechnerisch, ohne Browser-Schnittstellen, damit es auch in Node getestet werden kann.
import { erstelleFFT } from './fft.js';

const ZIEL_RMS = 0.05;

function moving(werte, halb, fn) {
  const out = new Float64Array(werte.length);
  const puffer = [];
  for (let i = 0; i < werte.length; i++) {
    puffer.length = 0;
    const a = Math.max(0, i - halb), b = Math.min(werte.length - 1, i + halb);
    for (let j = a; j <= b; j++) puffer.push(werte[j]);
    out[i] = fn(puffer);
  }
  return out;
}

export function median(arr) {
  if (!arr.length) return 0;
  const s = Float64Array.from(arr).sort();
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function perzentil(arr, p) {
  if (!arr.length) return 0;
  const s = Float64Array.from(arr).sort();
  const i = Math.min(s.length - 1, Math.max(0, Math.round((p / 100) * (s.length - 1))));
  return s[i];
}

const db = (x) => 10 * Math.log10(x + 1e-12);

// Spitzen einer Neuheitskurve finden (Klicks, Schläge)
function spitzen(nov, energie, { fps, schwelleMad, minAbstand, minSalienz }) {
  const basis = moving(nov, Math.round(fps * 0.4), median);
  const rest = nov.map((v, i) => v - basis[i]);
  const mitte = median(rest);
  const abw = median(rest.map((v) => Math.abs(v - mitte)));
  const skala = 1.4826 * abw + 1e-9;
  const eBasis = moving(energie, Math.round(fps * 0.4), median);
  const treffer = [];
  const nah = Math.max(1, Math.round(fps * 0.03));
  for (let i = 1; i < nov.length - 1; i++) {
    const v = rest[i];
    if (v < schwelleMad * skala) continue;
    let max = true;
    for (let j = Math.max(0, i - nah); j <= Math.min(nov.length - 1, i + nah); j++) {
      if (rest[j] > v) { max = false; break; }
    }
    if (!max) continue;
    let eMax = 0;
    for (let j = i; j <= Math.min(energie.length - 1, i + 3); j++) eMax = Math.max(eMax, energie[j]);
    const salienz = db(eMax) - db(eBasis[i]);
    if (salienz < minSalienz) continue;
    const letzter = treffer[treffer.length - 1];
    if (letzter && i - letzter.frame < minAbstand * fps) {
      if (salienz > letzter.salienz) treffer[treffer.length - 1] = { frame: i, salienz };
      continue;
    }
    treffer.push({ frame: i, salienz });
  }
  return treffer;
}

function anstiege(energie, andere, fps) {
  const d = Array.from(energie, db), dA = Array.from(andere, db);
  const vorA = Math.round(fps * 0.17), vorB = Math.round(fps * 0.035);
  const treffer = [];
  let gesperrtBis = -1;
  for (let i = vorA; i < d.length; i++) {
    if (i < gesperrtBis) continue;
    const vor = median(d.slice(i - vorA, i - vorB));
    const vorAndere = median(dA.slice(i - vorA, i - vorB));
    let spitze = -Infinity, spitzeAndere = -Infinity;
    for (let j = i; j < Math.min(d.length, i + 3); j++) { spitze = Math.max(spitze, d[j]); spitzeAndere = Math.max(spitzeAndere, dA[j]); }
    const anstieg = spitze - vor;
    if (anstieg < 8 || d[i] - d[i - 1] < 3) continue;
    // ein heller Klick hebt den hohen Bereich viel stärker an als den tiefen
    if (spitzeAndere - vorAndere > anstieg + 3) continue;
    treffer.push({ frame: i, salienz: anstieg });
    gesperrtBis = i + Math.round(fps * 0.12);
  }
  return treffer;
}

// Wie gleichmäßig kommen die Ereignisse? 1 = wie ein Uhrwerk. Ausgelassene Schläge (doppelter Abstand) zählen als regelmäßig.
export function regelmaessigkeit(zeiten) {
  if (zeiten.length < 4) return 0;
  const abst = [];
  for (let i = 1; i < zeiten.length; i++) abst.push(zeiten[i] - zeiten[i - 1]);
  const m = median(abst);
  if (m <= 0) return 0;
  let gut = 0;
  for (const a of abst) {
    const q = a / m;
    if (Math.abs(q - 1) < 0.2 || Math.abs(q - 2) < 0.3) gut++;
  }
  return gut / abst.length;
}

// Stärke der Hüllkurven-Modulation (z. B. das „Wummern“ eines Radlagers) im Bereich lo–hi Hz
function modulation(huelle, fps, lo, hi) {
  const n = huelle.length;
  if (n < fps * 2) return { prominenz: 0, tiefe: 0, freq: 0 };
  const mittel = moving(huelle, Math.round(fps * 0.5), (p) => p.reduce((s, v) => s + v, 0) / p.length);
  let groesse = 1;
  while (groesse < n) groesse <<= 1;
  const fft = erstelleFFT(groesse);
  const x = new Float64Array(n);
  let dc = 0;
  for (let i = 0; i < n; i++) dc += huelle[i];
  dc /= n;
  for (let i = 0; i < n; i++) x[i] = huelle[i] - mittel[i];
  const spek = fft.betrag(x, 0, new Float64Array(groesse / 2 + 1));
  const df = fps / groesse;
  let best = 0, bestK = 0;
  const umfeld = [];
  for (let k = 1; k < spek.length; k++) {
    const f = k * df;
    if (f >= 1 && f <= 40) umfeld.push(spek[k] * spek[k]);
    if (f >= lo && f <= hi && spek[k] > best) { best = spek[k]; bestK = k; }
  }
  const prominenz = (best * best) / (median(umfeld) + 1e-12);
  // Hann-Fenster halbiert die Amplitude, daher Faktor 4 statt 2
  const tiefe = dc > 0 ? (4 * best) / (n * dc) : 0;
  return { prominenz, tiefe, freq: bestK * df };
}

export function analysiere(eingabe, sr) {
  const laenge = eingabe.length;
  const dauer = laenge / sr;

  let summe = 0, quadrat = 0, uebersteuert = 0;
  for (let i = 0; i < laenge; i++) summe += eingabe[i];
  const dcWert = laenge ? summe / laenge : 0;
  for (let i = 0; i < laenge; i++) {
    const v = eingabe[i] - dcWert;
    quadrat += v * v;
    if (Math.abs(eingabe[i]) > 0.985) uebersteuert++;
  }
  const rmsRoh = Math.sqrt(quadrat / Math.max(1, laenge));
  const pegelDb = 20 * Math.log10(rmsRoh + 1e-12);
  const qualitaet = {
    pegelDb,
    zuKurz: dauer < 2,
    zuLeise: rmsRoh < 0.002,
    stille: rmsRoh < 0.0001,
    uebersteuert: uebersteuert / Math.max(1, laenge) > 0.005,
  };

  const gain = Math.min(ZIEL_RMS / (rmsRoh + 1e-12), 60);
  const x = new Float32Array(laenge);
  for (let i = 0; i < laenge; i++) x[i] = (eingabe[i] - dcWert) * gain;

  let n = 1;
  while (n < 0.046 * sr) n <<= 1;
  if (Math.abs(n / 2 - 0.046 * sr) < Math.abs(n - 0.046 * sr)) n >>= 1;
  const hop = n / 4;
  const fps = sr / hop;
  const frames = Math.max(1, Math.floor((laenge - n) / hop) + 1);
  const fft = erstelleFFT(n);
  const binHz = sr / n;
  const bin = (f) => Math.min(n / 2, Math.max(1, Math.round(f / binHz)));
  const norm = 4 / n;

  const B = {
    tief: [bin(60), bin(500)],
    mitte: [bin(500), bin(1200)],
    hoch: [bin(1200), bin(5000)],
    sehrHoch: [bin(5000), bin(Math.min(10000, sr / 2 - binHz))],
    klickFlux: [bin(1500), bin(Math.min(10000, sr / 2 - binHz))],
    ton: [bin(1000), bin(Math.min(10000, sr / 2 - binHz))],
    flach: [bin(800), bin(6000)],
  };

  const eTief = new Float64Array(frames), eMitte = new Float64Array(frames), eHoch = new Float64Array(frames), eSehrHoch = new Float64Array(frames);
  const fluxHoch = new Float64Array(frames), fluxSchwer = new Float64Array(frames);
  const tonProm = new Float64Array(frames), tonFreq = new Float64Array(frames), tonPegel = new Float64Array(frames);
  const flach = new Float64Array(frames);
  const mag = new Float64Array(n / 2 + 1);
  let logAlt = new Float64Array(n / 2 + 1), logNeu = new Float64Array(n / 2 + 1);
  const umfeld = [];

  for (let f = 0; f < frames; f++) {
    fft.betrag(x, f * hop, mag);
    for (let k = 0; k <= n / 2; k++) { mag[k] *= norm; logNeu[k] = Math.log1p(1000 * mag[k]); }
    const summeBand = ([a, b]) => { let s = 0; for (let k = a; k <= b; k++) s += mag[k] * mag[k]; return s; };
    eTief[f] = summeBand(B.tief); eMitte[f] = summeBand(B.mitte); eHoch[f] = summeBand(B.hoch); eSehrHoch[f] = summeBand(B.sehrHoch);

    if (f > 0) {
      let s = 0, cnt = 0, gew = 0, gewF = 0;
      for (let k = B.klickFlux[0]; k <= B.klickFlux[1]; k++) { const d = logNeu[k] - logAlt[k]; if (d > 0) s += d; cnt++; }
      fluxHoch[f] = s / cnt;
      for (let k = 1; k <= B.klickFlux[1]; k++) { const d = logNeu[k] - logAlt[k]; if (d > 0) { gew += d; gewF += d * k * binHz; } }
      fluxSchwer[f] = gew > 0 ? gewF / gew : 0;
    }

    let pk = B.ton[0];
    for (let k = B.ton[0]; k <= B.ton[1]; k++) if (mag[k] > mag[pk]) pk = k;
    umfeld.length = 0;
    const weite = Math.round(800 / binHz);
    for (let k = Math.max(1, pk - weite); k <= Math.min(n / 2, pk + weite); k++) if (Math.abs(k - pk) > 3) umfeld.push(mag[k]);
    tonProm[f] = 20 * Math.log10((mag[pk] + 1e-12) / (median(umfeld) + 1e-12));
    tonFreq[f] = pk * binHz;
    tonPegel[f] = 20 * Math.log10(mag[pk] + 1e-12);

    let lg = 0, ar = 0, cntF = 0;
    for (let k = B.flach[0]; k <= B.flach[1]; k++) { const p = mag[k] * mag[k] + 1e-14; lg += Math.log(p); ar += p; cntF++; }
    flach[f] = Math.exp(lg / cntF) / (ar / cntF);

    const t = logAlt; logAlt = logNeu; logNeu = t;
  }

  const eGesamt = Float64Array.from(eTief, (v, i) => v + eMitte[i] + eHoch[i] + eSehrHoch[i]);
  const ruheSchwelle = perzentil(eGesamt, 50) * 0.05;
  const aktiv = eGesamt.filter((v) => v > ruheSchwelle).length;
  const aktivDauer = Math.max(0.5, (aktiv / frames) * dauer);

  // Klicks: kurze, helle Spitzen
  const eHell = Float64Array.from(eHoch, (v, i) => v + eSehrHoch[i]);
  const klickRoh = spitzen(fluxHoch, eHell, { fps, schwelleMad: 4, minAbstand: 0.06, minSalienz: 6 });
  const klicks = klickRoh.filter((s) => fluxSchwer[s.frame] > 1200).map((s) => ({ t: (s.frame * hop + n / 2) / sr, staerke: s.salienz }));
  // Schläge: dumpfe Stöße, bei denen der tiefe Bereich plötzlich lauter wird als kurz davor
  const schlaege = anstiege(eTief, eHell, fps).map((s) => ({ t: (s.frame * hop + n / 2) / sr, staerke: s.salienz }));

  const tonFrames = [];
  for (let f = 0; f < frames; f++) if (tonProm[f] > 20 && tonPegel[f] > -60) tonFrames.push(f);
  const tonAnteil = tonFrames.length / frames;
  const tonHz = median(tonFrames.map((f) => tonFreq[f]));

  const tilt = Float64Array.from(eTief, (v, i) => db(eHoch[i] + eSehrHoch[i]) - db(v + eMitte[i]));
  const rauschBool = new Uint8Array(frames);
  for (let f = 0; f < frames; f++) rauschBool[f] = tilt[f] > -12 && flach[f] > 0.1 && tonProm[f] < 20 ? 1 : 0;
  let rauschFrames = 0;
  for (let f = 0; f < frames;) {
    if (!rauschBool[f]) { f++; continue; }
    let e = f;
    while (e < frames && rauschBool[e]) e++;
    // auch kurze Lücken überbrücken, raues Schleifen flackert
    let weiter = e;
    while (weiter < frames && weiter - e < 4 && !rauschBool[weiter]) weiter++;
    if (weiter < frames && weiter - e < 4 && rauschBool[weiter]) { for (let k = e; k < weiter; k++) rauschBool[k] = 1; continue; }
    if (e - f >= fps * 0.3) rauschFrames += e - f;
    f = e;
  }
  const rauschAnteil = rauschFrames / frames;

  const huelleTief = Float64Array.from(eTief, Math.sqrt);
  const mod = modulation(huelleTief, fps, 3, 20);
  const huelleHell = Float64Array.from(eHell, Math.sqrt);
  const rauh = modulation(huelleHell, fps, 20, Math.min(70, fps / 2 - 1));

  const klickZeiten = klicks.map((k) => k.t);
  const schlagZeiten = schlaege.map((k) => k.t);

  const merkmale = {
    dauer,
    aktivDauer,
    klickRate: klicks.length / aktivDauer,
    klickRegel: regelmaessigkeit(klickZeiten),
    klickSalienz: median(klicks.map((k) => k.staerke)),
    klickAnzahl: klicks.length,
    schlagRate: schlaege.length / aktivDauer,
    schlagRegel: regelmaessigkeit(schlagZeiten),
    schlagSalienz: median(schlaege.map((k) => k.staerke)),
    schlagAnzahl: schlaege.length,
    tonAnteil,
    tonHz,
    rauschAnteil,
    rauheit: rauh.prominenz,
    brummProminenz: mod.prominenz,
    brummTiefe: mod.tiefe,
    brummHz: mod.freq,
    // Spitzigkeit der tiefen Hüllkurve: hoch bei Schlägen, niedrig bei gleichmäßigem Wummern
    tiefSpitz: perzentil(huelleTief, 99) / (median(huelleTief) + 1e-12),
  };

  const kurve = (arr) => {
    const lo = perzentil(arr, 5), hi = perzentil(arr, 98);
    const sp = hi - lo || 1;
    return Float32Array.from(arr, (v) => Math.max(0, Math.min(1, (v - lo) / sp)));
  };

  return {
    dauer,
    qualitaet,
    merkmale,
    ereignisse: { klicks, schlaege },
    verlaeufe: {
      fps,
      versatz: n / 2 / sr,
      tief: kurve(Float64Array.from(huelleTief, (v) => db(v * v))),
      hell: kurve(Float64Array.from(huelleHell, (v) => db(v * v))),
      ton: Float32Array.from(tonProm, (v, i) => (tonPegel[i] > -60 ? Math.max(0, Math.min(1, (v - 12) / 24)) : 0)),
    },
  };
}

// Spitzenwerte für die Anzeige der Wellenform
export function wellenform(samples, anzahl) {
  const out = new Float32Array(anzahl);
  const schritt = samples.length / anzahl;
  let max = 0;
  for (let i = 0; i < anzahl; i++) {
    let m = 0;
    const a = Math.floor(i * schritt), b = Math.min(samples.length, Math.floor((i + 1) * schritt));
    for (let j = a; j < b; j++) { const v = Math.abs(samples[j]); if (v > m) m = v; }
    out[i] = m;
    if (m > max) max = m;
  }
  if (max > 0) for (let i = 0; i < anzahl; i++) out[i] = Math.sqrt(out[i] / max);
  return out;
}
