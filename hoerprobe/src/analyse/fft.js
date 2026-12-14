// Radix-2-FFT für reelle Eingaben. Ein Objekt je Fenstergröße, Puffer werden wiederverwendet.
export function erstelleFFT(n) {
  if (n < 2 || (n & (n - 1)) !== 0) throw new Error('FFT-Größe muss eine Zweierpotenz sein');
  const bits = Math.log2(n);
  const umkehr = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    let r = 0;
    for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
    umkehr[i] = r;
  }
  const cos = new Float64Array(n / 2);
  const sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n);
    sin[i] = -Math.sin((2 * Math.PI * i) / n);
  }
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const fenster = new Float64Array(n);
  for (let i = 0; i < n; i++) fenster[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n);

  // Betragsspektrum (n/2 + 1 Werte) eines Ausschnitts ab `start`, mit Hann-Fenster
  function betrag(signal, start, ziel) {
    for (let i = 0; i < n; i++) {
      const j = start + i;
      const x = j >= 0 && j < signal.length ? signal[j] : 0;
      re[umkehr[i]] = x * fenster[i];
      im[umkehr[i]] = 0;
    }
    for (let groesse = 2; groesse <= n; groesse <<= 1) {
      const halb = groesse >> 1;
      const schritt = n / groesse;
      for (let i = 0; i < n; i += groesse) {
        for (let k = 0; k < halb; k++) {
          const a = i + k, b = a + halb;
          const wr = cos[k * schritt], wi = sin[k * schritt];
          const tr = re[b] * wr - im[b] * wi;
          const ti = re[b] * wi + im[b] * wr;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
        }
      }
    }
    for (let k = 0; k <= n / 2; k++) ziel[k] = Math.hypot(re[k], im[k]);
    return ziel;
  }

  return { n, betrag };
}
