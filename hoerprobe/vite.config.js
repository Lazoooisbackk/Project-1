import { defineConfig } from 'vite';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import config from './hoerprobe.config.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Setzt die Angaben der Werkstatt aus hoerprobe.config.js in index.html ein (%BETRIEB% usw.)
function werkstattAngaben() {
  const b = config.betrieb || {};
  const werte = {
    BETRIEB: b.name,
    ADRESSE: b.adresse,
    TELEFON: b.telefon,
    TEL_HREF: 'tel:' + String(b.telefon || '').replace(/[^\d+]/g, ''),
    OEFFNUNGSZEITEN: b.oeffnungszeiten,
    WEBSITE: b.website || './',
    IMPRESSUM: b.impressum,
    DATENSCHUTZ: b.datenschutz,
    ROBOTS: config.demo ? 'noindex' : 'index, follow',
  };
  let ausgabe = '';
  return {
    name: 'hoerprobe-werkstatt',
    configResolved(c) { ausgabe = resolve(c.root, c.build.outDir); },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/%([A-Z_]+)%/g, (m, k) => (k in werte ? esc(werte[k]) : m));
      },
    },
    // Ohne Demo-Modus werden die Beispiel-Geräusche nicht mit ausgeliefert
    closeBundle() {
      if (!config.demo && ausgabe) rmSync(resolve(ausgabe, 'beispiele'), { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [werkstattAngaben()],
  worker: { format: 'es' },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
  },
  server: { port: 5174 },
});
