// Schreibt vercel.json aus hoerprobe.config.js (Sicherheits-Header, erlaubte Einbettung).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from '../hoerprobe.config.js';

export function vercelKonfiguration(cfg = config) {
  const rahmen = ["'self'", ...(cfg.einbetten || [])].join(' ');
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${rahmen}`,
  ].join('; ');
  return {
    $schema: 'https://openapi.vercel.sh/vercel.json',
    framework: 'vite',
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    headers: [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'Permissions-Policy', value: 'microphone=(self), camera=(), geolocation=(), payment=()' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/einbetten.js', headers: [{ key: 'Cache-Control', value: 'public, max-age=3600' }, { key: 'Access-Control-Allow-Origin', value: '*' }] },
    ],
  };
}

export const vercelText = (cfg = config) => JSON.stringify(vercelKonfiguration(cfg), null, 2) + '\n';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL('../vercel.json', import.meta.url), vercelText());
  console.log('vercel.json geschrieben.');
}
