// Liest public/shello/shello.bin (gzip): Kamerateile, Haende und Beine. Gepackt mit einem eigenen Skript, siehe Aufbau dort: Laenge, JSON-Kopf, Puffer.
import * as T from 'three';
import { luft } from './himmel.js';
export async function ladeDaten(adresse) {
  const a = await fetch(adresse); if (!a.ok) throw new Error('Modell fehlt');
  const buf = await new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const l = new DataView(buf).getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, l))), start = 4 + l;
  const form = (e) => {
    const P = new Uint16Array(buf, start + e.p, e.c * 3), O = new Int16Array(buf, start + e.n, e.c * 2), pos = new Float32Array(e.c * 3), nor = new Float32Array(e.c * 3);
    for (let i = 0; i < e.c; i++) {
      for (let k = 0; k < 3; k++) pos[3 * i + k] = e.min[k] + P[3 * i + k] * e.sk[k];
      let x = O[2 * i] / 32767, y = O[2 * i + 1] / 32767; const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0) { const u = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), v = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = u; y = v; }
      const n = Math.hypot(x, y, z) || 1; nor[3 * i] = x / n; nor[3 * i + 1] = y / n; nor[3 * i + 2] = z / n;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, start + e.i, e.ic), 1));
    if (e.d !== undefined) g.setAttribute('dunkel', new T.BufferAttribute(new Uint8Array(buf, start + e.d, e.c), 1, true));
    return g;
  };
  const stoffe = kopf.stoffe.map((m) => new T.MeshStandardMaterial({ name: m.name, color: new T.Color().setRGB(...m.farbe, T.LinearSRGBColorSpace), roughness: m.rau, metalness: m.metall }));
  const kamera = new T.Group(); for (const t of kopf.teile) { const g = new T.Group(); g.name = t.n; t.netze.forEach((e) => g.add(new T.Mesh(form(e), stoffe[e.s]))); kamera.add(g); await luft(); }
  return { kamera, faust: form(kopf.glieder.faust), wink: form(kopf.glieder.wink), bein: form(kopf.glieder.bein) };
}
