import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relativer base-Pfad: läuft unter einer Domain-Root (Vercel) genauso wie unter einem Unterpfad.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        impressum: resolve(__dirname, 'impressum.html'),
        datenschutz: resolve(__dirname, 'datenschutz.html'),
        notfound: resolve(__dirname, '404.html'),
      },
    },
  },
  server: { port: 5173 },
});
