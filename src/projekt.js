/* Projekt-Abschnitt (Vorschau 19.12.2026): setzt --p 0..1 je nach Scroll-Stand im Abschnitt und lässt ihre Website im Fenster durchlaufen.
   Nur transform und eine Variable, kein neues Layout beim Scrollen. Bei „weniger Bewegung“: nichts tun (Endzustand aus dem CSS). */
const sek = document.querySelector('[data-proj]');
const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (sek && !ruhig) {
  sek.setAttribute('data-proj-an', '');
  const blick = sek.querySelector('.proj__blick');
  const seite = sek.querySelector('.proj__seite');
  const wurzel = document.documentElement;
  const kiesel = baueKiesel(sek);
  const klick = baueKlick(sek);
  let p = -1, a = -1, t = -1, g = -1, offen = false;
  const rechne = () => {
    offen = false;
    const r = sek.getBoundingClientRect();
    const weg = Math.max(1, r.height - innerHeight);
    const neu = Math.min(1, Math.max(0, -r.top / weg));
    /* Ausgang (20.12.): wenn der Abschnitt nach oben wegscrollt, schließt sich der Kiesel. 0 = Abschnitt endet unten am Bildschirm, 1 = 32 % weiter */
    const raus = Math.min(1, Math.max(0, (innerHeight - r.bottom) / (innerHeight * 0.32)));
    /* Himmel (20.12. spät): s = wie weit die Oberkante des Abschnitts über dem Bildschirmrand ist, in Bildschirmhöhen (negativ = kommt noch).
       Gebäude: ganz da, bis die Oberkante 30 % unter dem oberen Rand ist; ganz weg, sobald die Bühne oben steht (s = 0).
       Danach bleibt nur die Morgendämmerung, bis das Arbeitsfoto (.proj__grund, ab p = .05) sie zudeckt.
       Oberer Rand: weicher Übergang aus dem Lila, so lang wie der Abstand der Oberkante zum Bildschirmrand (höchstens 24 % der Höhe):
       er wird kürzer, je näher die Bühne nach oben kommt, und ist 0, wenn sie steht. So gibt es nie eine harte Kante. */
    const s = -r.top / innerHeight;
    const tuerme = Math.min(1, Math.max(0, -s / 0.3));
    const rand = Math.round(Math.min(innerHeight * 0.24, Math.max(0, r.top)));
    if (Math.abs(tuerme - t) > 0.0005 || rand !== g) {
      t = tuerme; g = rand;
      sek.style.setProperty('--tuerme', t.toFixed(4));
      sek.style.setProperty('--rand', g + 'px');
    }
    /* solange das Projekt den Bildschirm füllt, blendet die fliegende cody-Wolke aus (Lazars Wunsch 19.12.) */
    wurzel.classList.toggle('im-projekt', r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.5);
    if (Math.abs(neu - p) < 0.0005 && Math.abs(raus - a) < 0.0005) return;
    p = neu; a = raus;
    sek.style.setProperty('--p', p.toFixed(4));
    /* ab p = .42 steht das Fenster gerade: dann läuft ihre Seite bis p = .95 nach unten durch */
    const q = Math.min(1, Math.max(0, (p - 0.42) / 0.53));
    const max = Math.max(0, seite.offsetHeight - blick.clientHeight);
    seite.style.transform = `translate3d(0, ${(-q * max).toFixed(1)}px, 0)`;
    if (kiesel) kiesel.scroll(p, a);
    if (klick) klick.scroll(p);
  };
  const plane = () => { if (!offen) { offen = true; requestAnimationFrame(rechne); } };
  addEventListener('scroll', plane, { passive: true });
  addEventListener('resize', plane);
  seite.complete ? rechne() : seite.addEventListener('load', rechne);
  rechne();
}

/* Kiesel mit OUNJIs Brauen-Foto.
   1. Die Maske beginnt als schmaler Schlitz, der genau über der Braue im Foto liegt (gleiche Koordinaten wie das Bild, 420 × 490),
      und öffnet sich beim Scrollen zum Kiesel. Beide Formen haben dieselben vier Kurven, darum wird Punkt für Punkt überblendet.
   2. Dabei stellt das Foto scharf (leichte Unschärfe → scharf) und zoomt von der Braue ein Stück zurück.
   3. Mit Maus (nicht am Handy): das Foto verschiebt sich ein paar Pixel gegen den Zeiger, wie ein Blick durch eine Lupe.
   4. Ausgang (20.12.): scrollt man weiter, schließt sich der Kiesel wie ein Auge wieder zum Schlitz über der Braue,
      färbt sich dabei OUNJI-Lila, wird zum dünnen Strich und verschwindet. Alles am Scrollen, rückwärts genauso. */
