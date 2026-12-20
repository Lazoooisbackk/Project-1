/*
  Open codey – kleines Skript. Die Seite funktioniert auch ohne (Texte, Links, Knöpfe stehen im HTML).
  1) Menü am Handy  2) Wolke fällt beim Scrollen im Hintergrund mit  3) Notiz-Formular
*/
const ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 1) Menü ---------- */
const nav = document.querySelector('[data-nav]');
const menu = document.querySelector('[data-menu]');
if (nav && menu) {
  /* Der Name des Knopfes bleibt immer „Menü“; ob offen oder zu, sagt aria-expanded */
  const zu = () => { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); };
  menu.addEventListener('click', () => {
    const offen = nav.classList.toggle('is-open');
    menu.setAttribute('aria-expanded', String(offen));
  });
  nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', zu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { zu(); menu.focus(); } });
  document.addEventListener('click', (e) => { if (!nav.contains(e.target)) zu(); });
  /* Wandert der Fokus aus der Leiste hinaus (Tab), klappt das Menü zu und verdeckt nichts mehr */
  nav.addEventListener('focusout', (e) => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) zu(); });
}

/* ---------- 2) Wolke: fällt beim Scrollen im Hintergrund mit ----------
   Am Start steht sie gerade über dem Namen. Beim Scrollen kippt sie nach rechts, pendelt im Slalom links/rechts durch den Bildschirm
   (hinter den Karten verschwindet sie kurz) und landet am Ende neben dem Kontakt. Sie bleibt dabei gleich groß, bis sie landet.
   Bewegt wird nur transform an einem fest stehenden Bild: kein neues Layout beim Scrollen.
   Ohne Skript oder bei „weniger Bewegung“ stehen beide Wolken einfach an ihrem Platz. */
