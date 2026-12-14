import roh from '../hoerprobe.config.js';

export const config = roh;
export const betrieb = roh.betrieb || {};

export const nurZiffern = (t) => String(t || '').replace(/[^\d+]/g, '');

export const telHref = (t) => 'tel:' + nurZiffern(t);

export function waHref(nummer, text) {
  const n = nurZiffern(nummer).replace(/^\+/, '').replace(/^00/, '');
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

const euro = (v) => v.toLocaleString('de-AT', { maximumFractionDigits: 0 });

export function preisText(teil) {
  const p = roh.preise && roh.preise[teil];
  if (!Array.isArray(p) || p.length !== 2) return null;
  return `${euro(p[0])} bis ${euro(p[1])} €`;
}

function luminanz(hex) {
  const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(hex || '');
  if (!m) return null;
  const k = m.slice(1).map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2];
}

export const kontrast = (a, b) => {
  const la = luminanz(a), lb = luminanz(b);
  if (la == null || lb == null) return 0;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

// Schrift auf der Akzentfarbe: die Variante mit dem höheren Kontrast
export function schriftAuf(hex) {
  return kontrast(hex, '#FFFFFF') >= kontrast(hex, '#140C08') ? '#FFFFFF' : '#140C08';
}

// Akzentfarbe als Schrift: so weit abdunkeln oder aufhellen, bis sie auf dem Hintergrund lesbar ist
export function lesbar(farbe, hintergrund, ziel = 4.5) {
  const rgb = (h) => h.replace('#', '').match(/../g).map((x) => parseInt(x, 16));
  const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
  const richtung = kontrast(hintergrund, '#000000') > kontrast(hintergrund, '#FFFFFF') ? [0, 0, 0] : [255, 255, 255];
  const a = rgb(farbe);
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const c = hex(a.map((v, i) => v + (richtung[i] - v) * t));
    if (kontrast(c, hintergrund) >= ziel) return c;
  }
  return hex(richtung);
}

export const THEMEN = {
  dunkel: { klasse: 'thema-dunkel', grund: '#0D0B0A', karte: '#1D1A18' },
  hell: { klasse: 'thema-hell', grund: '#F6F4F1', karte: '#F6F4F1' },
};

// CSS-Variablen für Akzent und Schrift, wird beim Bauen an main.css angehängt
export function farbCss(cfg = roh) {
  const akzent = (cfg.farben && cfg.farben.akzent) || '#FF5A1F';
  const thema = THEMEN[(cfg.farben && cfg.farben.thema) || 'dunkel'] || THEMEN.dunkel;
  return `:root, .${thema.klasse} { --akzent: ${akzent}; --akzent-text: ${schriftAuf(akzent)}; --akzent-schrift: ${lesbar(akzent, thema.karte)}; }\n`;
}
