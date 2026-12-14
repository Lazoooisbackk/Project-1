// Wellenform als Balken auf einem Canvas, mit Fortschritt, Marken (Klicks) und optionalem Suchregler.
import { el, zeit } from './dom.js';

export class Wellenform {
  constructor(peaks, { balken = 2, luecke = 1.5, hoehe = 36, regler = null } = {}) {
    this.peaks = peaks;
    this.balken = balken;
    this.luecke = luecke;
    this.fortschritt = 0;
    this.marken = [];
    this.markenBis = -1;
    this.scan = -1;
    this.canvas = el('canvas', { class: 'wf__canvas', 'aria-hidden': 'true' });
    this.knoten = el('div', { class: 'wf' }, this.canvas);
    this.knoten.style.height = hoehe + 'px';
    if (regler) {
      // unsichtbarer Schieberegler über der Grafik: bedienbar mit Tastatur und Screenreader
      this.regler = el('input', { class: 'wf__regler', type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': regler.label });
      this.regler.addEventListener('input', () => regler.onSuche(Number(this.regler.value) / 1000));
      this.knoten.append(this.regler);
      this.reglerDauer = regler.dauer || 0;
    }
    this.beobachter = new ResizeObserver(() => this.zeichne());
    this.beobachter.observe(this.knoten);
  }

  setFortschritt(p) {
    const neu = Math.max(0, Math.min(1, p || 0));
    if (Math.abs(neu - this.fortschritt) < 0.0005) return;
    this.fortschritt = neu;
    if (this.regler && document.activeElement !== this.regler) {
      this.regler.value = String(Math.round(neu * 1000));
      if (this.reglerDauer) this.regler.setAttribute('aria-valuetext', `${zeit(neu * this.reglerDauer)} von ${zeit(this.reglerDauer)}`);
    }
    this.zeichne();
  }

  // Marken: Zeitpunkte 0..1; bis zum Fortschritt werden sie hervorgehoben
  setMarken(marken) { this.marken = marken || []; this.zeichne(); }

  setScan(p) { this.scan = p; this.zeichne(); }

  farbe(name, ersatz) {
    return getComputedStyle(this.knoten).getPropertyValue(name).trim() || ersatz;
  }

  zeichne() {
    const c = this.canvas;
    const w = this.knoten.clientWidth, h = this.knoten.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const leise = this.farbe('--wf-leise', 'rgba(255,255,255,.3)');
    const laut = this.farbe('--wf-laut', '#fff');
    const marke = this.farbe('--wf-marke', '#ff5a1f');
    const schritt = this.balken + this.luecke;
    const anzahl = Math.max(1, Math.floor(w / schritt));
    const mitte = h / 2;
    for (let i = 0; i < anzahl; i++) {
      const p0 = i / anzahl;
      const idx = Math.min(this.peaks.length - 1, Math.floor(p0 * this.peaks.length));
      const bis = Math.min(this.peaks.length, Math.floor(((i + 1) / anzahl) * this.peaks.length));
      let v = this.peaks[idx] || 0;
      for (let j = idx; j < bis; j++) v = Math.max(v, this.peaks[j]);
      const bh = Math.max(1.5, v * (h - 2));
      g.fillStyle = p0 < this.fortschritt ? laut : leise;
      g.fillRect(i * schritt, mitte - bh / 2, this.balken, bh);
    }
    if (this.marken.length) {
      g.fillStyle = marke;
      for (const m of this.marken) {
        const x = Math.round(m * w);
        g.globalAlpha = m <= this.fortschritt ? 1 : 0.45;
        g.fillRect(x - 0.75, h - 5, 1.5, 5);
      }
      g.globalAlpha = 1;
    }
    const kopf = this.scan >= 0 ? this.scan : this.fortschritt > 0 && this.fortschritt < 1 ? this.fortschritt : -1;
    if (kopf >= 0) {
      g.fillStyle = marke;
      g.fillRect(Math.round(kopf * w) - 1, 0, 2, h);
    }
  }

  entfernen() {
    this.beobachter.disconnect();
    this.knoten.remove();
  }
}
