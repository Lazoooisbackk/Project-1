// Termin anfragen: Zusammenfassung links, Formular rechts.
// Mit Endpunkt geht alles samt Aufnahme an die Werkstatt, sonst über E-Mail-Programm oder WhatsApp des Kunden.
import { el, icon, zeit } from './dom.js';
import { zusammenfassung } from './ergebnis.js';
import { SITUATIONEN, KLAENGE } from '../analyse/einschaetzung.js';
import { config, betrieb, telHref, waHref, preisText } from '../config.js';

const MAX_SENDEN_MS = 25000;

export function erstelleAnfrage(knoten) {
  let aktuell = null;
  let gezeigtAm = 0;
  let dateiUrl = null;

  function urlFreigeben() {
    if (dateiUrl) URL.revokeObjectURL(dateiUrl);
    dateiUrl = null;
  }

  function setze(r) {
    urlFreigeben();
    aktuell = r;
    gezeigtAm = Date.now();
    zeichne();
  }

  function leeren() {
    urlFreigeben();
    aktuell = null;
    knoten.replaceChildren();
  }

  function angabenText() {
    const s = aktuell.antworten.situationen.map((k) => SITUATIONEN[k]).join(', ');
    const k = aktuell.antworten.klang ? KLAENGE[aktuell.antworten.klang] : '';
    return { wann: s || 'keine Angabe', klang: k || 'keine Angabe' };
  }

  function nachrichtText(werte, mitAufnahme) {
    const a = angabenText();
    return [
      'Anfrage über den Geräusch-Check',
      '',
      `Einschätzung: ${zusammenfassung(aktuell.ergebnis)}`,
      `Wann: ${a.wann}`,
      `Klang: ${a.klang}`,
      `Aufnahme: ${zeit(aktuell.daten.dauer)} min${mitAufnahme ? ' (im Anhang)' : ''}`,
      '',
      `Name: ${werte.name}`,
      `Telefon: ${werte.telefon}`,
      werte.email ? `E-Mail: ${werte.email}` : null,
      `Fahrzeug: ${werte.fahrzeug}`,
      werte.nachricht ? `\nNachricht:\n${werte.nachricht}` : null,
    ].filter((z) => z != null).join('\n');
  }

  function dateiName() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `geraeusch-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.wav`;
  }

  function zeichne() {
    const e = aktuell.ergebnis;
    const a = angabenText();
    const preis = e.teil !== 'unklar' ? preisText(e.teil) : null;
    const mitServer = !!(config.anfrage && config.anfrage.endpunkt);

    const speichern = el('a', { class: 'knopf knopf--still knopf--klein', href: (dateiUrl = URL.createObjectURL(aktuell.daten.wav)), download: dateiName() }, icon('laden'), el('span', { text: 'Aufnahme speichern' }));

    const links = el('aside', { class: 'karte karte--zusammenfassung', 'aria-label': 'Ihre Angaben' },
      el('h3', { class: 'karte__titel', text: 'Ihre Anfrage' }),
      el('dl', { class: 'liste' },
        el('dt', { text: 'Einschätzung' }), el('dd', { text: zusammenfassung(e) }),
        el('dt', { text: 'Wann' }), el('dd', { text: a.wann }),
        el('dt', { text: 'Klang' }), el('dd', { text: a.klang }),
        el('dt', { text: 'Aufnahme' }), el('dd', {}, el('span', { text: `${zeit(aktuell.daten.dauer)} min` }), el('br'), speichern),
        preis ? [el('dt', { text: 'Richtwert' }), el('dd', { text: preis + (config.demo ? ' (Beispielpreis)' : '') })] : null),
      Array.isArray(config.anfrage && config.anfrage.ablauf) && config.anfrage.ablauf.length
        ? [el('h3', { class: 'karte__titel karte__titel--klein', text: 'So geht es weiter' }),
          el('ol', { class: 'ablauf' }, config.anfrage.ablauf.map((s) => el('li', { text: s })))]
        : null,
      el('p', { class: 'karte__kontakt' },
        el('a', { class: 'knopf knopf--rahmen knopf--klein', href: telHref(betrieb.telefon) }, icon('tel'), el('span', { text: betrieb.telefon })),
        betrieb.oeffnungszeiten ? el('span', { class: 'nachricht__leise', text: betrieb.oeffnungszeiten }) : null),
    );

    const feld = (name, label, attrs = {}, pflicht = false) => {
      const id = 'f-' + name;
      const eingabe = attrs.tag === 'textarea'
        ? el('textarea', { id, name, rows: '4', ...attrs, tag: null })
        : el('input', { id, name, type: 'text', ...attrs, required: pflicht });
      if (pflicht) eingabe.setAttribute('aria-required', 'true');
      return el('div', { class: 'feld' },
        el('label', { for: id }, label, pflicht ? el('span', { class: 'pflicht', 'aria-hidden': 'true', text: ' *' }) : el('span', { class: 'optional', text: ' (optional)' })),
        eingabe,
        el('p', { class: 'feld__fehler', id: id + '-fehler', hidden: true }));
    };

    const hinweis = el('p', { class: 'formular__status', role: 'status' });
    const einwilligung = mitServer ? el('div', { class: 'feld feld--haken' },
      el('input', { type: 'checkbox', id: 'f-einwilligung', name: 'einwilligung', required: true }),
      el('label', { for: 'f-einwilligung' },
        `Ich bin einverstanden, dass ${betrieb.name} meine Angaben und die Aufnahme verwendet, um meine Anfrage zu bearbeiten. Details in der `,
        el('a', { href: betrieb.datenschutz, target: '_blank', rel: 'noopener', text: 'Datenschutzerklärung' }), '.'),
      el('p', { class: 'feld__fehler', id: 'f-einwilligung-fehler', hidden: true })) : null;

    const aufnahmeMit = mitServer ? el('div', { class: 'feld feld--haken' },
      el('input', { type: 'checkbox', id: 'f-aufnahme', name: 'mitAufnahme', checked: true }),
      el('label', { for: 'f-aufnahme', text: 'Aufnahme mitsenden' })) : null;

    const formular = el('form', { class: 'karte formular', novalidate: true, 'aria-label': 'Termin anfragen' },
      el('div', { class: 'formular__reihe' },
        feld('name', 'Name', { autocomplete: 'name', maxlength: '100' }, true),
        feld('telefon', 'Telefon', { type: 'tel', autocomplete: 'tel', inputmode: 'tel', maxlength: '40' }, true)),
      el('div', { class: 'formular__reihe' },
        feld('email', 'E-Mail', { type: 'email', autocomplete: 'email', maxlength: '200' }),
        feld('fahrzeug', 'Fahrzeug', { placeholder: 'z. B. VW Golf, Baujahr 2016', maxlength: '120' }, true)),
      feld('nachricht', 'Nachricht', { tag: 'textarea', maxlength: '2000', placeholder: 'Wann passt Ihnen ein Termin? Ist Ihnen noch etwas aufgefallen?' }),
      el('div', { class: 'hp', 'aria-hidden': 'true' }, el('label', { for: 'f-firma', text: 'Firma' }), el('input', { id: 'f-firma', name: 'firma', tabindex: '-1', autocomplete: 'off' })),
      aufnahmeMit,
      einwilligung,
      el('div', { class: 'formular__knoepfe' }, mitServer
        ? [el('button', { type: 'submit', class: 'knopf knopf--akzent knopf--gross' }, el('span', { text: 'Anfrage senden' }), icon('pfeil'))]
        : [
          el('button', { type: 'submit', class: 'knopf knopf--akzent knopf--gross', value: 'mail' }, icon('mail'), el('span', { text: 'Per E-Mail senden' })),
          betrieb.whatsapp ? el('button', { type: 'submit', class: 'knopf knopf--rahmen knopf--gross', value: 'whatsapp' }, icon('wa'), el('span', { text: 'Per WhatsApp senden' })) : null,
        ]),
      mitServer ? null : el('p', { class: 'nachricht__leise', text: 'Es öffnet sich Ihr E-Mail-Programm oder WhatsApp mit allen Angaben. Die Aufnahme können Sie oben speichern und anhängen.' }),
      hinweis,
    );

    formular.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const werte = pruefen(formular, mitServer);
      if (!werte) return;
      const weg = ev.submitter && ev.submitter.value;
      if (!mitServer) {
        const text = nachrichtText(werte, false);
        if (weg === 'whatsapp') {
          window.open(waHref(betrieb.whatsapp, text), '_blank', 'noopener');
        } else {
          const betreff = `Geräusch-Check: ${zusammenfassung(aktuell.ergebnis)}`;
          location.href = `mailto:${betrieb.email}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text)}`;
        }
        hinweis.textContent = 'Ihre Nachricht ist vorbereitet. Bitte senden Sie sie in der App ab, die sich geöffnet hat.';
        return;
      }
      await senden(formular, werte, hinweis);
    });

    knoten.replaceChildren(el('div', { class: 'anfrage' }, links, formular));
  }

  async function senden(formular, werte, hinweis) {
    const knopf = formular.querySelector('button[type=submit]');
    const mitAufnahme = formular.querySelector('#f-aufnahme')?.checked;
    const fd = new FormData();
    for (const [k, v] of Object.entries(werte)) fd.append(k, v);
    fd.append('firma', formular.querySelector('#f-firma').value);
    fd.append('einwilligung', formular.querySelector('#f-einwilligung')?.checked ? 'ja' : '');
    fd.append('zeit', String(Date.now() - gezeigtAm));
    fd.append('einschaetzung', zusammenfassung(aktuell.ergebnis));
    const a = angabenText();
    fd.append('wann', a.wann);
    fd.append('klang', a.klang);
    fd.append('dauer', String(Math.round(aktuell.daten.dauer)));
    if (mitAufnahme) fd.append('aufnahme', aktuell.daten.wav, 'aufnahme.wav');

    knopf.disabled = true;
    knopf.querySelector('span').textContent = 'Wird gesendet …';
    hinweis.textContent = '';
    const abbruch = new AbortController();
    const uhr = setTimeout(() => abbruch.abort(), MAX_SENDEN_MS);
    try {
      const r = await fetch(new URL(config.anfrage.endpunkt, document.baseURI), { method: 'POST', body: fd, signal: abbruch.signal });
      const json = await r.json().catch(() => ({}));
      if (!r.ok || !json.ok) throw new Error(json.fehler || 'Senden fehlgeschlagen');
      danke(werte);
    } catch (err) {
      knopf.disabled = false;
      knopf.querySelector('span').textContent = 'Erneut senden';
      hinweis.replaceChildren(
        el('strong', { text: 'Das hat leider nicht geklappt. ' }),
        err && err.name === 'AbortError' ? 'Die Verbindung ist zu langsam. ' : '',
        'Bitte versuchen Sie es noch einmal, oder melden Sie sich direkt: ',
        el('a', { href: telHref(betrieb.telefon), text: betrieb.telefon }),
        betrieb.email ? [' oder ', el('a', { href: `mailto:${betrieb.email}?subject=${encodeURIComponent('Geräusch-Check')}&body=${encodeURIComponent(nachrichtText(werte, false))}`, text: 'per E-Mail' })] : '',
        '.');
    } finally {
      clearTimeout(uhr);
    }
  }

  function danke(werte) {
    const karte = el('div', { class: 'karte danke', tabindex: '-1' },
      el('span', { class: 'danke__haken', 'aria-hidden': 'true' }, icon('haken')),
      el('h3', { class: 'karte__titel', text: `Danke, ${werte.name.split(' ')[0]}!` }),
      el('p', { text: `Ihre Anfrage ist bei ${betrieb.name} angekommen. Wir melden uns unter ${werte.telefon}.` }));
    knoten.querySelector('.formular').replaceWith(karte);
    karte.focus();
  }

  return { setze, leeren };
}