const startBild = document.querySelector('[data-wolke-start] img');
const zielBild = document.querySelector('[data-wolke-ziel]');
if (startBild && zielBild && !ruhig) {
  const wurzel = document.documentElement;
  const flug = document.createElement('div');
  flug.className = 'flieger'; flug.setAttribute('aria-hidden', 'true');
  /* fünf blasse Echos ziehen dem Logo nach (Bewegung: src/styles/pflaume.css), das Logo selbst liegt oben */
  for (let i = 5; i >= 0; i--) {
    const el = document.createElement('img');
    el.src = i ? '/figuren/cody-echo.svg' : '/figuren/cody-linie.svg';
    el.alt = ''; el.className = `echo echo--${i}`;
    flug.append(el);
  }
  /* Spur: zwei unscharfe Abbilder ziehen der Wolke im freien Flug nach (weiter hinten = blasser und träger) */
  const spur = [].map(([o, zeit]) => {
    const el = startBild.cloneNode();
    el.className = 'spur'; el.removeAttribute('fetchpriority'); el.setAttribute('aria-hidden', 'true');
    return { el, o, zeit, x: 0, y: 0, r: 0, k: 1, da: false, sicht: -1 };
  });

  const mix = (a, b, t) => a + (b - a) * t;
  const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const grenze = (x, g) => Math.max(-g, Math.min(g, x));

  let b0 = 0, h0 = 0, bGesetzt = 0;   // Größe der Wolke am Start
  let ist = null;                     // wo sie gerade ist
  let tempo = 0, sAlt = 0, tAlt = 0;  // Scroll-Tempo in px pro Sekunde, geglättet
  let lauf = 0, durchAlt = -1;

  /* Wo soll die Wolke bei Scroll-Stand s sein? Alles in Bildschirm-Koordinaten (Mitte der Wolke). */
  const soll = (s) => {
    const vw = wurzel.clientWidth, vh = window.innerHeight;
    const a = startBild.getBoundingClientRect(), z = zielBild.getBoundingClientRect();
    b0 = startBild.offsetWidth; h0 = startBild.offsetHeight;
    /* Flug: Slalom um die Mitte, am Rand schaut sie zu etwa 80 % herein; immer nach rechts gekippt (17 bis 31 Grad) */
    const welle = (2 * Math.PI * s) / (vh * 1.7);
    const fx = vw / 2 + Math.max(0, vw / 2 - b0 * 0.3) * Math.sin(welle);
    const fy = vh * (0.52 - 0.07 * Math.cos(2 * welle));
    const fr = 24 + 7 * Math.cos(welle);
    const ab = weich(0, vh * 0.75, s);                                     // 0 = am Start, 1 = im Flug
    /* Landung: beginnt 0,8 Bildschirme, bevor ihr Platz beim Kontakt in der Mitte steht (oder die Seite zu Ende ist) */
    const zx = z.left + z.width / 2, zy = z.top + z.height / 2;
    const ende = Math.min(s + zy - vh / 2, wurzel.scrollHeight - vh);
    const an = weich(ende - vh * 0.8, ende, s);                            // 1 = gelandet
    const frei = ab * (1 - an);                                            // Anteil freier Flug
    return {
      x: mix(mix(a.left + a.width / 2, fx, ab), zx, an),
      y: mix(mix(a.top + a.height / 2, fy, ab), zy, an) - grenze(tempo * 0.08, vh * 0.14) * frei,   // beim schnellen Scrollen zieht es sie kurz mit, dann sinkt sie zurück
      r: mix(mix(0, fr, ab), 0, an)   /* landet gerade (Lazar 20.12. spät: Cody beim Kontakt klein und gerade) */ + grenze(tempo * 0.005, 7) * frei,
      k: mix(1, zielBild.offsetWidth / b0, an),
      frei,
    };
  };

  const bild = (t) => {
    const s = window.scrollY, dt = Math.min(64, Math.max(1, t - tAlt)); tAlt = t;
    tempo += (((s - sAlt) / dt) * 1000 - tempo) * (1 - Math.exp(-dt / 160)); sAlt = s;
    const z = soll(s);
    /* an Start und Ziel sitzt sie fest am Platz, im Flug schwebt sie weich nach */
    const f = ist && z.frei > 0.002 ? 1 - Math.exp(-dt / mix(30, 130, z.frei)) : 1;
    if (!ist) ist = { ...z };
    let rest = Math.abs(tempo) / 40;
    for (const n of ['x', 'y', 'r', 'k']) {
      const d = z[n] - ist[n]; ist[n] += d * f;
      rest = Math.max(rest, Math.abs(d * (1 - f)) * (n === 'k' ? 300 : 1));
    }
    for (const g of spur) {
      if (!g.da) { g.x = ist.x; g.y = ist.y; g.r = ist.r; g.k = ist.k; g.da = true; }
      const fg = z.frei > 0.002 ? 1 - Math.exp(-dt / g.zeit) : 1;
      for (const n of ['x', 'y', 'r', 'k']) { const d = ist[n] - g[n]; g[n] += d * fg; if (n !== 'k') rest = Math.max(rest, Math.abs(d * (1 - fg))); }
      if (b0 !== bGesetzt) g.el.style.width = `${b0}px`;
      g.el.style.transform = `translate3d(${(g.x - b0 / 2).toFixed(1)}px,${(g.y - h0 / 2).toFixed(1)}px,0) rotate(${g.r.toFixed(2)}deg) scale(${g.k.toFixed(3)})`;
      /* nur sichtbar, solange sie hinter der Wolke herzieht: liegt sie genau darunter, ist sie weg (sonst würde es dort zu hell für die Schrift) */
      const sicht = Math.round(g.o * z.frei * Math.min(1, Math.hypot(ist.x - g.x, ist.y - g.y) / 140) * 100) / 100;
      if (sicht !== g.sicht) { g.el.style.opacity = String(sicht); g.sicht = sicht; }
    }
    if (b0 !== bGesetzt) { flug.style.width = `${b0}px`; bGesetzt = b0; }
    /* Im freien Flug ist die Wolke nur ein Schimmer (22 %): so bleibt weiße Schrift, hinter der sie durchzieht, lesbar (mind. 4,6 : 1).
       Am Start und beim Landen ist sie voll da. */
    const durch = Math.round((1 - 0.78 * z.frei) * 100) / 100;
    if (durch !== durchAlt) { flug.style.opacity = String(durch); durchAlt = durch; }
    flug.style.transform = `translate3d(${(ist.x - b0 / 2).toFixed(1)}px,${(ist.y - h0 / 2).toFixed(1)}px,0) rotate(${ist.r.toFixed(2)}deg) scale(${ist.k.toFixed(3)})`;
    lauf = rest > 0.25 ? requestAnimationFrame(bild) : 0;   /* steht alles still, läuft auch nichts mehr */
  };
  const los = () => { if (!lauf) { tAlt = performance.now() - 16; sAlt = window.scrollY; lauf = requestAnimationFrame(bild); } };

  const start = () => {
    document.body.insertBefore(flug, document.body.firstChild);
    for (const g of spur) document.body.insertBefore(g.el, flug);   // die Spur liegt unter der Wolke
    tAlt = performance.now() - 16; sAlt = window.scrollY;
    bild(performance.now());
    wurzel.classList.add('fall');
    window.addEventListener('scroll', los, { passive: true });
    window.addEventListener('resize', los);
    window.addEventListener('load', los);
    if ('ResizeObserver' in window) new ResizeObserver(los).observe(document.body);   // rutscht die Seite (Schrift, Bilder), sitzt die Wolke wieder richtig
  };
  /* erst übernehmen, wenn das Intro (boot.js, .intro-an) und die Ankunft beim Laden vorbei sind und das Bild fertig ist: so springt nichts */
  const introVorbei = async () => { while (wurzel.classList.contains('intro-an')) await warte(60); };
  const ankunft = () => (startBild.getAnimations ? Promise.all(startBild.getAnimations().map((x) => x.finished)) : warte(1000));
  introVorbei().then(ankunft).catch(() => {})
    .then(() => (flug.decode ? flug.decode().catch(() => {}) : null))
    .then(start);
}

