/*
  open cody – kleines Skript. Die Seite funktioniert auch ohne (Texte, Links, Knöpfe stehen im HTML).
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
  const flug = startBild.cloneNode();
  flug.className = 'flieger'; flug.removeAttribute('fetchpriority'); flug.setAttribute('aria-hidden', 'true');
  /* Spur: zwei unscharfe Abbilder ziehen der Wolke im freien Flug nach (weiter hinten = blasser und träger) */
  const spur = [[0.12, 190], [0.07, 380]].map(([o, zeit]) => {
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
      r: mix(mix(0, fr, ab), 7, an) + grenze(tempo * 0.005, 7) * frei,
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

/* ---------- 3) Notiz ---------- */
const form = document.querySelector('[data-notiz]');
if (form) {
  const ZIEL = 'https://api.web3forms.com/submit';
  const SCHLUESSEL = '66309881-baef-4ea0-99dd-f8f40d98b2c9';   // öffentlicher Schlüssel von Web3Forms, gehört zu guskic.studio@gmail.com
  const POST = 'guskic.studio@gmail.com';
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const status = form.querySelector('[data-status]');
  const knopf = form.querySelector('button[type="submit"]');
  const text = form.querySelector('#n-text');
  const mail = form.querySelector('#n-mail');
  const falle = form.querySelector('#n-web');

  const falsch = (feld, hinweis) => {
    const box = feld.closest('.feld');
    richtig(feld);
    const p = document.createElement('p');
    p.className = 'feld__hinweis'; p.id = `${feld.id}-hinweis`; p.textContent = hinweis;
    box.classList.add('is-falsch'); box.appendChild(p);
    feld.setAttribute('aria-invalid', 'true'); feld.setAttribute('aria-describedby', p.id);
  };
  const richtig = (feld) => {
    const box = feld.closest('.feld');
    box.classList.remove('is-falsch');
    feld.removeAttribute('aria-invalid'); feld.removeAttribute('aria-describedby');
    const alt = box.querySelector('.feld__hinweis'); if (alt) alt.remove();
  };
  [text, mail].forEach((f) => f.addEventListener('input', () => richtig(f)));

  const mailto = () => `mailto:${POST}?subject=${encodeURIComponent('Notiz zur Website')}&body=${encodeURIComponent(`${text.value.trim()}\n\nE-Mail: ${mail.value.trim()}`)}`;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (falle.value) return;                       // Falle für Automaten
    let erstes = null;
    if (text.value.trim().length < 3) { falsch(text, 'Schreiben Sie bitte kurz, worum es geht.'); erstes = erstes || text; }
    if (!EMAIL.test(mail.value.trim())) { falsch(mail, 'Bitte eine E-Mail-Adresse eintragen, zum Beispiel name@betrieb.at.'); erstes = erstes || mail; }
    if (erstes) { erstes.focus(); return; }

    knopf.disabled = true; knopf.textContent = 'Wird gesendet …'; status.textContent = '';
    const stop = new AbortController();
    const uhr = setTimeout(() => stop.abort(), 12000);
    let ok = false;
    try {
      const res = await fetch(ZIEL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ access_key: SCHLUESSEL, subject: 'Notiz zur Website', from_name: 'open cody Website', botcheck: '', Notiz: text.value.trim(), email: mail.value.trim() }),
        signal: stop.signal,
      });
      const antwort = await res.json().catch(() => ({}));
      ok = res.ok && antwort.success === true;
    } catch { ok = false; } finally { clearTimeout(uhr); }

    if (ok) {
      const danke = document.createElement('div');
      danke.className = 'notiz__danke'; danke.setAttribute('role', 'status'); danke.tabIndex = -1;
      const b = document.createElement('b'); b.textContent = 'Danke, Ihre Notiz ist angekommen.';
      const p = document.createElement('p'); p.textContent = 'Ich antworte Ihnen so schnell wie möglich per E-Mail.';
      const nochmal = document.createElement('button');
      nochmal.type = 'button'; nochmal.className = 'btn btn--akzent'; nochmal.textContent = 'Noch eine Notiz schreiben';
      const felder = [...form.children];            // das Formular aufheben, damit es ohne Neuladen zurückkommt
      nochmal.addEventListener('click', () => {
        text.value = ''; falle.value = '';          // die E-Mail-Adresse bleibt stehen
        knopf.disabled = false; knopf.textContent = 'Notiz senden'; status.textContent = '';
        form.classList.remove('ist-danke');
        form.replaceChildren(...felder);
        text.focus();
      });
      danke.append(b, p, nochmal);
      form.classList.add('ist-danke');
      form.replaceChildren(danke);
      danke.focus();
    } else {
      knopf.disabled = false; knopf.textContent = 'Notiz senden';
      status.textContent = 'Das Senden hat nicht geklappt. ';
      const a = document.createElement('a');
      a.className = 'link'; a.href = mailto(); a.textContent = 'Als E-Mail schicken';
      status.appendChild(a);
    }
  });
}
