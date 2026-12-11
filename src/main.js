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

  const mix = (a, b, t) => a + (b - a) * t;
  const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const grenze = (x, g) => Math.max(-g, Math.min(g, x));

  let b0 = 0, h0 = 0, bGesetzt = 0;   // Größe der Wolke am Start
  let ist = null;                     // wo sie gerade ist
  let tempo = 0, sAlt = 0, tAlt = 0;  // Scroll-Tempo in px pro Sekunde, geglättet
  let lauf = 0;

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
    if (b0 !== bGesetzt) { flug.style.width = `${b0}px`; bGesetzt = b0; }
    flug.style.transform = `translate3d(${(ist.x - b0 / 2).toFixed(1)}px,${(ist.y - h0 / 2).toFixed(1)}px,0) rotate(${ist.r.toFixed(2)}deg) scale(${ist.k.toFixed(3)})`;
    lauf = rest > 0.25 ? requestAnimationFrame(bild) : 0;   /* steht alles still, läuft auch nichts mehr */
  };
  const los = () => { if (!lauf) { tAlt = performance.now() - 16; sAlt = window.scrollY; lauf = requestAnimationFrame(bild); } };

  const start = () => {
    document.body.insertBefore(flug, document.body.firstChild);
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
      danke.append(b, p);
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