/* ---------- 4) Bewegung beim Scrollen (Fassung 2) ----------
   Titel erscheinen Wort für Wort, Karten springen nacheinander herein, die Preise zählen hoch, Linien ziehen sich (effekte.css).
   Erst wenn der IntersectionObserver da ist, bekommt die Seite .rev-an; erst dann ist unten etwas unsichtbar.
   Ohne Skript, ohne Observer oder bei „weniger Bewegung“ bleibt alles unverändert stehen. */
if (!ruhig && 'IntersectionObserver' in window) {
  const wurzel = document.documentElement;
  /* Titel in Wörter teilen (der Text bleibt derselbe) */
  document.querySelectorAll('.sec__title').forEach((h) => {
    const worte = h.textContent.trim().split(/\s+/);
    h.textContent = '';
    worte.forEach((wort, i) => {
      const s = document.createElement('span');
      s.className = 'w'; s.style.setProperty('--w', i); s.textContent = wort;
      h.append(s);
      if (i < worte.length - 1) h.append(' ');
    });
  });
  /* Instagram-Fläche im Kontakt: Namen in Buchstaben teilen, Breite messen, erst dann läuft die Schleife (sections.css, .griff) */
  const griff = document.querySelector('[data-griff]');
  if (griff) {
    const name = griff.querySelector('.griff__name'), zeichen = [...name.textContent];
    name.textContent = '';
    zeichen.forEach((z, i) => { const b = document.createElement('i'); b.textContent = z; b.style.setProperty('--n', i); name.append(b); });
    griff.style.setProperty('--z', zeichen.length - 1);
    const messen = () => { const w = griff.offsetWidth; if (w) { griff.style.setProperty('--w', `${w}px`); griff.classList.add('is-live'); } };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(messen);
    let breite = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== breite) { breite = window.innerWidth; messen(); } });
    new IntersectionObserver(([e]) => griff.classList.toggle('is-aus', !e.isIntersecting), { rootMargin: '80px 0px' }).observe(griff);
  }

  ['.sec__lead', '.vier__frage', '.kontakt__knoepfe', '.kontakt__griff', '.kontakt__wer', '.kontakt__form']
    .forEach((s) => document.querySelectorAll(s).forEach((el) => el.setAttribute('data-rev', '')));
  document.querySelectorAll('[data-rev-gruppe], [data-rev-folge]').forEach((g) => [...g.children].forEach((k, i) => k.style.setProperty('--i', i)));

  /* Preise zählen von 0 hoch. Die Breite wird vorher festgehalten, damit nichts verrutscht. */
  const zaehle = (el) => {
    const ziel = Number(el.dataset.zahl), endtext = el.textContent;
    if (!ziel) return;
    el.style.minWidth = `${el.offsetWidth}px`; el.style.textAlign = 'right';
    const t0 = performance.now(), dauer = 1100;
    const schritt = (t) => {
      const p = Math.min(1, (t - t0) / dauer);
      if (p < 1) { el.textContent = Math.round(ziel * (1 - Math.pow(1 - p, 4))).toLocaleString('de-DE'); requestAnimationFrame(schritt); }
      else el.textContent = endtext;
    };
    requestAnimationFrame(schritt);
  };

  const io = new IntersectionObserver((eintraege) => {
    eintraege.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in'); io.unobserve(e.target);
      e.target.querySelectorAll('[data-zahl]').forEach(zaehle);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  wurzel.classList.add('rev-an');
  document.querySelectorAll('[data-rev], [data-rev-gruppe], [data-rev-folge], .sec__title').forEach((el) => io.observe(el));
}

/* ---------- 3) Notiz ----------
   Die Seite sendet selbst nichts, es ist kein Dienst dazwischen. Der Knopf ist ein mailto-Link: Er öffnet das E-Mail-Programm
   des Besuchers, Adresse, Betreff und der getippte Text stehen schon drin. Darunter steht die Adresse zum Kopieren,
   falls sich kein Programm öffnet.
   Kommt der Besucher nach dem Klick zurück (nach mindestens 1,5 Sekunden weg von der Seite), leert die Seite das Feld und
   sagt „Danke für Ihre Notiz“. Ob wirklich gesendet wurde, weiß die Seite nicht: darum steht dort „Wenn Sie auf Senden gedrückt haben“
   und ein Knopf, der den Text zurückholt.
   Der Betreff „Notiz: Kundenwunsch“ muss zum Filter im Postfach guskic.studio passen („nie als Spam“). */
const notiz = document.querySelector('[data-notiz]');
if (notiz) {
  const POST = 'guskic.studio@gmail.com';
  const BETREFF = 'Notiz: Kundenwunsch';
  const WEG_MINDEST = 1500;                      // Millisekunden, so lange muss man weg gewesen sein
  const text = notiz.querySelector('#n-text');
  const senden = notiz.querySelector('[data-senden]');
  const voll = notiz.querySelector('[data-voll]');
  const kopieren = notiz.querySelector('[data-kopieren]');
  const adresse = notiz.querySelector('[data-adresse]');
  const status = notiz.querySelector('[data-status]');
  const danach = notiz.querySelector('[data-danach]');
  const danke = notiz.querySelector('[data-danke]');
  const neu = notiz.querySelector('[data-neu]');
  const zurueckholen = notiz.querySelector('[data-zurueck]');

  /* Ein halbes Emoji am Textende (abgeschnitten durch die Längengrenze) würde den Link ungültig machen: nur dieses halbe Zeichen weglassen */
  const heil = (s) => { let aus = ''; for (const z of s) { const c = z.charCodeAt(0); if (z.length === 1 && c >= 0xD800 && c <= 0xDFFF) continue; aus += z; } return aus; };
  const verlinke = () => {
    const t = heil(text.value).trim().replace(/\r?\n/g, '\r\n');
    senden.href = `mailto:${POST}?subject=${encodeURIComponent(BETREFF)}${t ? `&body=${encodeURIComponent(t)}` : ''}`;
  };
  const meldeVoll = () => { voll.textContent = text.value.length >= text.maxLength ? 'Mehr passt hier nicht hinein. Den Rest schreiben Sie bitte direkt in die E-Mail.' : ''; };
  text.addEventListener('input', () => { verlinke(); meldeVoll(); });
  verlinke();

  /* Nach dem Senden-Knopf: wann ist der Besucher weg, wann wieder da */
  let geklickt = false, wegSeit = 0, gemerkt = '';
  senden.addEventListener('click', () => { verlinke(); geklickt = true; wegSeit = 0; });   // der Link stimmt auch, wenn der Browser den Text ohne Tippen eingesetzt hat
  const geh = () => { if (geklickt && !wegSeit) wegSeit = Date.now(); };
  const zeigeDanach = () => {
    geklickt = false;
    gemerkt = text.value;
    text.value = ''; verlinke(); meldeVoll();
    status.textContent = '';
    notiz.classList.add('ist-danach'); danach.hidden = false;
    danke.focus();
  };
  const komm = () => {
    if (!geklickt || !wegSeit) return;
    const lang = Date.now() - wegSeit;
    wegSeit = 0;
    if (lang >= WEG_MINDEST) zeigeDanach();      // war man nur kurz weg (Abbrechen), bleibt alles, wie es war
  };
  const zumText = (inhalt) => {
    notiz.classList.remove('ist-danach'); danach.hidden = true;
    text.value = inhalt; verlinke(); meldeVoll();
    text.focus();
  };
  neu.addEventListener('click', () => { gemerkt = ''; zumText(''); });
  zurueckholen.addEventListener('click', () => zumText(gemerkt));
  document.addEventListener('visibilitychange', () => { if (document.hidden) geh(); else komm(); });
  window.addEventListener('pagehide', geh);
  window.addEventListener('blur', geh);
  window.addEventListener('focus', komm);
  window.addEventListener('pageshow', () => { verlinke(); komm(); });

  kopieren.addEventListener('click', async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(POST); ok = true; } catch { ok = false; }
    if (!ok) {                                    // ältere Browser und manche In-App-Browser: Adresse markieren und so kopieren
      const auswahl = window.getSelection();
      const bereich = document.createRange();
      bereich.selectNodeContents(adresse);
      auswahl.removeAllRanges(); auswahl.addRange(bereich);
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      if (ok) auswahl.removeAllRanges();          // klappt auch das nicht, bleibt die Adresse markiert
    }
    status.textContent = '';
    requestAnimationFrame(() => { status.textContent = ok ? 'E-Mail-Adresse kopiert.' : 'Die E-Mail-Adresse ist markiert. Bitte jetzt kopieren.'; });
  });
}
