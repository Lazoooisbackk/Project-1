import { el, icon } from './dom.js';
import { TEIL_INFO, UNKLAR, DRINGLICHKEIT } from '../teile.js';
import { config, preisText } from '../config.js';

export function ergebnisKarte(e, { on3D, onTermin }) {
  if (e.teil === 'unklar') {
    return el('div', { class: 'ergebnis' },
      el('h3', { class: 'ergebnis__label', tabindex: '-1', text: 'Einschätzung' }),
      el('p', { class: 'ergebnis__teil ergebnis__teil--leise', text: UNKLAR.name }),
      el('p', { class: 'ergebnis__text', text: UNKLAR.erklaerung }),
      hinweisBox(e.hinweise),
      el('div', { class: 'ergebnis__aktionen' },
        el('button', { type: 'button', class: 'knopf knopf--akzent', onclick: onTermin }, 'Termin anfragen', icon('pfeil')),
      ),
    );
  }

  const info = TEIL_INFO[e.teil];
  const d = DRINGLICHKEIT[info.dringlichkeit];
  const preis = preisText(e.teil);

  return el('div', { class: 'ergebnis' },
    el('h3', { class: 'ergebnis__label', tabindex: '-1', text: 'Beste Einschätzung' }),
    el('p', { class: 'ergebnis__teil', text: info.name }),
    el('p', { class: 'ergebnis__ort', text: info.ort }),
    el('p', { class: 'ergebnis__sicherheit' },
      'Sicherheit: ', el('strong', { text: `${e.sicherheitProzent} %` }),
      e.nurAufnahme ? ', nur auf Basis der Aufnahme.' : ', auf Basis der Aufnahme und Ihrer Angaben.'),
    el('div', { class: 'balken', 'aria-hidden': 'true' }, balkenFuellung(e.sicherheitProzent)),
    e.gruende.length ? el('ul', { class: 'ergebnis__gruende' }, e.gruende.map((g) => el('li', { text: g }))) : null,
    el('p', { class: 'ergebnis__text', text: info.erklaerung }),
    el('div', { class: `dringlich dringlich--${d.klasse}` },
      el('strong', { text: d.label }),
      el('span', { text: info.dringlichkeitText })),
    preis ? el('div', { class: 'ergebnis__preis' },
      el('span', { class: 'ergebnis__preis-label', text: config.demo ? 'Richtwert (Beispielpreis)' : 'Richtwert' }),
      el('strong', { text: preis }),
      el('span', { text: `${info.leistung}, Teile und Arbeit, inkl. MwSt. Der genaue Preis hängt vom Fahrzeug ab.` })) : null,
    e.weitere.length ? el('p', { class: 'ergebnis__weitere' },
      'Auch möglich: ', e.weitere.map((w, i) => [i ? ', ' : '', `${TEIL_INFO[w.teil].name} (${Math.round((w.sicherheit * 100) / 5) * 5} %)`])) : null,
    hinweisBox(e.hinweise),
    el('div', { class: 'ergebnis__aktionen' },
      el('button', { type: 'button', class: 'knopf knopf--akzent', onclick: on3D }, 'Bauteil in 3D ansehen', icon('pfeil')),
      el('button', { type: 'button', class: 'knopf knopf--rahmen', onclick: onTermin }, 'Termin anfragen'),
    ),
  );
}

function balkenFuellung(p) {
  const f = el('span', { class: 'balken__fuellung' });
  f.style.width = Math.max(4, Math.min(100, p)) + '%';
  return f;
}

function hinweisBox(hinweise) {
  if (!hinweise || !hinweise.length) return null;
  return el('div', { class: 'ergebnis__hinweise' }, hinweise.map((h) => el('p', { text: h })));
}

export function zusammenfassung(e) {
  if (e.teil === 'unklar') return UNKLAR.name;
  return `${TEIL_INFO[e.teil].name} (Sicherheit ${e.sicherheitProzent} %)`;
}
