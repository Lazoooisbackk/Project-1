// Prüft hoerprobe.config.js vor der Auslieferung. Fehler brechen ab (Exit-Code 1), Hinweise nicht.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import roh from '../hoerprobe.config.js';
import { kontrast, schriftAuf, nurZiffern, THEMEN } from '../src/config.js';
import { vercelText } from './vercel.mjs';

const TEILE = ['gleichlaufgelenk', 'radlager', 'bremsbelag', 'bremsscheibe', 'keilriemen', 'koppelstange'];
const BEISPIELPREISE = {
  gleichlaufgelenk: [220, 550], radlager: [180, 420], bremsbelag: [120, 260],
  bremsscheibe: [280, 560], keilriemen: [90, 260], koppelstange: [90, 220],
};
const PLATZHALTER = [/muster/i, /example\.(com|org|net)/i, /000 ?00 ?00/, /0000000/];

export function pruefe(cfg) {
  const fehler = [];
  const hinweise = [];
  const b = cfg.betrieb || {};
  const echt = !cfg.demo;
  // Im Demo-Modus sind Platzhalter erlaubt: dann nur als Hinweis melden
  const melde = (text) => (echt ? fehler : hinweise).push(text);
  const istHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

  if (cfg.demo) hinweise.push('Demo-Modus ist an: Beispiel-Geräusche, Hinweis „Demo“, Beispielpreise, noindex. Für die Werkstatt demo: false setzen.');

  for (const feld of ['name', 'ort', 'adresse', 'telefon', 'oeffnungszeiten']) {
    if (!String(b[feld] || '').trim()) fehler.push(`betrieb.${feld} fehlt.`);
  }
  for (const [feld, wert] of Object.entries(b)) {
    if (PLATZHALTER.some((r) => r.test(String(wert || '')))) melde(`betrieb.${feld} enthält noch einen Platzhalter: „${wert}“.`);
  }
  if (nurZiffern(b.telefon).replace(/\D/g, '').length < 6) fehler.push('betrieb.telefon ist keine gültige Nummer.');
  if (b.whatsapp && !/^\+\d{6,}$/.test(nurZiffern(b.whatsapp))) fehler.push('betrieb.whatsapp braucht die Ländervorwahl, z. B. +43 660 1234567.');
  if (b.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) fehler.push('betrieb.email ist keine gültige Adresse.');
  for (const feld of ['impressum', 'datenschutz']) {
    if (!istHttps(b[feld])) fehler.push(`betrieb.${feld} muss eine https-Adresse sein (Pflichtangabe).`);
  }
  if (b.website && !istHttps(b.website)) fehler.push('betrieb.website muss mit https:// beginnen.');

  const akzent = cfg.farben && cfg.farben.akzent;
  const themaName = (cfg.farben && cfg.farben.thema) || 'dunkel';
  const thema = THEMEN[themaName];
  if (!thema) fehler.push(`farben.thema muss 'dunkel' oder 'hell' sein, nicht „${themaName}“.`);
  if (!/^#[\da-f]{6}$/i.test(akzent || '')) fehler.push('farben.akzent muss eine Farbe wie #FF5A1F sein.');
  else if (thema) {
    const schrift = kontrast(akzent, schriftAuf(akzent));
    if (schrift < 4.5) fehler.push(`farben.akzent: Schrift auf Knöpfen ist schlecht lesbar (Kontrast ${schrift.toFixed(1)}:1, nötig 4,5:1).`);
    // Schrift in Akzentfarbe wird beim Bauen automatisch lesbar gemacht; hier geht es um Flächen und Rahmen
    const flaeche = kontrast(akzent, thema.grund);
    const text = `farben.akzent hebt sich kaum vom ${themaName === 'hell' ? 'hellen' : 'dunklen'} Hintergrund ab (Kontrast ${flaeche.toFixed(1)}:1)`;
    if (flaeche < 2) fehler.push(`${text}.`);
    else if (flaeche < 3) hinweise.push(`${text}. Rahmen und Markierungen wirken blass; eine kräftigere Variante wäre besser.`);
  }

  const a = cfg.anfrage || {};
  if (a.endpunkt) {
    if (a.endpunkt !== '/api/anfrage' && !istHttps(a.endpunkt)) fehler.push('anfrage.endpunkt: leer, „/api/anfrage“ oder eine https-Adresse.');
    hinweise.push('Versand über den Server: In Vercel RESEND_API_KEY, ANFRAGE_AN und ANFRAGE_VON setzen und eine Testanfrage schicken.');
  } else if (!b.email && !b.whatsapp) {
    fehler.push('Ohne anfrage.endpunkt braucht es betrieb.email oder betrieb.whatsapp, sonst kann niemand anfragen.');
  }
  if (!Array.isArray(a.ablauf) || !a.ablauf.length || a.ablauf.some((s) => typeof s !== 'string' || !s.trim())) {
    fehler.push('anfrage.ablauf braucht mindestens einen Satz.');
  }

  const preise = cfg.preise || {};
  let wieBeispiel = 0;
  for (const teil of TEILE) {
    const p = preise[teil];
    if (p === null || p === undefined) continue;
    if (!Array.isArray(p) || p.length !== 2 || !p.every((v) => Number.isFinite(v) && v > 0) || p[0] > p[1]) {
      fehler.push(`preise.${teil} muss [von, bis] in Euro sein, oder null.`);
    } else if (p[0] === BEISPIELPREISE[teil][0] && p[1] === BEISPIELPREISE[teil][1]) wieBeispiel++;
  }
  if (echt && wieBeispiel) hinweise.push(`${wieBeispiel} Preise sind noch die Beispielwerte. Stimmen sie für diese Werkstatt?`);

  const einbetten = cfg.einbetten || [];
  for (const u of einbetten) {
    let ok = false;
    try { const x = new URL(u); ok = x.protocol === 'https:' && x.origin === u; } catch { /* ungültig */ }
    if (!ok) fehler.push(`einbetten: „${u}“ muss ein Ursprung wie https://www.werkstatt.at sein (ohne / am Ende).`);
  }
  const vercelPfad = new URL('../vercel.json', import.meta.url);
  if (!existsSync(vercelPfad) || readFileSync(vercelPfad, 'utf8') !== vercelText(cfg)) {
    fehler.push('vercel.json passt nicht zur Konfiguration: npm run vercel ausführen.');
  }

  return { fehler, hinweise };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { fehler, hinweise } = pruefe(roh);
  for (const h of hinweise) console.log('Hinweis: ' + h);
  for (const f of fehler) console.log('FEHLER:  ' + f);
  if (fehler.length) {
    console.log(`\n${fehler.length} Fehler. Bitte in hoerprobe.config.js beheben.`);
    process.exit(1);
  }
  console.log('\nKonfiguration ist in Ordnung.');
}