function baueKiesel(sek) {
  const svg = sek.querySelector('.proj__kiesel');
  const pfad = svg && svg.querySelector('.proj__kiesel-pfad');
  const bild = svg && svg.querySelector('.proj__kiesel-bild');
  const ton = svg && svg.querySelector('.proj__kiesel-ton');
  if (!svg || !pfad || !bild) return null;

  const ZU  = [290, 88,  340, 84, 395, 92, 408, 135,  410, 170, 340, 166, 270, 172,  190, 180, 120, 210, 72, 242,  110, 180, 200, 100, 290, 88];   /* Schlitz entlang der Braue (Foto 2, erweitert) */
  const AUF = [285.5, 11.8,  399.4, 13.6, 470, 119.2, 467.7, 217.7,  465.4, 334.1, 331.1, 420, 194.5, 418.2,  80.6, 416.4, 10, 325.1, 12.3, 208.7,  14.6, 92.4, 160.3, 10, 285.5, 11.8];   /* dieselbe Kieselform, nur breiter (20.12.) */
  const MITTE = [240, 165];            /* Mitte der Braue im Foto: von hier aus wird gezoomt */
  const ZOOM_ZU = 1.12, ZOOM_AUF = 1; /* offen ohne Zoom: ganze Braue sichtbar; das Bild ist 10 Einheiten größer als der Kiesel, das reicht für die Lupe */
  const LUPE_X = 8, LUPE_Y = 6;

  const sanft = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  let zoom = ZOOM_AUF, lx = 0, ly = 0, zielX = 0, zielY = 0, letzteForm = '', laeuft = false;

  const zeichneBild = () => {
    const [cx, cy] = MITTE;
    bild.setAttribute('transform',
      `translate(${(lx + cx).toFixed(2)} ${(ly + cy).toFixed(2)}) scale(${zoom.toFixed(4)}) translate(${-cx} ${-cy})`);
  };

  const scroll = (p, raus = 0) => {
    const kAuf = sanft(klemme((p - 0.5) / 0.32));        /* Öffnen: 0 = Schlitz, 1 = Kiesel */
    const kZu = sanft(klemme(raus / 0.6));               /* Ausgang: das Auge schließt sich */
    const k = kAuf * (1 - kZu);
    const zahlen = ZU.map((z, i) => (z + (AUF[i] - z) * k).toFixed(1));
    let d = `M${zahlen[0]} ${zahlen[1]}`;
    for (let i = 2; i < zahlen.length; i += 6) d += ` C${zahlen.slice(i, i + 6).join(' ')}`;
    d += ' Z';
    if (d !== letzteForm) { pfad.setAttribute('d', d); letzteForm = d; }

    zoom = ZOOM_ZU + (ZOOM_AUF - ZOOM_ZU) * k;
    zeichneBild();

    /* scharf stellen: in den ersten 60 % des Öffnens, Stärke passend zur Größe des Kiesels */
    const unschaerfe = 3 * (1 - klemme(kAuf / 0.6)) * (svg.clientWidth / 250);   /* nur beim Öffnen, der Ausgang bleibt scharf */
    svg.style.filter = unschaerfe > 0.05 ? `blur(${unschaerfe.toFixed(2)}px)` : '';

    /* Ausgang: Lila legt sich über das Foto, dann wird der Schlitz zum dünnen Strich und blendet aus */
    if (ton) ton.setAttribute('opacity', (0.9 * sanft(klemme(raus / 0.55))).toFixed(3));
    const duenn = sanft(klemme((raus - 0.55) / 0.45));
    if (duenn > 0) {
      const [cx, cy] = MITTE;
      pfad.setAttribute('transform', `translate(${cx} ${cy}) scale(${(1 - 0.3 * duenn).toFixed(4)} ${(1 - 0.88 * duenn).toFixed(4)}) translate(${-cx} ${-cy})`);
    } else if (pfad.hasAttribute('transform')) pfad.removeAttribute('transform');
    svg.style.setProperty('--zu', duenn.toFixed(3));
  };

  /* Lupe: nur mit Maus und nur, wenn der Kiesel offen ist */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const buehne = sek.querySelector('.proj__buehne') || sek;
    const schritt = () => {
      lx += (zielX - lx) * 0.12;
      ly += (zielY - ly) * 0.12;
      zeichneBild();
      if (Math.abs(zielX - lx) > 0.05 || Math.abs(zielY - ly) > 0.05) requestAnimationFrame(schritt);
      else { lx = zielX; ly = zielY; zeichneBild(); laeuft = false; }
    };
    const starte = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } };
    buehne.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect();
      if (!r.width) return;
      const offen = (zoom - ZOOM_ZU) / (ZOOM_AUF - ZOOM_ZU);   /* 0..1, Lupe erst bei offenem Kiesel */
      const nx = klemme((e.clientX - (r.left + r.width / 2)) / (r.width * 1.5), -1, 1);
      const ny = klemme((e.clientY - (r.top + r.height / 2)) / (r.height * 1.5), -1, 1);
      zielX = -nx * LUPE_X * offen;
      zielY = -ny * LUPE_Y * offen;
      starte();
    }, { passive: true });
    buehne.addEventListener('pointerleave', () => { zielX = 0; zielY = 0; starte(); }, { passive: true });
  }

  return { scroll };
}

