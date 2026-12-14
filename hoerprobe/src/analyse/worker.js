import { analysiere } from './merkmale.js';

self.addEventListener('message', (e) => {
  const { id, samples, sr } = e.data || {};
  try {
    self.postMessage({ id, ergebnis: analysiere(samples, sr) });
  } catch (err) {
    self.postMessage({ id, fehler: String((err && err.message) || err) });
  }
});
