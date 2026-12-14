// Der Ablauf im Fenster: aufnehmen oder hochladen, zwei kurze Fragen, zuhören, Einschätzung.
import { el, icon, zeit, warte, ruhig } from './dom.js';
import { Wellenform } from './wellenform.js';
import { ergebnisKarte, zusammenfassung } from './ergebnis.js';
import { wellenform as spitzenwerte } from '../analyse/merkmale.js';
import { analysiereImHintergrund } from '../analyse/client.js';
import { einschaetzen, SITUATIONEN, KLAENGE } from '../analyse/einschaetzung.js';
import { starteAufnahme, kannAufnehmen } from '../audio/aufnahme.js';
import { ladeAudio } from '../audio/laden.js';
import { alsWav } from '../audio/wav.js';
import { BEISPIELE } from '../teile.js';
import { config, betrieb } from '../config.js';

const MAX_AUFNAHME = 30;

export function erstelleCheck({ verlauf, eingabe, status, wiedergabe, onErgebnis, onNeustart, on3D, onTermin }) {
  let lauf = 0;
  let aktiv = false;
  let aufnahme = null;
  let daten = null;
  let antworten = { situationen: [], klang: null };
  let vorauswahl = null;
  let abmelden = [];
  let beispielKnoepfe = [];
  // Beispiele nur klickbar, solange kein Check läuft
  const beispieleSperren = (gesperrt) => { for (const k of beispielKnoepfe) k.disabled = gesperrt; };

  const dateiFeld = el('input', { type: 'file', accept: 'audio/*,video/*,.m4a,.mp3,.wav,.aac,.ogg,.opus,.webm,.mov,.mp4', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' });
  dateiFeld.addEventListener('change', () => {
    const f = dateiFeld.files && dateiFeld.files[0];
    dateiFeld.value = '';
    if (f) { aktiv = true; verarbeite(f, f.name); }
  });
  eingabe.after(dateiFeld);

  function melde(text) {
    status.textContent = '';
    setTimeout(() => { status.textContent = text; }, 30);
  }

  function zeigen() {
    if (!aktiv) return;
    eingabe.scrollIntoView({ block: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' });
  }

  function nachricht(rolle, ...inhalt) {
    const n = el('div', { class: `nachricht nachricht--${rolle}` },
      rolle !== 'kunde' ? el('p', { class: 'nachricht__absender', text: betrieb.name }) : null,
      ...inhalt);
    verlauf.append(n);
    requestAnimationFrame(zeigen);
    return n;
  }

  function fehler(text) {
    const n = nachricht('fehler', el('p', { text }));
    melde(text);
    return n;
  }

  function setzeEingabe(...knoten) {
    eingabe.replaceChildren(...knoten.filter(Boolean));
  }

  function knopf(text, klasse, onclick, ...extra) {
    return el('button', { type: 'button', class: `knopf ${klasse}`, onclick }, ...extra, el('span', { text }));
  }

  // ---------- Start ----------
  function begruessung() {
    const beispiele = config.demo
      ? el('div', { class: 'beispiele' },
        el('p', { class: 'beispiele__titel', text: 'Oder ein Beispiel-Geräusch ausprobieren:' }),
        el('div', { class: 'chips' }, beispielKnoepfe = BEISPIELE.map((b) => el('button', {
          type: 'button', class: 'chip chip--beispiel',
          onclick: () => { aktiv = true; beispielLaden(b); },
        }, icon('welle'), b.titel))))
      : null;
    nachricht('werkstatt',
      el('p', { text: 'Nehmen Sie das Geräusch auf, am besten 10 bis 30 Sekunden lang. Halten Sie das Handy möglichst nah an die Stelle, von der es kommt. Ein Video oder eine Sprachnachricht geht auch.' }),
      el('p', { class: 'nachricht__leise', text: 'Bitte nicht selbst am Steuer aufnehmen: Lassen Sie jemanden fahren, oder nehmen Sie im Stand auf.' }),
      beispiele);
    startEingabe();
  }

  function startEingabe() {
    beispieleSperren(false);
    setzeEingabe(
      kannAufnehmen() ? knopf('Aufnehmen', 'knopf--akzent', aufnehmen, el('span', { class: 'rec-punkt', 'aria-hidden': 'true' })) : null,
      knopf('Datei hochladen', 'knopf--rahmen', () => dateiFeld.click(), icon('hoch')),
      el('span', { class: 'eingabe__info', text: 'Die Auswertung läuft auf Ihrem Gerät.' }),
    );
  }

  // ---------- Aufnahme ----------
  async function aufnehmen() {
    aktiv = true;
    beispieleSperren(true);
    const meinLauf = lauf;
    setzeEingabe(el('span', { class: 'eingabe__info', text: 'Mikrofon wird gestartet …' }));
    const pegel = el('div', { class: 'pegel', 'aria-hidden': 'true' }, Array.from({ length: 14 }, () => el('span')));
    const uhr = el('span', { class: 'aufnahme__zeit', text: `0:00 / ${zeit(MAX_AUFNAHME)}` });
    let erledigt = false;
    const fertig = (r) => {
      if (erledigt || meinLauf !== lauf) return;
      erledigt = true;
      aufnahme = null;
      if (!r) { startEingabe(); return; }
      if (r instanceof Error) { fehler(r.message); startEingabe(); return; }
      if (r.dauer < 2) { fehler('Die Aufnahme war sehr kurz. Bitte nehmen Sie mindestens ein paar Sekunden auf.'); startEingabe(); return; }
      verarbeite(r.blob, 'Aufnahme', { schnitt: 0.25 });
    };
    try {
      aufnahme = await starteAufnahme({
        maxSek: MAX_AUFNAHME,
        onPegel: (p) => {
          const n = pegel.children.length;
          for (let i = 0; i < n; i++) pegel.children[i].classList.toggle('an', p * n * 1.3 > i);
        },
        onZeit: (s) => { uhr.textContent = `${zeit(s)} / ${zeit(MAX_AUFNAHME)}`; },
        onEnde: fertig,
      });
    } catch (e) {
      if (meinLauf !== lauf) return;
      fehler(e.message || 'Die Aufnahme ließ sich nicht starten.');
      startEingabe();
      return;
    }
    if (meinLauf !== lauf) { aufnahme.abbrechen(); return; }
    melde('Aufnahme läuft.');
    setzeEingabe(
      knopf('Stopp', 'knopf--akzent', () => aufnahme && aufnahme.stop().then(fertig, fertig), el('span', { class: 'stopp-quadrat', 'aria-hidden': 'true' })),
      el('div', { class: 'aufnahme' }, el('span', { class: 'aufnahme__an', text: 'Aufnahme' }), pegel, uhr),
      knopf('Abbrechen', 'knopf--still', () => { if (aufnahme) aufnahme.abbrechen(); fertig(null); }),
    );
  }

  async function beispielLaden(b) {
    const meinLauf = lauf;
    beispieleSperren(true);
    setzeEingabe(el('span', { class: 'eingabe__info', text: 'Beispiel wird geladen …' }));
    try {
      const antwort = await fetch(new URL('beispiele/' + b.datei, document.baseURI));
      if (!antwort.ok) throw new Error();
      const blob = await antwort.blob();
      if (meinLauf !== lauf) return;
      verarbeite(blob, b.titel, { beispiel: b });
    } catch {
      if (meinLauf !== lauf) return;
      fehler('Das Beispiel konnte nicht geladen werden.');
      startEingabe();
    }
  }

  // ---------- Aufnahme oder Datei verarbeiten ----------
  async function verarbeite(blob, name, { schnitt = 0, beispiel = null } = {}) {
    const meinLauf = lauf;
    beispieleSperren(true);
    setzeEingabe(el('span', { class: 'eingabe__info', text: 'Aufnahme wird gelesen …' }));
    let geladen;
    try {
      geladen = await ladeAudio(blob, { schnittAnfang: schnitt });
    } catch (e) {
      if (meinLauf !== lauf) return;
      fehler(e.message || 'Die Datei konnte nicht gelesen werden.');
      startEingabe();
      return;
    }
    if (meinLauf !== lauf) return;
    const wav = new Blob([alsWav(geladen.samples, geladen.sr)], { type: 'audio/wav' });
    wiedergabe.setze(wav, geladen.dauer);
    daten = {
      ...geladen,
      wav,
      name,
      spitzen: spitzenwerte(geladen.samples, 900),
      analyse: analysiereImHintergrund(geladen.samples, geladen.sr),
    };
    daten.analyse.catch(() => {});
    audioBlase();
    if (geladen.gekuerzt) nachricht('werkstatt', el('p', { text: 'Die Datei ist länger als 45 Sekunden. Wir werten die ersten 45 Sekunden aus.' }));
    vorauswahl = beispiel;
    frageSituation();
  }

  function audioBlase() {
    const wf = new Wellenform(daten.spitzen, {
      hoehe: 34,
      regler: { label: 'Position in der Aufnahme', dauer: daten.dauer, onSuche: (p) => wiedergabe.springe(p * daten.dauer) },
    });
    const play = el('button', { type: 'button', class: 'play', 'aria-label': 'Aufnahme abspielen', onclick: () => wiedergabe.umschalten() }, icon('play'));
    const blase = el('div', { class: 'audio' },
      play,
      el('div', { class: 'audio__rechts' },
        el('p', { class: 'audio__meta' }, el('span', { class: 'audio__name', text: daten.name }), el('span', { text: `· ${zeit(daten.dauer)}` })),
        wf.knoten));
    daten.wellenform = wf;
    let lief = null;
    abmelden.push(wiedergabe.an((z) => {
      wf.setFortschritt(z.dauer ? z.zeit / z.dauer : 0);
      if (z.laeuft === lief) return;
      lief = z.laeuft;
      play.replaceChildren(icon(z.laeuft ? 'pause' : 'play'));
      play.setAttribute('aria-label', z.laeuft ? 'Aufnahme anhalten' : 'Aufnahme abspielen');
    }));
    nachricht('kunde', el('p', { text: 'Was ist mit meinem Auto los? Hören Sie selbst:' }), blase);
  }

  // ---------- Fragen ----------
  function frageSituation() {
    const gewaehlt = new Set(vorauswahl ? vorauswahl.situationen : []);
    const weiter = knopf('Weiter', 'knopf--akzent', () => antworteSituation());
    const aktualisieren = () => { weiter.disabled = gewaehlt.size === 0; };
    const chips = Object.entries(SITUATIONEN).map(([k, label]) => el('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(gewaehlt.has(k)),
      onclick: (ev) => {
        if (gewaehlt.has(k)) gewaehlt.delete(k); else gewaehlt.add(k);
        ev.currentTarget.setAttribute('aria-pressed', String(gewaehlt.has(k)));
        aktualisieren();
      },
    }, label));
    const gruppe = el('div', { class: 'chips', role: 'group', 'aria-label': 'Wann hören Sie das Geräusch?' }, chips);
    nachricht('werkstatt', el('p', { text: 'Danke. Wann hören Sie das Geräusch? Mehrere Antworten sind möglich.' }), gruppe);
    aktualisieren();
    setzeEingabe(weiter, knopf('Überspringen', 'knopf--still', () => antworteSituation(true)));
    melde('Frage: Wann hören Sie das Geräusch?');

    function antworteSituation(ueberspringen = false) {
      antworten.situationen = ueberspringen ? [] : [...gewaehlt];
      for (const c of chips) c.disabled = true;
      const text = antworten.situationen.length
        ? antworten.situationen.map((s, i) => (i ? SITUATIONEN[s].charAt(0).toLowerCase() + SITUATIONEN[s].slice(1) : SITUATIONEN[s])).join(', ')
        : 'Weiß ich nicht genau.';
      nachricht('kunde', el('p', { text }));
      frageKlang();
    }
  }

  function frageKlang() {
    const vor = vorauswahl ? vorauswahl.klang : null;
    const chips = Object.entries(KLAENGE).map(([k, label]) => el('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(vor === k),
      onclick: () => antworte(k),
    }, label));
    nachricht('werkstatt', el('p', { text: 'Wie klingt es für Sie?' }), el('div', { class: 'chips', role: 'group', 'aria-label': 'Wie klingt es für Sie?' }, chips));
    setzeEingabe(
      vor ? knopf('Weiter', 'knopf--akzent', () => antworte(vor)) : null,
      knopf('Überspringen', 'knopf--still', () => antworte(null)),
    );
    melde('Frage: Wie klingt es für Sie?');

    function antworte(k) {
      antworten.klang = k && k !== 'weissnicht' ? k : null;
      for (const c of chips) c.disabled = true;
      nachricht('kunde', el('p', { text: k ? KLAENGE[k] : 'Schwer zu sagen.' }));
      hoeren();
    }
  }

  // ---------- Zuhören und Ergebnis ----------
  async function hoeren() {
    const meinLauf = lauf;
    const schritt = el('span', { class: 'hoeren__schritt', text: 'Klicks und Schläge zählen …' });
    const balken = el('span', { class: 'hoeren__balken', 'aria-hidden': 'true' }, Array.from({ length: 7 }, () => el('span')));
    const n = nachricht('werkstatt', el('p', { class: 'hoeren' }, balken, el('span', { class: 'hoeren__text', text: 'Hört zu …' }), schritt));
    setzeEingabe(el('span', { class: 'eingabe__info', text: 'Die Aufnahme wird ausgewertet …' }));
    melde('Die Aufnahme wird ausgewertet.');

    const schritte = ['Klicks und Schläge zählen …', 'Töne und Frequenzen prüfen …', 'Mit Ihren Angaben abgleichen …'];
    const dauerMin = ruhig() ? 600 : 2400;
    const start = performance.now();
    let scanAn = true;
    const scan = () => {
      if (!scanAn || meinLauf !== lauf) return;
      const p = Math.min(1, (performance.now() - start) / dauerMin);
      daten.wellenform.setScan(p);
      schritt.textContent = schritte[Math.min(schritte.length - 1, Math.floor(p * schritte.length))];
      if (p < 1) requestAnimationFrame(scan);
    };
    requestAnimationFrame(scan);

    let analyse;
    try {
      [analyse] = await Promise.all([daten.analyse, warte(dauerMin)]);
    } catch {
      scanAn = false;
      if (meinLauf !== lauf) return;
      daten.wellenform.setScan(-1);
      n.remove();
      fehler('Bei der Auswertung ist ein Fehler aufgetreten. Bitte versuchen Sie es mit einer anderen Aufnahme.');
      startEingabe();
      return;
    }
    scanAn = false;
    if (meinLauf !== lauf) return;
    daten.wellenform.setScan(-1);
    daten.analyseErgebnis = analyse;

    const e = einschaetzen(analyse, antworten);
    const karte = ergebnisKarte(e, { on3D, onTermin });
    n.replaceChildren(el('p', { class: 'nachricht__absender', text: betrieb.name }), karte);
    n.classList.add('nachricht--ergebnis');
    melde('Einschätzung: ' + zusammenfassung(e));
    setzeEingabe(
      knopf('Termin anfragen', 'knopf--akzent', onTermin, icon('kalender')),
      knopf('Neu aufnehmen', 'knopf--rahmen', neustart, icon('neu')),
    );
    onErgebnis({ ergebnis: e, analyse, daten, antworten: { ...antworten } });
    const label = karte.querySelector('.ergebnis__label');
    if (label) label.focus({ preventScroll: true });
    requestAnimationFrame(() => n.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' }));
  }

  function neustart() {
    lauf++;
    if (aufnahme) { aufnahme.abbrechen(); aufnahme = null; }
    for (const f of abmelden) f();
    abmelden = [];
    if (daten && daten.wellenform) daten.wellenform.entfernen();
    daten = null;
    antworten = { situationen: [], klang: null };
    vorauswahl = null;
    wiedergabe.leeren();
    verlauf.replaceChildren();
    onNeustart();
    begruessung();
    melde('Neuer Check gestartet.');
    eingabe.querySelector('button')?.focus({ preventScroll: true });
    verlauf.scrollIntoView({ block: 'start', behavior: ruhig() ? 'auto' : 'smooth' });
  }

  begruessung();
  return { neustart };
}