/* „Klick mich.“ mit Live-Effekt „Brauen-Lifting“ (20.12.2026, eigene Idee, nicht von 43):
   1. Mit Maus: Buchstaben in der Nähe des Zeigers werden fetter (Schriftgewicht 400 → 800), heben und neigen sich leicht
      und färben sich OUNJI-Lila, wie Brauenhärchen, die das Bürstchen nach oben kämmt. Der Effekt folgt dem Zeiger live.
   2. Zeiger auf dem Link oder Tastatur-Fokus: alle Buchstaben heben sich nacheinander von links nach rechts, der Pfeil kommt dazu.
   3. Sobald der Link erscheint (auch am Handy): ein Bürstenstrich läuft einmal durch alle Buchstaben.
   Feste Breite pro Buchstabe (gemessen bei 800), damit beim Fetterwerden nichts verrutscht. */
function baueKlick(sek) {
  const link = sek.querySelector('.proj__klick');
  const text = link && link.querySelector('.proj__klick-text');
  if (!text) return null;

  const zeichen = [...text.textContent];
  text.textContent = '';
  const bs = zeichen.map((z) => {
    const s = document.createElement('span');
    s.className = 'bs';
    s.textContent = z === ' ' ? '\u00a0' : z;
    text.appendChild(s);
    return s;
  });

  const messe = () => {
    bs.forEach((s) => { s.style.width = ''; s.style.fontWeight = '800'; });
    const breiten = bs.map((s) => s.getBoundingClientRect().width);
    bs.forEach((s, i) => { s.style.width = `${breiten[i].toFixed(2)}px`; s.style.fontWeight = ''; });
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(messe);
  addEventListener('resize', messe);

  const n = bs.length;
  const jetzt = new Array(n).fill(0);
  let nah = new Array(n).fill(0);
  let drauf = false, draufSeit = 0, welleSeit = -1, laeuft = false, warSichtbar = false;
  const RADIUS = 150, VERSATZ = 45, DAUER = 520;
  const glatt = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

  const ziel = (i, t) => {
    let z = nah[i];
    if (drauf) z = Math.max(z, glatt((t - draufSeit - i * 35) / 260));
    if (welleSeit >= 0) {
      const x = (t - welleSeit - i * VERSATZ) / DAUER;
      if (x > 0 && x < 1) z = Math.max(z, Math.sin(Math.PI * x));
    }
    return z;
  };

  const schritt = (t) => {
    let bewegt = false;
    for (let i = 0; i < n; i++) {
      const z = ziel(i, t);
      jetzt[i] += (z - jetzt[i]) * 0.22;
      if (Math.abs(z - jetzt[i]) > 0.002) bewegt = true; else jetzt[i] = z;
      bs[i].style.setProperty('--l', jetzt[i].toFixed(3));
    }
    const welleLaeuft = welleSeit >= 0 && t - welleSeit < (n - 1) * VERSATZ + DAUER;
    if (!welleLaeuft) welleSeit = -1;
    if (bewegt || welleLaeuft || (drauf && t - draufSeit < n * 35 + 300)) requestAnimationFrame(schritt);
    else laeuft = false;
  };
  const starte = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } };
  const welle = () => { welleSeit = performance.now(); starte(); };

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const buehne = sek.querySelector('.proj__buehne') || sek;
    buehne.addEventListener('pointermove', (e) => {
      nah = bs.map((s) => {
        const r = s.getBoundingClientRect();
        const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
        return glatt(1 - d / RADIUS);
      });
      starte();
    }, { passive: true });
    buehne.addEventListener('pointerleave', () => { nah = nah.map(() => 0); starte(); }, { passive: true });
  }
  const an = () => { drauf = true; draufSeit = performance.now(); starte(); };
  const aus = () => { drauf = false; starte(); };
  link.addEventListener('pointerenter', an);
  link.addEventListener('pointerleave', aus);
  link.addEventListener('focus', an);
  link.addEventListener('blur', aus);

  /* Bürstenstrich, sobald der Link ganz da ist (p ≥ .72); beim Zurückscrollen wieder scharf gestellt */
  const scroll = (p) => {
    const sichtbar = p >= 0.72;
    if (sichtbar && !warSichtbar) welle();
    warSichtbar = sichtbar;
  };
  return { scroll };
}
