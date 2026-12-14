// 3D-Ansicht des vermuteten Bauteils, synchron zur Aufnahme des Kunden.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { werkstoffe } from './bausteine.js';
import { baueRadseite } from './modell-rad.js';
import { baueRiementrieb } from './modell-riemen.js';
import { Wellenform } from '../ui/wellenform.js';
import { el, icon, ruhig } from '../ui/dom.js';

const MODI = ['auto', 'zerlegt', 'zusammen', 'bauteil'];
const glatt = (t) => t * t * (3 - 2 * t);
const sekunden = (v) => v.toLocaleString('de-AT', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const zweistellig = (n) => String(n).padStart(2, '0');

function leuchtTextur() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  v.addColorStop(0, 'rgba(255,255,255,1)');
  v.addColorStop(0.35, 'rgba(255,255,255,.45)');
  v.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function erstelleViewer(platz, { teil, info, analyse, spitzen, wiedergabe }) {
  // zuerst: wirft, wenn WebGL fehlt (main.js zeigt dann den Ersatztext)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const akzent = getComputedStyle(document.documentElement).getPropertyValue('--akzent').trim() || '#FF5A1F';
  const dauer = analyse.dauer;
  const ereignisse = info.ereignis.art === 'klicks' ? analyse.ereignisse.klicks
    : info.ereignis.art === 'schlaege' ? analyse.ereignisse.schlaege : null;
  const kurve = info.ereignis.art === 'verlauf' ? analyse.verlaeufe[info.ereignis.quelle] : null;

  // ---------- Oberfläche ----------
  const modusKnoepfe = MODI.map((m) => el('button', { type: 'button', class: 'modus', 'aria-pressed': 'false', 'data-modus': m },
    { auto: 'Bewegung', zerlegt: 'Zerlegt', zusammen: 'Zusammengebaut', bauteil: info.bauteilKnopf }[m]));
  const modiLeiste = el('div', { class: 'modi', role: 'group', 'aria-label': 'Ansicht' }, modusKnoepfe);
  const abdeckKnopf = info.abdeckung ? el('button', { type: 'button', class: 'knopf-hell', 'aria-pressed': 'false' }) : null;
  const zuruecksetzen = el('button', { type: 'button', class: 'knopf-hell', title: 'Ansicht zurücksetzen' },
    icon('neu'), el('span', { class: 'werkzeug__text', text: 'Ansicht zurücksetzen' }));
  const anzeigeWert = el('strong');
  const anzeigeLabel = el('span');
  const anzeigeIcon = icon('lenkrad');
  const anzeige = el('div', { class: 'anzeige', hidden: true, 'aria-hidden': 'true' }, anzeigeIcon, anzeigeLabel, anzeigeWert);
  const linie = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  linie.setAttribute('class', 'marker__linie');
  linie.setAttribute('width', '1');
  linie.setAttribute('height', '1');
  const strich = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  const punkt = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  punkt.setAttribute('r', '4');
  linie.append(strich, punkt);
  const schild = el('span', { class: 'marker__schild', text: 'Vermutlich hier' });
  const marker = el('div', { class: 'marker', 'aria-hidden': 'true' }, linie, schild);
  const legendeId = 'viewer-legende-' + Math.random().toString(36).slice(2, 8);
  const legende = el('p', { class: 'legende', id: legendeId, 'aria-live': 'polite' });
  const buehne = el('div', {
    class: 'viewer__buehne', tabindex: '0', role: 'group', 'aria-roledescription': '3D-Modell',
    'aria-label': `${info.name}. Mit Pfeiltasten drehen, mit Plus und Minus zoomen.`,
    'aria-describedby': legendeId,
  },
  renderer.domElement,
  el('div', { class: 'viewer__oben' },
    modiLeiste,
    el('div', { class: 'werkzeug' }, abdeckKnopf, zuruecksetzen)),
  anzeige,
  marker,
  el('div', { class: 'viewer__unten' },
    el('span', { class: 'viewer__hilfe', text: 'Ziehen oder Pfeiltasten zum Drehen, + und − zum Zoomen.' }),
    el('div', { class: 'zoom' },
      el('button', { type: 'button', 'aria-label': 'Verkleinern', onclick: () => zoom(1.18) }, icon('minus')),
      el('button', { type: 'button', 'aria-label': 'Vergrößern', onclick: () => zoom(1 / 1.18) }, icon('plus')))));

  const wf = new Wellenform(spitzen, {
    hoehe: 34, balken: 2, luecke: 1.5,
    regler: { label: 'Position in der Aufnahme', dauer, onSuche: (p) => suchen(p * dauer) },
  });
  if (ereignisse) wf.setMarken(ereignisse.map((e) => e.t / dauer));
  const playKnopf = el('button', { type: 'button', class: 'knopf-hell zeitleiste__abspielen' });
  const tonKnopf = el('button', { type: 'button', class: 'knopf-hell' });
  const anfangKnopf = el('button', { type: 'button', class: 'knopf-hell zeitleiste__rund', 'aria-label': 'Zum Anfang' }, icon('zurueck'));
  const zeitWert = el('strong');
  const zaehler = el('span');
  const zeitleiste = el('div', { class: 'zeitleiste' }, anfangKnopf, playKnopf, tonKnopf, wf.knoten,
    el('div', { class: 'zeitleiste__werte' }, zeitWert, zaehler));
  const wurzel = el('div', { class: 'viewer' }, buehne, zeitleiste, legende);
  platz.replaceChildren(wurzel);

  // ---------- Szene ----------
  const szene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const raum = new RoomEnvironment();
  const umgebung = pmrem.fromScene(raum, 0.04).texture;
  raum.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pmrem.dispose();
  szene.environment = umgebung;
  szene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2ca, 0.5));
  const sonne = new THREE.DirectionalLight(0xffffff, 1.6);
  sonne.castShadow = true;
  sonne.shadow.mapSize.set(1024, 1024);
  sonne.shadow.radius = 6;
  sonne.shadow.bias = -0.0004;
  szene.add(sonne, sonne.target);

  const mat = werkstoffe(akzent);
  const modell = info.szene === 'riemen' ? baueRiementrieb(mat) : baueRadseite(mat, teil);
  szene.add(modell.wurzel);
  const pulsMaterialien = [mat.akzent, ...(modell.zusatzMaterial || [])];

  const box = new THREE.Box3().setFromObject(modell.wurzel);
  const mitte = box.getCenter(new THREE.Vector3());
  const r = box.getSize(new THREE.Vector3()).length() / 2;
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(r * 8, r * 8), new THREE.ShadowMaterial({ opacity: 0.16 }));
  boden.receiveShadow = true;
  if (info.szene === 'riemen') boden.position.set(mitte.x, mitte.y, box.min.z - 0.02);
  else { boden.rotation.x = -Math.PI / 2; boden.position.set(mitte.x, box.min.y - 0.02, mitte.z); }
  szene.add(boden);
  sonne.position.copy(mitte).add(new THREE.Vector3(4, 12, 7));
  sonne.target.position.copy(mitte);
  Object.assign(sonne.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.5, far: 40 });
  sonne.shadow.camera.updateProjectionMatrix();

  const leuchten = new THREE.Sprite(new THREE.SpriteMaterial({
    map: leuchtTextur(), color: new THREE.Color(akzent), transparent: true, opacity: 0,
    depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  }));
  leuchten.renderOrder = 10;
  szene.add(leuchten);

  const kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);
  const steuerung = new OrbitControls(kamera, renderer.domElement);
  steuerung.enableDamping = true;
  steuerung.dampingFactor = 0.08;
  steuerung.enablePan = false;
  steuerung.rotateSpeed = 0.8;
  steuerung.zoomSpeed = 0.8;
  steuerung.autoRotateSpeed = 0.7;
  // Senkrecht wischen scrollt auf dem Handy weiter die Seite, waagrecht dreht das Modell
  renderer.domElement.style.touchAction = 'pan-y';
  steuerung.addEventListener('start', () => { steuerung.autoRotate = false; uebergang = null; benutzerAnsicht = true; });
  // Mausrad scrollt die Seite; gezoomt wird mit Strg/Cmd, Trackpad-Geste, Knöpfen oder Tasten
  buehne.addEventListener('wheel', (e) => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });

  // ---------- Zustand ----------
  let modus = ruhig() ? 'zusammen' : 'auto';
  let abdeckungAus = false;
  let zerlegt = 0, zerlegtZiel = 0;
  let uebergang = null;
  let rahmen = null;
  let benutzerAnsicht = false;
  let uhr = 0;
  let audio = wiedergabe.zustand;
  let pulsGlatt = 0;
  let sichtbar = false;
  let raf = 0;
  let nachlauf = 30;
  let letzteZeit = performance.now();
  let schildBreite = 0;
  let obenFrei = 96;

  const ausgeblendet = new Set();
  const schnittMaterial = new Map();
  const schnittEbene = new THREE.Plane();

  // Rahmen im zusammengebauten Zustand berechnen, auch wenn gerade zerlegt wird
  function bauteilKugel() {
    modell.explodiere(0);
    modell.wurzel.updateMatrixWorld(true);
    const b = new THREE.Box3();
    for (const o of modell.bauteil.zeigen) b.expandByObject(o);
    modell.explodiere(glatt(zerlegt));
    return b.getBoundingSphere(new THREE.Sphere());
  }

  function zielRahmen() {
    const k = modell.kamera;
    const richtung = k.richtung.clone().normalize();
    if (modus === 'bauteil') {
      const kugel = bauteilKugel();
      return { ziel: kugel.center, richtung, abstand: (kugel.radius / Math.sin(THREE.MathUtils.degToRad(kamera.fov / 2))) * 1.1 };
    }
    return { ziel: k.ziel.clone(), richtung, abstand: k.abstand };
  }

  // Hochformat: weiter weg, damit das Modell in der Breite passt
  const korrigiert = (abstand) => abstand * Math.max(1, Math.min(1.9, 1.55 / (kamera.aspect || 1.6)));

  function rahmenSetzen(sofort) {
    rahmen = zielRahmen();
    const abstand = korrigiert(rahmen.abstand);
    const pos = rahmen.ziel.clone().addScaledVector(rahmen.richtung, abstand);
    steuerung.minDistance = abstand * 0.45;
    steuerung.maxDistance = abstand * 2;
    benutzerAnsicht = false;
    if (sofort || ruhig()) {
      kamera.position.copy(pos);
      steuerung.target.copy(rahmen.ziel);
      uebergang = null;
    } else {
      uebergang = { von: kamera.position.clone(), vonZiel: steuerung.target.clone(), nach: pos, nachZiel: rahmen.ziel.clone(), t: 0 };
    }
  }

  function sichtbarkeit() {
    for (const o of ausgeblendet) o.visible = true;
    ausgeblendet.clear();
    const verstecken = (o) => { if (o.visible) { o.visible = false; ausgeblendet.add(o); } };
    if (modus === 'bauteil') {
      const behalten = new Set();
      for (const o of modell.bauteil.zeigen) o.traverse((k) => behalten.add(k));
      modell.wurzel.traverse((o) => { if (o.isMesh && !behalten.has(o)) verstecken(o); });
    }
    if (abdeckungAus && modell.abdeckung) for (const o of modell.abdeckung) verstecken(o);

    // „Nur Bauteil“: die der Kamera zugewandte Hälfte wegschneiden, damit man hineinsieht
    for (const mesh of modell.bauteil.schnitt) {
      if (!mesh.userData.normalMaterial) mesh.userData.normalMaterial = mesh.material;
      const normal = mesh.userData.normalMaterial;
      if (!schnittMaterial.has(normal)) {
        const kopie = normal.clone();
        kopie.side = THREE.DoubleSide;
        kopie.clippingPlanes = [schnittEbene];
        schnittMaterial.set(normal, kopie);
        if (pulsMaterialien.includes(normal)) pulsMaterialien.push(kopie);
      }
      mesh.material = modus === 'bauteil' ? schnittMaterial.get(normal) : normal;
    }
    if (modus === 'bauteil' && modell.bauteil.schnitt.length) {
      const kugel = bauteilKugel();
      const n = modell.kamera.richtung.clone().setX(0);
      if (n.lengthSq() < 1e-4) n.set(0, 0, 1);
      schnittEbene.setFromNormalAndCoplanarPoint(n.normalize().negate(), kugel.center);
    }
  }

  function modusSetzen(neu, sofort = false) {
    modus = neu;
    for (const k of modusKnoepfe) k.setAttribute('aria-pressed', String(k.dataset.modus === neu));
    zerlegtZiel = neu === 'zerlegt' ? 1 : 0;
    steuerung.autoRotate = neu === 'auto' && !ruhig();
    sichtbarkeit();
    rahmenSetzen(sofort);
    legende.textContent = info.texte[neu];
    starten();
  }

  function abdeckungSetzen(aus) {
    abdeckungAus = aus;
    if (!abdeckKnopf) return;
    abdeckKnopf.textContent = `${info.abdeckung} ${aus ? 'einblenden' : 'ausblenden'}`;
    abdeckKnopf.setAttribute('aria-pressed', String(aus));
    sichtbarkeit();
    starten();
  }

  function zoom(f) {
    const v = kamera.position.clone().sub(steuerung.target);
    const neu = THREE.MathUtils.clamp(v.length() * f, steuerung.minDistance, steuerung.maxDistance);
    kamera.position.copy(steuerung.target).addScaledVector(v.normalize(), neu);
    uebergang = null;
    benutzerAnsicht = true;
    starten();
  }

  function drehen(dAzimut, dPolar) {
    const s = new THREE.Spherical().setFromVector3(kamera.position.clone().sub(steuerung.target));
    s.theta += dAzimut;
    s.phi = THREE.MathUtils.clamp(s.phi + dPolar, 0.15, Math.PI - 0.15);
    kamera.position.copy(steuerung.target).add(new THREE.Vector3().setFromSpherical(s));
    steuerung.autoRotate = false;
    uebergang = null;
    benutzerAnsicht = true;
    starten();
  }

  buehne.addEventListener('keydown', (e) => {
    if (e.target !== buehne || e.altKey || e.ctrlKey || e.metaKey) return;
    const aktion = {
      ArrowLeft: () => drehen(-0.18, 0), ArrowRight: () => drehen(0.18, 0),
      ArrowUp: () => drehen(0, -0.14), ArrowDown: () => drehen(0, 0.14),
      '+': () => zoom(1 / 1.18), '=': () => zoom(1 / 1.18), '-': () => zoom(1.18), _: () => zoom(1.18),
    }[e.key];
    if (!aktion) return;
    e.preventDefault();
    aktion();
  });

  for (const k of modusKnoepfe) k.addEventListener('click', () => modusSetzen(k.dataset.modus));
  if (abdeckKnopf) abdeckKnopf.addEventListener('click', () => abdeckungSetzen(!abdeckungAus));
  zuruecksetzen.addEventListener('click', () => {
    steuerung.autoRotate = modus === 'auto' && !ruhig();
    rahmenSetzen(false);
    starten();
  });

  // ---------- Zeitleiste ----------
  // Eine Uhr für alles: beim Abspielen die Aufnahme, sonst in „Bewegung“ eine stille Wiederholung.
  function suchen(t) {
    uhr = THREE.MathUtils.clamp(t, 0, dauer);
    wiedergabe.springe(uhr);
    starten();
  }
  playKnopf.addEventListener('click', () => {
    if (!audio.laeuft && Math.abs(audio.zeit - uhr) > 0.05) wiedergabe.springe(uhr >= dauer - 0.05 ? 0 : uhr);
    wiedergabe.umschalten();
  });
  anfangKnopf.addEventListener('click', () => suchen(0));
  tonKnopf.addEventListener('click', () => { wiedergabe.stumm = !wiedergabe.stumm; });

  let warLaeuft = null, warStumm = null, letzteAudioZeit = audio.zeit;
  const abmelden = wiedergabe.an((z) => {
    audio = z;
    if (z.laeuft || Math.abs(z.zeit - letzteAudioZeit) > 0.001) uhr = Math.min(z.zeit, dauer);
    letzteAudioZeit = z.zeit;
    if (z.laeuft !== warLaeuft) {
      warLaeuft = z.laeuft;
      playKnopf.replaceChildren(icon(z.laeuft ? 'pause' : 'play'), el('span', { text: z.laeuft ? 'Pause' : 'Abspielen' }));
    }
    if (z.stumm !== warStumm) {
      warStumm = z.stumm;
      tonKnopf.replaceChildren(icon(z.stumm ? 'ton-aus' : 'ton'), el('span', { text: z.stumm ? 'Ton aus' : 'Ton an' }));
      tonKnopf.setAttribute('aria-pressed', String(!z.stumm));
    }
    starten();
  });

  function kurvenWert(t) {
    if (!kurve) return 0;
    const i = Math.round((t - analyse.verlaeufe.versatz) * analyse.verlaeufe.fps);
    return kurve[THREE.MathUtils.clamp(i, 0, kurve.length - 1)] || 0;
  }

  // Index des letzten Ereignisses bis t (binäre Suche)
  function bisIndex(t) {
    let lo = 0, hi = ereignisse.length - 1, idx = -1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      if (ereignisse[m].t <= t) { idx = m; lo = m + 1; } else hi = m - 1;
    }
    return idx;
  }

  function pulsBei(t) {
    if (!ereignisse) return kurvenWert(t);
    let p = 0;
    for (let i = bisIndex(t); i >= 0; i--) {
      const d = t - ereignisse[i].t;
      if (d > 0.5) break;
      p = Math.max(p, Math.exp(-d / 0.09));
    }
    return p;
  }

  let letzteZeitText = '', letzterZaehler = '';
  function zeitleisteZeichnen(aktiv) {
    wf.setFortschritt(uhr / dauer);
    const zt = `${sekunden(uhr)} / ${sekunden(dauer)} s`;
    if (zt !== letzteZeitText) zeitWert.textContent = letzteZeitText = zt;
    const zz = ereignisse
      ? `${info.ereignis.label} ${zweistellig(bisIndex(uhr) + 1)} / ${zweistellig(ereignisse.length)}`
      : `${info.ereignis.label} ${aktiv ? Math.round(kurvenWert(uhr) * 100) : 0} %`;
    if (zz !== letzterZaehler) zaehler.textContent = letzterZaehler = zz;
  }

  // ---------- Darstellung ----------
  const anker = new THREE.Vector3(), leuchtPos = new THREE.Vector3(), proj = new THREE.Vector3();
  let letzteAnzeige = '';

  function groesseAnpassen() {
    const w = buehne.clientWidth, h = buehne.clientHeight;
    if (!w || !h) return false;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    // Schild nie über die Ansichts-Knöpfe schieben
    schildBreite = schild.offsetWidth;
    obenFrei = modiLeiste.getBoundingClientRect().bottom - buehne.getBoundingClientRect().top + schild.offsetHeight + 12;
    return true;
  }

  function bild(jetzt) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, (jetzt - letzteZeit) / 1000));
    letzteZeit = jetzt;

    if (zerlegt !== zerlegtZiel) {
      zerlegt += (zerlegtZiel - zerlegt) * Math.min(1, dt * 5);
      if (Math.abs(zerlegt - zerlegtZiel) < 0.002) zerlegt = zerlegtZiel;
      modell.explodiere(glatt(zerlegt));
    }
    const bewegt = (!ruhig() && modus !== 'zusammen') || audio.laeuft;
    const lesung = modell.animiere(dt, { bewegt });

    if (uebergang) {
      uebergang.t = Math.min(1, uebergang.t + dt / 0.9);
      const e = glatt(uebergang.t);
      kamera.position.lerpVectors(uebergang.von, uebergang.nach, e);
      steuerung.target.lerpVectors(uebergang.vonZiel, uebergang.nachZiel, e);
      if (uebergang.t >= 1) uebergang = null;
    }
    steuerung.update(dt);

    if (audio.laeuft) uhr = Math.min(audio.zeit, dauer);
    else if (bewegt) uhr = (uhr + dt) % dauer;
    const roh = bewegt ? pulsBei(uhr) : 0;
    pulsGlatt = roh > pulsGlatt ? roh : pulsGlatt + (roh - pulsGlatt) * Math.min(1, dt * (ereignisse ? 14 : 6));
    if (pulsGlatt < 0.002) pulsGlatt = 0;
    for (const m of pulsMaterialien) m.emissiveIntensity = 0.06 + pulsGlatt * 1.1;
    modell.leuchtpunkt(leuchtPos);
    leuchten.position.copy(leuchtPos);
    const groesse = modus === 'bauteil' && rahmen ? rahmen.abstand * 0.14 : 1.1;
    leuchten.scale.setScalar(groesse * (0.9 + pulsGlatt * 0.7));
    leuchten.material.opacity = pulsGlatt * 0.85;
    zeitleisteZeichnen(bewegt);

    if (lesung) {
      const text = lesung.label + lesung.wert;
      if (text !== letzteAnzeige) {
        letzteAnzeige = text;
        anzeige.hidden = false;
        anzeigeLabel.textContent = lesung.label;
        anzeigeWert.textContent = lesung.wert;
        anzeigeIcon.style.display = lesung.label === 'Lenkeinschlag' ? '' : 'none';
      }
      anzeigeIcon.style.transform = `rotate(${((lesung.drehung || 0) * 540) / Math.PI}deg)`;
    } else if (!anzeige.hidden) { anzeige.hidden = true; letzteAnzeige = ''; }

    renderer.render(szene, kamera);
    markerSetzen();

    const ruhe = !bewegt && !uebergang && !steuerung.autoRotate && pulsGlatt === 0 && zerlegt === zerlegtZiel;
    nachlauf = ruhe ? nachlauf - 1 : 30;
    if (sichtbar && !document.hidden && nachlauf > 0) raf = requestAnimationFrame(bild);
  }

  function markerSetzen() {
    if (modus === 'bauteil') modell.leuchtpunkt(anker);
    else modell.ankerpunkt(anker);
    proj.copy(anker).project(kamera);
    const w = buehne.clientWidth, h = buehne.clientHeight;
    const drin = proj.z < 1 && Math.abs(proj.x) < 1.05 && Math.abs(proj.y) < 1.05;
    marker.style.opacity = drin ? '1' : '0';
    if (!drin) return;
    const sw = schildBreite || 120;
    const x = (proj.x * 0.5 + 0.5) * w, y = (-proj.y * 0.5 + 0.5) * h;
    const sx = THREE.MathUtils.clamp(x + 54, sw / 2 + 12, w - sw / 2 - 12);
    const sy = THREE.MathUtils.clamp(y - 58, obenFrei, h - 60);
    schild.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    strich.setAttribute('x1', x.toFixed(1));
    strich.setAttribute('y1', y.toFixed(1));
    strich.setAttribute('x2', sx.toFixed(1));
    strich.setAttribute('y2', sy.toFixed(1));
    punkt.setAttribute('cx', x.toFixed(1));
    punkt.setAttribute('cy', y.toFixed(1));
  }

  function starten() {
    nachlauf = 30;
    if (!raf && sichtbar && !document.hidden) {
      letzteZeit = performance.now();
      raf = requestAnimationFrame(bild);
    }
  }

  const groessenBeobachter = new ResizeObserver(() => {
    if (!groesseAnpassen()) return;
    if (!benutzerAnsicht && !uebergang) rahmenSetzen(true);
    starten();
  });
  groessenBeobachter.observe(buehne);
  const sichtBeobachter = new IntersectionObserver((eintraege) => {
    sichtbar = eintraege.some((e) => e.isIntersecting);
    if (sichtbar) starten();
  });
  sichtBeobachter.observe(buehne);
  document.addEventListener('visibilitychange', starten);

  let beendet = false;
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (beendet) return;
    beendet = true;
    cancelAnimationFrame(raf);
    raf = 0;
    sichtbar = false;
    sichtBeobachter.disconnect();
    buehne.replaceChildren(el('div', { class: 'viewer-laden', text: 'Die 3D-Ansicht wurde vom Browser beendet. Laden Sie die Seite neu, um sie wieder zu sehen.' }));
  });

  groesseAnpassen();
  modell.explodiere(0);
  abdeckungSetzen(false);
  modusSetzen(modus, true);

  return {
    entfernen() {
      beendet = true;
      cancelAnimationFrame(raf);
      raf = 0;
      sichtbar = false;
      abmelden();
      groessenBeobachter.disconnect();
      sichtBeobachter.disconnect();
      document.removeEventListener('visibilitychange', starten);
      steuerung.dispose();
      const materialien = new Set([...Object.values(mat), ...pulsMaterialien]);
      szene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) for (const m of [].concat(o.material)) materialien.add(m);
      });
      for (const [normal, kopie] of schnittMaterial) materialien.add(normal).add(kopie);
      for (const m of materialien) { if (m.map) m.map.dispose(); m.dispose(); }
      umgebung.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      wf.entfernen();
      wurzel.remove();
    },
  };
}
