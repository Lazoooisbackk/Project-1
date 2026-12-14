// Aus Merkmalen der Aufnahme und den Angaben des Kunden eine Einschätzung bilden.
// Bewusst vorsichtig: höchstens 85 % Sicherheit, darunter „keine eindeutige Zuordnung“.

export const TEILE = ['gleichlaufgelenk', 'radlager', 'bremsbelag', 'bremsscheibe', 'keilriemen', 'koppelstange'];

export const SITUATIONEN = {
  lenken: 'Beim Lenken oder Abbiegen',
  bremsen: 'Beim Bremsen',
  anfahren: 'Beim Anfahren oder Gasgeben',
  tempo: 'Bei höherem Tempo',
  bodenwellen: 'Über Bodenwellen oder Pflaster',
  kaltstart: 'Nach dem Kaltstart',
  stand: 'Im Stand bei laufendem Motor',
};

export const KLAENGE = {
  klicken: 'Klicken oder Knacken',
  quietschen: 'Quietschen oder Pfeifen',
  brummen: 'Brummen oder Mahlen',
  schleifen: 'Schleifen oder Kratzen',
  poltern: 'Poltern oder Klappern',
  weissnicht: 'Schwer zu sagen',
};

// Wie gut passt eine Situation zum Bauteil? −1 spricht dagegen, +1 ist typisch.
const SITUATION_GEWICHT = {
  lenken: { gleichlaufgelenk: 1, radlager: 0.4, bremsbelag: -0.2, bremsscheibe: -0.2, keilriemen: 0.3, koppelstange: 0.1 },
  bremsen: { gleichlaufgelenk: -0.4, radlager: -0.3, bremsbelag: 1, bremsscheibe: 1, keilriemen: -0.5, koppelstange: 0 },
  anfahren: { gleichlaufgelenk: 0.7, radlager: -0.2, bremsbelag: -0.4, bremsscheibe: -0.3, keilriemen: 0.2, koppelstange: 0.2 },
  tempo: { gleichlaufgelenk: -0.2, radlager: 1, bremsbelag: -0.3, bremsscheibe: 0.2, keilriemen: -0.3, koppelstange: 0 },
  bodenwellen: { gleichlaufgelenk: -0.2, radlager: -0.3, bremsbelag: -0.5, bremsscheibe: -0.5, keilriemen: -0.5, koppelstange: 1 },
  kaltstart: { gleichlaufgelenk: -0.6, radlager: -0.6, bremsbelag: -0.2, bremsscheibe: -0.2, keilriemen: 1, koppelstange: -0.5 },
  stand: { gleichlaufgelenk: -1, radlager: -1, bremsbelag: -0.8, bremsscheibe: -0.8, keilriemen: 1, koppelstange: -0.8 },
};

const KLANG_GEWICHT = {
  klicken: { gleichlaufgelenk: 1, radlager: -0.6, bremsbelag: -0.6, bremsscheibe: -0.4, keilriemen: -0.5, koppelstange: 0.3 },
  quietschen: { gleichlaufgelenk: -0.6, radlager: -0.6, bremsbelag: 1, bremsscheibe: -0.3, keilriemen: 1, koppelstange: -0.6 },
  brummen: { gleichlaufgelenk: -0.6, radlager: 1, bremsbelag: -0.6, bremsscheibe: -0.3, keilriemen: -0.6, koppelstange: -0.6 },
  schleifen: { gleichlaufgelenk: -0.6, radlager: 0.3, bremsbelag: 0.2, bremsscheibe: 1, keilriemen: -0.6, koppelstange: -0.6 },
  poltern: { gleichlaufgelenk: 0.1, radlager: -0.6, bremsbelag: -0.6, bremsscheibe: -0.6, keilriemen: -0.6, koppelstange: 1 },
};

const rampe = (x, a, b) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Wie gut passt die Aufnahme allein zum Bauteil (0 bis 1)?
export function klangPassung(m) {
  const ton = rampe(m.tonAnteil, 0.08, 0.25);
  return {
    gleichlaufgelenk: rampe(m.klickRate, 1, 2) * (1 - rampe(m.klickRate, 14, 22)) * rampe(m.klickRegel, 0.45, 0.75) * rampe(m.klickSalienz, 6, 12),
    radlager: rampe(m.brummProminenz, 80, 300) * rampe(m.brummTiefe, 0.15, 0.3) * (1 - rampe(m.tiefSpitz, 4, 7)) * (1 - 0.7 * rampe(m.tonAnteil, 0.15, 0.35)),
    bremsbelag: ton * rampe(m.tonHz, 1800, 3200),
    bremsscheibe: rampe(m.rauschAnteil, 0.1, 0.3) * (1 - rampe(m.tonAnteil, 0.2, 0.4)),
    keilriemen: ton * (1 - rampe(m.tonHz, 3800, 5500)),
    koppelstange: rampe(m.schlagRate, 0.2, 0.6) * (1 - rampe(m.schlagRate, 5, 8)) * rampe(m.tiefSpitz, 3.5, 7),
  };
}

const zahl = (v, stellen = 1) => v.toLocaleString('de-AT', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });

