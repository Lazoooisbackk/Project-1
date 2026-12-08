/*
  guskic studiO – kleines Skript. Die Seite funktioniert auch ohne (Texte, Links, Knöpfe stehen im HTML).
  1) Menü am Handy  2) Start: auf dem Handy der Frau tippt sich Code, dann steht die fertige Seite da  3) Notiz-Formular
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

/* ---------- 2) Start ---------- */
const stage = document.querySelector('[data-stage]');
if (stage) {
  const steps = [...stage.querySelectorAll('[data-step]')];
  const note = stage.querySelector('[data-note]');
  const zeig = () => note && note.classList.add('is-on');

  if (ruhig) {
    /* keine Bewegung gewünscht: gleich die fertige Seite zeigen */
    steps.forEach((s) => s.classList.add('is-on'));
    zeig();
  } else {
    let sichtbar = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; }, { threshold: 0.1 }).observe(stage);
    }
    const darf = async () => { while (!sichtbar || document.hidden) await warte(400); };
    /* Ein Durchgang (unter 5 s), dann bleibt die fertige Seite stehen und alles kommt zur Ruhe (WCAG 2.2.2) */
    const RUNDEN = 1;
    const runde = async () => {
      for (let n = 1; n <= RUNDEN; n++) {
        for (const s of steps) {
          await warte(Number(s.dataset.step) || 400);
          await darf();
          s.classList.add('is-on');
        }
        if (n === RUNDEN) break;
        await warte(4200);
        await darf();
        steps.forEach((s) => s.classList.remove('is-on'));
        await warte(700);
      }
    };
    /* liegt das Intro über der Seite, beginnt die Geschichte erst, wenn das Loch aufgeht (ca. 2,5 s) */
    const intro = document.querySelector('.intro') && !document.documentElement.classList.contains('intro-seen') ? 2500 : 0;
    setTimeout(zeig, 500 + intro);
    warte(intro).then(runde);
  }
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
        body: JSON.stringify({ access_key: SCHLUESSEL, subject: 'Notiz zur Website', from_name: 'guskic studiO Website', botcheck: '', Notiz: text.value.trim(), email: mail.value.trim() }),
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
