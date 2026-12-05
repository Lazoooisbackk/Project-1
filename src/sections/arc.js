/*
  Arbeiten als Bogen (seit 05.12.2026, Lazars Wunsch nach dem Vorbild movo.video; eigener Code). CSS: styles/arc.css.
  Die Bühne bleibt beim Scrollen stehen. Die Karten sitzen auf einem großen Kreis, dessen Mitte weit unter dem Bildschirm liegt.
  Scrollen dreht den Kreis: eine Karte nach der anderen kommt oben in die Mitte. Jede Karte ruht dort kurz.
  Dazu laufen mit: der Schalter oben (weißes Feld), das Wort in der Überschrift, der Farbschein hinter der Karte
  und die Punkte der Bahn.
  Bei „Bewegung reduzieren“ passiert hier nichts: dann stehen die Karten ruhig (Grundform im CSS).
*/
import { ScrollTrigger } from '../utils/gsap.js';
import { $, $$, reducedMotion, clamp, lerp } from '../utils/dom.js';
import { scrollTo } from '../scroll.js';

const RUHE = 0.16;      // Anteil am Anfang und Ende jedes Abschnitts, in dem die Karte in der Mitte ruht
const PUNKT = 13;       // Abstand der Punkte auf der Bahn in px (muss zu stroke-dasharray im CSS passen)