function pruefen(form, mitServer) {
  const wert = (n) => (form.elements[n] ? form.elements[n].value.trim() : '');
  const werte = { name: wert('name'), telefon: wert('telefon'), email: wert('email'), fahrzeug: wert('fahrzeug'), nachricht: wert('nachricht') };
  const fehler = {};
  if (!werte.name) fehler.name = 'Bitte geben Sie Ihren Namen an.';
  if (!werte.telefon) fehler.telefon = 'Bitte geben Sie eine Telefonnummer an.';
  else if (werte.telefon.replace(/\D/g, '').length < 6) fehler.telefon = 'Diese Telefonnummer scheint unvollständig.';
  if (werte.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(werte.email)) fehler.email = 'Diese E-Mail-Adresse stimmt nicht.';
  if (!werte.fahrzeug) fehler.fahrzeug = 'Bitte geben Sie Marke und Modell an.';
  if (mitServer && !form.elements.einwilligung.checked) fehler.einwilligung = 'Bitte bestätigen Sie die Einwilligung.';

  let erstes = null;
  for (const n of ['name', 'telefon', 'email', 'fahrzeug', 'einwilligung']) {
    const f = form.elements[n];
    if (!f) continue;
    const p = form.querySelector(`#f-${n}-fehler`);
    if (fehler[n]) {
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', `f-${n}-fehler`);
      p.textContent = fehler[n];
      p.hidden = false;
      erstes = erstes || f;
    } else {
      f.removeAttribute('aria-invalid');
      f.removeAttribute('aria-describedby');
      if (p) p.hidden = true;
    }
  }
  if (erstes) { erstes.focus(); return null; }
  return werte;
}
