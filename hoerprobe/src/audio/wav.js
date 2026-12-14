// Mono-Aufnahme als 16-Bit-WAV: spielt überall ab und geht so mit der Anfrage an die Werkstatt.
export function alsWav(samples, sr) {
  const n = samples.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const text = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  text(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); text(8, 'WAVE');
  text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  text(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buf;
}

// Einfache Umrechnung der Abtastrate (nur nötig, wenn der Browser nicht selbst umrechnet):
// Tiefpass vor dem Verkleinern, dann linear interpolieren.
export function umrechnen(samples, von, nach) {
  if (von === nach) return samples;
  let quelle = samples;
  if (nach < von) {
    const grenz = 0.45 * nach;
    const a = Math.exp((-2 * Math.PI * grenz) / von);
    quelle = new Float32Array(samples.length);
    for (let durchgang = 0; durchgang < 2; durchgang++) {
      let y = 0;
      const ein = durchgang === 0 ? samples : quelle;
      for (let i = 0; i < ein.length; i++) { y = (1 - a) * ein[i] + a * y; quelle[i] = y; }
    }
  }
  const laenge = Math.floor((quelle.length * nach) / von);
  const out = new Float32Array(laenge);
  const q = von / nach;
  for (let i = 0; i < laenge; i++) {
    const p = i * q, j = Math.floor(p), f = p - j;
    out[i] = quelle[j] * (1 - f) + (quelle[Math.min(j + 1, quelle.length - 1)] || 0) * f;
  }
  return out;
}
