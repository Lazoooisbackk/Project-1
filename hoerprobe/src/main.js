import { config, farbenAnwenden } from './config.js';
import { el, ruhig } from './ui/dom.js';
import { erstelleWiedergabe } from './ui/wiedergabe.js';
import { erstelleCheck } from './ui/chat.js';
import { erstelleAnfrage } from './ui/anfrage.js';
import { TEIL_INFO } from './teile.js';

farbenAnwenden();
if (config.demo) document.querySelectorAll('[data-demo]').forEach((e) => { e.hidden = false; });

// Eingebettet (iframe auf der Website der Werkstatt): ohne Kopf, Höhe an die Seite melden
const eingebettet = window.self !== window.top || new URLSearchParams(location.search).has('einbettung');
if (eingebettet) {
  document.documentElement.classList.add('eingebettet');
  let zuletzt = 0;
  const melden = () => {
    // Höhe des Inhalts, nicht des Fensters: sonst wächst der Rahmen nur und schrumpft nie
    const h = Math.ceil(document.body.getBoundingClientRect().height);
    if (h === zuletzt) return;
    zuletzt = h;
    try { window.parent.postMessage({ hoerprobe: 'hoehe', wert: h }, '*'); } catch { /* nicht eingebettet */ }
  };
  new ResizeObserver(melden).observe(document.body);
  window.addEventListener('load', melden);
}

const $ = (s) => document.querySelector(s);
const bauteil = $('[data-bauteil]');
const termin = $('[data-termin]');
const viewerPlatz = $('[data-viewer]');
const wiedergabe = erstelleWiedergabe();
let viewer = null;
let viewerNr = 0;

const anfrage = erstelleAnfrage($('[data-anfrage]'));

function hinScrollen(bereich) {
  bereich.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' });
  const titel = bereich.querySelector('h2');
  if (titel) { titel.setAttribute('tabindex', '-1'); titel.focus({ preventScroll: true }); }
}

async function zeigeBauteil({ ergebnis, analyse, daten }) {
  const nr = ++viewerNr;
  if (ergebnis.teil === 'unklar') { bauteil.hidden = true; return; }
  bauteil.hidden = false;
  viewerPlatz.replaceChildren(el('div', { class: 'viewer-laden', text: '3D-Modell wird geladen …' }));
  try {
    const { erstelleViewer } = await import('./viewer/viewer.js');
    if (nr !== viewerNr) return;
    viewer = erstelleViewer(viewerPlatz, {
      teil: ergebnis.teil,
      info: TEIL_INFO[ergebnis.teil],
      analyse,
      spitzen: daten.spitzen,
      wiedergabe,
    });
  } catch (e) {
    if (nr !== viewerNr) return;
    console.error(e);
    viewerPlatz.replaceChildren(el('div', { class: 'viewer-laden' },
      el('p', { text: 'Das 3D-Modell lässt sich auf diesem Gerät nicht anzeigen.' }),
      el('p', { class: 'nachricht__leise', text: TEIL_INFO[ergebnis.teil].erklaerung })));
  }
}

erstelleCheck({
  verlauf: $('[data-verlauf]'),
  eingabe: $('[data-eingabe]'),
  status: $('[data-status]'),
  wiedergabe,
  onErgebnis(r) {
    zeigeBauteil(r);
    termin.hidden = false;
    anfrage.setze(r);
  },
  onNeustart() {
    viewerNr++;
    if (viewer) { viewer.entfernen(); viewer = null; }
    viewerPlatz.replaceChildren();
    bauteil.hidden = true;
    termin.hidden = true;
    anfrage.leeren();
  },
  on3D: () => hinScrollen(bauteil.hidden ? termin : bauteil),
  onTermin: () => hinScrollen(termin),
});