// Was in der Aufnahme zu hören war, in einem Satz
function hoerBefund(teil, m, passung) {
  if (passung < 0.35) return null;
  switch (teil) {
    case 'gleichlaufgelenk':
      return `In der Aufnahme: ${m.klickAnzahl} helle Klicks in gleichmäßigem Takt, etwa ${zahl(m.klickRate)} pro Sekunde.`;
    case 'koppelstange':
      return `In der Aufnahme: ${m.schlagAnzahl} dumpfe Schläge in unregelmäßigen Abständen.`;
    case 'radlager':
      return `In der Aufnahme: ein tiefes Brummen, das etwa ${zahl(m.brummHz, 0)}-mal pro Sekunde an- und abschwillt.`;
    case 'bremsbelag':
    case 'keilriemen':
      return `In der Aufnahme: ein heller Ton um ${zahl(m.tonHz / 1000)} kHz, in ${Math.round(m.tonAnteil * 100)} % der Zeit hörbar.`;
    case 'bremsscheibe':
      return `In der Aufnahme: rauhes, metallisches Rauschen über ${Math.round(m.rauschAnteil * 100)} % der Zeit.`;
    default:
      return null;
  }
}

export function einschaetzen(analyse, { situationen = [], klang = null } = {}) {
  const { merkmale: m, qualitaet: q } = analyse;
  const passung = klangPassung(m);
  const sit = situationen.filter((s) => SITUATION_GEWICHT[s]);
  const klangGueltig = klang && KLANG_GEWICHT[klang] ? klang : null;

  let wA = 0.5, wK = klangGueltig ? 0.3 : 0, wS = sit.length ? 0.2 : 0;
  const summe = wA + wK + wS;
  wA /= summe; wK /= summe; wS /= summe;

  const punkte = {};
  for (const t of TEILE) {
    const s = sit.length ? sit.reduce((a, k) => a + SITUATION_GEWICHT[k][t], 0) / sit.length : 0;
    const k = klangGueltig ? KLANG_GEWICHT[klangGueltig][t] : 0;
    punkte[t] = wA * passung[t] + wK * k + wS * s;
  }

  const UNKLAR = 0.3, TEMP = 0.15;
  const optionen = [...TEILE.map((t) => [t, punkte[t]]), ['unklar', UNKLAR]];
  const max = Math.max(...optionen.map(([, p]) => p));
  const exp = optionen.map(([t, p]) => [t, Math.exp((p - max) / TEMP)]);
  const z = exp.reduce((a, [, v]) => a + v, 0);
  const wahrsch = Object.fromEntries(exp.map(([t, v]) => [t, v / z]));
  const rangfolge = TEILE.slice().sort((a, b) => wahrsch[b] - wahrsch[a]);

  const bestes = wahrsch.unklar >= wahrsch[rangfolge[0]] ? 'unklar' : rangfolge[0];

  let faktor = 1;
  const hinweise = [];
  if (q.stille) { faktor *= 0.4; hinweise.push('In der Aufnahme ist praktisch nichts zu hören.'); }
  else if (q.zuLeise) { faktor *= 0.6; hinweise.push('Die Aufnahme ist sehr leise. Halten Sie das Handy näher an die Stelle, von der das Geräusch kommt.'); }
  if (q.uebersteuert) { faktor *= 0.85; hinweise.push('Die Aufnahme ist stellenweise übersteuert, zu nah am Mikrofon oder Wind.'); }
  if (q.zuKurz) { faktor *= 0.7; hinweise.push('Die Aufnahme ist sehr kurz. Ideal sind 10 bis 30 Sekunden.'); }
  const deckel = wK || wS ? 0.85 : 0.75;
  const sicherheit = bestes === 'unklar' ? 0 : Math.min(deckel, wahrsch[bestes] * faktor);

  // Wenn die Aufnahme deutlich etwas anderes nahelegt als die Angaben, sagen wir das
  const klangBestes = TEILE.slice().sort((a, b) => passung[b] - passung[a])[0];
  if (bestes !== 'unklar' && klangBestes !== bestes && passung[klangBestes] >= 0.6) {
    hinweise.push(`Die Aufnahme allein klingt eher nach ${NAMEN_KURZ[klangBestes]}. Das prüfen wir mit.`);
  }

  const gruende = [];
  if (bestes !== 'unklar') {
    const befund = hoerBefund(bestes, m, passung[bestes]);
    if (befund) gruende.push(befund);
    else gruende.push('Das Geräusch selbst ist in der Aufnahme kaum eindeutig zu hören. Die Einschätzung stützt sich vor allem auf Ihre Angaben.');
    const passend = sit.filter((s) => SITUATION_GEWICHT[s][bestes] >= 0.4);
    if (passend.length) gruende.push(`Sie hören es ${passend.map((s) => SITUATIONEN[s].replace(/^Beim /, 'beim ').replace(/^Bei /, 'bei ').replace(/^Über /, 'über ').replace(/^Nach /, 'nach ').replace(/^Im /, 'im ')).join(' und ')}. Das ist typisch dafür.`);
    if (klangGueltig && KLANG_GEWICHT[klangGueltig][bestes] >= 0.3) gruende.push(`Ihre Beschreibung: ${KLAENGE[klangGueltig]}.`);
  }

  const weitere = rangfolge
    .filter((t) => t !== bestes && wahrsch[t] * faktor >= 0.08)
    .slice(0, 2)
    .map((t) => ({ teil: t, sicherheit: Math.min(deckel, wahrsch[t] * faktor) }));

  return {
    teil: bestes,
    sicherheit,
    sicherheitProzent: Math.round((sicherheit * 100) / 5) * 5,
    weitere,
    gruende,
    hinweise,
    passung,
    punkte,
    nurAufnahme: !wK && !wS,
  };
}

const NAMEN_KURZ = {
  gleichlaufgelenk: 'dem Gleichlaufgelenk',
  radlager: 'dem Radlager',
  bremsbelag: 'den Bremsbelägen',
  bremsscheibe: 'den Bremsscheiben',
  keilriemen: 'dem Keilrippenriemen',
  koppelstange: 'der Koppelstange',
};
