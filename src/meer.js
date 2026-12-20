/* Himmel hinter „Diese Probleme löse ich.“ – Ersatz für Browser ohne CSS-Scroll-Zeitleiste (ältere Safari, Firefox).
   Chrome und neue Safari bewegen die Ebenen selbst (src/styles/meer.css); dort tut diese Datei nichts.
   Dieselben Werte wie in meer.css: Bereich [Abschnitt von, Prozent, Abschnitt bis, Prozent], translate (y) in vh, opacity (o). */
const meer = document.querySelector('.meer');
const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const kann = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');

if (meer && !ruhig && !kann) {
  const ebenen = [
    ['.meer__wolken--fern', ['entry', 0, 'contain', 100], { y: [-12, 24] }],
    ['.meer__wolken--nah', ['entry', 0, 'contain', 100], { y: [-20, 45], o: [0.35, 0.25] }],
    ['.meer__nebel--steht', ['contain', 0, 'contain', 14], { o: [1, 0] }],
    ['.meer__nebel--sinkt', ['contain', 0, 'contain', 26], { y: [0, 48], o: [1, 0] }],
    ['.meer__sonne', ['contain', 0, 'contain', 34], { y: [32, 0] }],
    ['.sonne__hof', ['contain', 0, 'contain', 34], { o: [0.6, 1] }],
    ['.meer__schein', ['contain', 0, 'contain', 34], { o: [0.25, 0.7] }],
  ].map(([sel, bereich, werte]) => [meer.querySelector(sel), bereich, werte]).filter(([el]) => el);

  // Strecke s = wie weit der Himmel schon von unten hereingekommen ist (0 = Oberkante am unteren Bildschirmrand)
  const stelle = (teil, prozent, vh, h) => {
    const p = prozent / 100;
    if (teil === 'entry') return p * vh;
    if (teil === 'contain') return vh + p * Math.max(0, h - vh);
    return h + p * vh;   // exit
  };
  const mix = ([a, b], t) => a + (b - a) * t;

  let lauf = 0;
  const bild = () => {
    lauf = 0;
    const r = meer.getBoundingClientRect(), vh = window.innerHeight, s = vh - r.top;
    for (const [el, [t0, p0, t1, p1], w] of ebenen) {
      const a = stelle(t0, p0, vh, r.height), b = stelle(t1, p1, vh, r.height);
      const t = Math.min(1, Math.max(0, (s - a) / (b - a || 1)));
      if (w.y) el.style.translate = `0 ${(mix(w.y, t) * vh / 100).toFixed(1)}px`;
      if (w.o) el.style.opacity = mix(w.o, t).toFixed(3);
    }
  };
  const los = () => { if (!lauf) lauf = requestAnimationFrame(bild); };
  window.addEventListener('scroll', los, { passive: true });
  window.addEventListener('resize', los);
  bild();
}
