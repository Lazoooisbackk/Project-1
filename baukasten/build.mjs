// Aufruf: node baukasten/build.mjs <kunde>   →   baukasten/dist/<kunde>/
// Ohne Abhängigkeiten. Syntax in den Vorlagen:
//   {{feld}}  {{a.b}}  (escaped)   {{root.feld}} (aus einer Liste heraus)
//   {{#each liste}}…{{/each}}      {{#if feld}}…{{/if}}   (nicht verschachteln)
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = dirname(fileURLToPath(import.meta.url));
const slug = process.argv[2];
if (!slug) throw new Error('Aufruf: node baukasten/build.mjs <kunde>');

const kundeDir = join(base, 'kunden', slug);
const k = JSON.parse(readFileSync(join(kundeDir, 'kunde.json'), 'utf8'));
const vorlageDir = join(base, 'vorlagen', k.vorlage);
const out = join(base, 'dist', slug);

const lookup = (obj, path) => path.split('.').reduce((o, key) => o?.[key], obj);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fehlt = new Set();

function render(tpl, ctx) {
  tpl = tpl.replace(/\{\{#each ([\w.]+)\}\}([\s\S]*?)\{\{\/each\}\}/g, (_, p, inner) => {
    const liste = lookup(k, p);
    if (!Array.isArray(liste)) { fehlt.add(p); return ''; }
    return liste.map((item) => render(inner, item)).join('');
  });
  tpl = tpl.replace(/\{\{#if ([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, p, inner) =>
    resolve(ctx, p) ? render(inner, ctx) : '');
  return tpl.replace(/\{\{([\w.]+)\}\}/g, (_, p) => {
    const v = resolve(ctx, p);
    if (v == null) { fehlt.add(p); return ''; }
    return esc(v);
  });
}
const resolve = (ctx, p) => (p.startsWith('root.') ? lookup(k, p.slice(5)) : lookup(ctx, p));

const html = render(readFileSync(join(vorlageDir, 'index.html'), 'utf8'), k);
if (fehlt.size) throw new Error('Fehlende Felder in kunde.json: ' + [...fehlt].join(', '));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(vorlageDir, out, { recursive: true, filter: (s) => !s.endsWith('index.html') });
if (existsSync(join(kundeDir, 'bilder'))) cpSync(join(kundeDir, 'bilder'), join(out, 'bilder'), { recursive: true });
writeFileSync(join(out, 'index.html'), html);
console.log(`OK  baukasten/dist/${slug}/index.html  (${html.length} Zeichen)`);
