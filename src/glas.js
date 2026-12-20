/* Milchglas-Widgets in „Diese Probleme löse ich.“ (src/styles/glas.css)
   - Jede Szene spielt einmal, wenn sie selbst zu 60 % im Bild ist (nicht schon, wenn nur der Kopf der Karte zu sehen ist),
     und noch einmal beim Darüberfahren (nicht mitten im Lauf).
   - Bis dahin steht sie am Anfang (.wartet hält alle Animationen bei 0 an). Ohne JS oder mit „weniger Bewegung“ steht der Endzustand.
   - Lichtfleck und leuchtende Kante unter dem Zeiger: nur mit Maus, Position als CSS-Variable (--mx, --my), höchstens einmal pro Bild. */
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const karten = [...document.querySelectorAll('.widget')];
const DAUER = 3600;   // längste Szene (Haken und Leuchten: 2,35 s + 1 s) plus etwas Ruhe

if (!ruhig && karten.length && 'IntersectionObserver' in window) {
  const tippen = (demo) => {
    const feld = demo.querySelector('[data-tippen]');
    if (!feld) return;
    const text = feld.dataset.voll || (feld.dataset.voll = feld.textContent);
    clearInterval(feld._uhr);
    let n = 0;
    feld.textContent = '';
    feld._uhr = setInterval(() => {
      n += 1;
      feld.textContent = text.slice(0, n);
      if (n >= text.length) clearInterval(feld._uhr);
    }, Math.round(1050 / text.length));
  };

  const spielen = (karte) => {
    const demo = karte.querySelector('.demo');
    if (!demo || demo.dataset.laeuft) return;
    demo.dataset.laeuft = '1';
    demo.classList.remove('spielt', 'wartet');
    void demo.offsetWidth;   // Neustart erzwingen, damit die Animationen von vorn beginnen
    demo.classList.add('spielt');
    tippen(demo);
    setTimeout(() => { delete demo.dataset.laeuft; }, DAUER);
  };

  karten.forEach((karte) => {
    const demo = karte.querySelector('.demo');
    if (!demo) return;
    demo.classList.add('spielt', 'wartet');
    const feld = demo.querySelector('[data-tippen]');
    if (feld) { feld.dataset.voll = feld.textContent; feld.textContent = ''; }
  });

  const io = new IntersectionObserver((eintraege) => {
    eintraege.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      spielen(e.target.closest('.widget'));
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.6 });
  karten.forEach((k) => { const demo = k.querySelector('.demo'); if (demo) io.observe(demo); });

  if (matchMedia('(hover: hover)').matches) {
    karten.forEach((karte) => {
      let bild = 0;
      karte.addEventListener('pointerenter', () => {
        const demo = karte.querySelector('.demo');
        if (demo && !demo.classList.contains('wartet')) spielen(karte);
      });
      karte.addEventListener('pointermove', (ev) => {
        if (bild) return;
        bild = requestAnimationFrame(() => {
          bild = 0;
          const r = karte.getBoundingClientRect();
          karte.style.setProperty('--mx', `${Math.round(ev.clientX - r.left)}px`);
          karte.style.setProperty('--my', `${Math.round(ev.clientY - r.top)}px`);
        });
      }, { passive: true });
    });
  }
}

/* Entwurf B „geätztes Glas“ (src/styles/wellen.css): ein durchgehendes Wellen-Muster über alle vier Karten.
   Jede Karte bekommt ihren Abstand zum Raster als --wx/--wy, damit ihr Ausschnitt genau dort weitergeht, wo die Nachbarkarte aufhört.
   Nur Position, keine Bewegung: läuft auch mit „weniger Bewegung“. Ohne JS zeigt jede Karte das Muster ab ihrer eigenen Ecke. */
const raster = document.querySelector('.sec--wellen-karten .widgets');
if (raster) {
  const setzen = () => {
    const r = raster.getBoundingClientRect();
    raster.querySelectorAll('.widget').forEach((k) => {
      const kr = k.getBoundingClientRect();
      k.style.setProperty('--wx', `${Math.round(r.left - kr.left)}px`);
      const ty = parseFloat(getComputedStyle(k).translate.split(' ')[1]) || 0;   // Karte gerade angehoben (Maus): ohne die 2 px messen
      k.style.setProperty('--wy', `${Math.round(r.top - kr.top + ty)}px`);
    });
  };
  setzen();
  if ('ResizeObserver' in window) new ResizeObserver(setzen).observe(raster);
  else addEventListener('resize', setzen);
}
