// Analyse im Hintergrund (Web Worker), damit die Seite flüssig bleibt. Geht das nicht, rechnet die Seite selbst.
import { analysiere } from './merkmale.js';

let worker = null;
let kaputt = false;
let zaehler = 0;
const offen = new Map();

function holeWorker() {
  if (kaputt) return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.addEventListener('message', (e) => {
      const { id, ergebnis, fehler } = e.data || {};
      const p = offen.get(id);
      if (!p) return;
      offen.delete(id);
      if (fehler) p.reject(new Error(fehler)); else p.resolve(ergebnis);
    });
    worker.addEventListener('error', () => {
      kaputt = true;
      worker = null;
      for (const [, p] of offen) p.ersatz();
      offen.clear();
    });
    return worker;
  } catch {
    kaputt = true;
    return null;
  }
}

async function direkt(samples, sr) {
  return analysiere(samples, sr);
}

export function analysiereImHintergrund(samples, sr) {
  const w = holeWorker();
  if (!w) return direkt(samples, sr);
  return new Promise((resolve, reject) => {
    const id = ++zaehler;
    offen.set(id, { resolve, reject, ersatz: () => direkt(samples, sr).then(resolve, reject) });
    w.postMessage({ id, samples, sr });
  });
}