export function initArc() {
  const root = $('[data-arc]');
  if (!root) return;
  const stage = $('.arc__stage', root);
  const wheel = $('.arc__wheel', root);
  const cards = $$('[data-arc-card]', root);
  const btns = $$('[data-arc-go]', root);
  const thumb = $('.arc__thumb', root);
  const reel = $('.arc__reel-track', root);
  const glows = $$('.arc__glow', root);
  const path = $('.arc__orbit path', root);
  const n = cards.length;
  if (!stage || !wheel || n < 2 || reducedMotion()) return;

  /* Der Stapel läuft als Schleife: dafür stehen die Abschnitte ein zweites Mal dahinter (nie beide gleichzeitig sichtbar) */
  $$('.tpl--stapel .tpl__run', root).forEach((run) => {
    Array.from(run.children).forEach((el) => run.appendChild(el.cloneNode(true)));
    run.classList.add('is-loop');
  });

  root.style.setProperty('--n', n);

  let on = false;      // Bogen an? (aus bei sehr niedrigem Bildschirm, z. B. Handy quer)
  let pin = null, lead = null;
  let p = 0;            // Fortschritt der stehenden Bühne, 0 bis 1
  let enter = 0;        // Fortschritt beim Hereinkommen, 0 bis 1
  let R = 1600, step = 0.4, r0 = 1400;
  let segs = [];
  let active = -1;

  const ease = (t) => { const u = clamp((t - RUHE) / (1 - 2 * RUHE), 0, 1); return u * u * (3 - 2 * u); };
  const toIndex = (v) => { const x = clamp(v, 0, 1) * (n - 1); const k = Math.min(Math.floor(x), n - 2); return k + ease(x - k); };

  const render = () => {
    const f = toIndex(p);
    const off = (1 - enter) * (1 - enter) * 0.55;         // beim Hereinkommen stehen die Karten noch etwas rechts
    const deg = (step * 180) / Math.PI;

    cards.forEach((card, i) => {
      const d = Math.abs(i - f);
      card.style.transform = `rotate(${((i - f + off) * deg).toFixed(3)}deg)`;
      card.style.setProperty('--near', clamp(1 - d, 0, 1).toFixed(3));
      const near = d < 0.5, live = d < 0.95;
      if (card._near !== near) { card._near = near; card.classList.toggle('is-near', near); card.style.zIndex = near ? 2 : 1; }
      if (card._live !== live) { card._live = live; card.classList.toggle('is-live', live); }
    });
    glows.forEach((g, i) => { g.style.opacity = clamp(1 - Math.abs(i - f), 0, 1).toFixed(3); });

    if (reel) reel.style.transform = `translate3d(0, ${(-f * 100 / n).toFixed(3)}%, 0)`;

    if (thumb && segs.length === n) {
      const k = Math.min(Math.floor(f), n - 2), t = f - k;
      thumb.style.width = `${lerp(segs[k].w, segs[k + 1].w, t).toFixed(1)}px`;
      thumb.style.transform = `translate3d(${lerp(segs[k].x, segs[k + 1].x, t).toFixed(1)}px, 0, 0)`;
    }
    if (path) path.style.strokeDashoffset = (((f - off) * step * r0) % PUNKT).toFixed(2);

    const now = Math.round(f);
    if (now !== active) {
      active = now;
      btns.forEach((b, i) => b.setAttribute('aria-pressed', i === now ? 'true' : 'false'));
    }
  };

  const measure = () => {
    const vw = stage.clientWidth;
    const cardW = wheel.offsetWidth;
    const tile = $('.arc-card__tile', cards[0]);
    const tileH = tile ? tile.offsetHeight : 300;
    R = clamp(vw * 1.3, 900, 2600);
    /* Die Nachbarkarte soll am Rand ein Stück hereinschauen: am Handy ein schmaler Streifen, am Computer ein Drittel */
    const peek = vw < 700 ? 22 : cardW * 0.3;
    step = Math.asin(clamp((cardW / 2 + vw / 2 - peek) / R, 0.2, 0.75));
    root.style.setProperty('--R', `${R.toFixed(1)}px`);

    /* Bahn aus Punkten: Kreisbogen durch die Mitte der Kacheln, nur der sichtbare Teil */
    r0 = R - tileH / 2;
    if (path) {
      const cx = vw / 2, cy = wheel.offsetTop + R;
      const a = Math.asin(Math.min(0.999, (vw / 2 + 60) / r0));
      const dx = r0 * Math.sin(a), y = cy - r0 * Math.cos(a);
      path.setAttribute('d', `M${(cx - dx).toFixed(1)} ${y.toFixed(1)} A${r0.toFixed(1)} ${r0.toFixed(1)} 0 0 1 ${(cx + dx).toFixed(1)} ${y.toFixed(1)}`);
    }
    segs = btns.map((b) => ({ x: b.offsetLeft, w: b.offsetWidth }));
    render();
  };

  const start = () => {
    if (on) return;
    on = true;
    root.classList.add('is-arc');
    pin = ScrollTrigger.create({
      trigger: root, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => { p = self.progress; render(); },
      onRefresh: (self) => { p = self.progress; measure(); },
    });
    lead = ScrollTrigger.create({
      trigger: root, start: 'top bottom', end: 'top top',
      onUpdate: (self) => { enter = self.progress; render(); },
      onRefresh: (self) => { enter = self.progress; render(); },
    });
    measure();
  };
  const stop = () => {
    if (!on) return;
    on = false;
    pin.kill(); lead.kill(); pin = lead = null;
    root.classList.remove('is-arc');
    cards.forEach((card) => {
      card.style.transform = ''; card.style.zIndex = ''; card.style.removeProperty('--near');
      card.classList.remove('is-near', 'is-live'); card._near = card._live = undefined;
    });
    if (reel) reel.style.transform = '';
    active = -1;
  };

  /* Zu einer Karte springen: Schalter oben, Klick auf eine Karte am Rand, Tastatur-Fokus in einer Karte am Rand */
  const go = (k, opts) => { if (on) scrollTo(Math.round(pin.start + (pin.end - pin.start) * (k / (n - 1))), opts); };
  btns.forEach((b, i) => b.addEventListener('click', () => go(i)));
  cards.forEach((card, i) => {
    card.addEventListener('click', (e) => { if (on && !card._near) { e.preventDefault(); go(i); } });
    card.addEventListener('focusin', () => { if (on && !card._near) go(i, { immediate: true }); });
  });

  /* Sicherung für Browser ohne „overflow: clip“: Springt der Fokus auf eine Karte am Rand, darf die Bühne nicht in sich verrutschen */
  stage.addEventListener('scroll', () => { if (stage.scrollTop || stage.scrollLeft) { stage.scrollTop = 0; stage.scrollLeft = 0; } });

  /* Außerhalb des Bildschirms ruhen die Vorlagen. Kurz davor werden die Bilder schon geladen. */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => root.classList.toggle('is-off', !e.isIntersecting)).observe(stage);
    const early = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      $$('img[loading="lazy"]', root).forEach((img) => { img.loading = 'eager'; });
      early.disconnect();
    }, { rootMargin: '100% 0px' });
    early.observe(root);
  } else {
    root.classList.remove('is-off');
  }

  /* Der Bogen braucht Höhe. Auf sehr niedrigen Bildschirmen (Handy quer) bleiben die Karten ruhig stehen. */
  const tall = window.matchMedia('(min-height: 500px)');
  const sync = () => { if (tall.matches) start(); else stop(); ScrollTrigger.refresh(); };
  tall.addEventListener('change', sync);
  if (tall.matches) start();

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (on) measure(); });
}
