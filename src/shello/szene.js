// Shello mit der Kamera beim Kontakt. Kamera ziehen: Arm und Gimbal gehen mit. Freie Flaeche quer ziehen: alles drehen. Tippen: Shello, Bildschirm, Aufnahmeknopf.
import * as T from 'three';
import { ladeDaten } from './daten.js';
import { baueHimmel, bereite, luft } from './himmel.js';
import { baueKamera, GROSS } from './kamera.js';
import { baueShello } from './figur.js';
const GELENK = new T.Vector3(.62, -.08, -.32), GELENK_RICHTUNG = new T.Vector3(.90, -.40, -.10).normalize();

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const klemme = T.MathUtils.clamp, misch = T.MathUtils.lerp, glatt = T.MathUtils.smoothstep;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, handy = matchMedia('(pointer: coarse)').matches;

let vorrat = null;
/* Modell schon holen, bevor es gebraucht wird */
export const vorladen = () => vorrat || (vorrat = ladeDaten('/shello/shello.bin').catch((f) => { vorrat = null; throw f; }));

export async function start(halter) {
const c = document.createElement('canvas'); c.className = 'shello__bild'; c.setAttribute('aria-hidden', 'true'); const tipp = halter.querySelector('[data-tipp]'), leiste = halter.querySelector('[data-leiste]'), fotoKarte = halter.querySelector('[data-foto]'), blitz = halter.querySelector('[data-blitz]');
const g = document.createElement('div'); g.className = 'shello__griff';   // faengt Finger und Maus, nur ueber dem Kasten
let B = 1, H = 1, OBEN_MEHR = 0, HB = 1, kasten = { left: 0, top: 0 };
const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, powerPreference: 'high-performance' });
r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
const s = new T.Scene(), k = new T.PerspectiveCamera(28, 1, .1, 200);
const [h, daten] = await Promise.all([baueHimmel(r, s, '/hero/himmel-v2-1920.webp'), vorladen()]); await luft(); const o = baueKamera(h.umgebung, daten.kamera); await luft();
const wuerfel = (n) => new T.WebGLCubeRenderTarget(n, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
const wL = wuerfel(handy ? 256 : 448), wR = wuerfel(192), kL = new T.CubeCamera(.05, 100, wL), kR = new T.CubeCamera(.05, 100, wR); kL.layers.enable(1); kR.layers.enable(1);
const sh = await baueShello(h.umgebung, wL.texture, wR.texture, daten), welt = new T.Group(); await luft(); s.add(welt, kL, kR); h.setzeLicht(.7); kR.update(r, s);
welt.add(sh.flug, sh.armHalt.netz, sh.armFrei.netz, sh.winkHand, o.kamera); o.kamera.add(sh.faust);
const sonne = new T.DirectionalLight(0xffb27a, 2.4), oben = new T.DirectionalLight(0xdfe8ff, .7); sonne.position.set(-6, 1.4, -2.2); oben.position.set(-1, 6, 5); s.add(sonne, oben);

/* ---------- unsichtbare Greifflaechen ---------- */
const flaeche = (b, hh, t, x, y, z, name, in_) => { const m = new T.Mesh(new T.BoxGeometry(b, hh, t)); m.visible = false; m.position.set(x, y, z); m.name = name; in_.add(m); return m; };
const mm = GROSS / 1000, rand = handy ? 1.35 : 1.1;
const fKoerper = flaeche(40 * mm * rand, 145 * mm, 36 * mm * rand, 0, 70 * mm, 0, 'kamera', o.kamera), fKopf = flaeche(50 * mm * rand, 46 * mm, 40 * mm * rand, 4 * mm, 118 * mm, 0, 'kamera', o.kamera);
const fSchirm = flaeche(30 * mm, 48 * mm, 4 * mm, 0, 63 * mm, 19 * mm, 'bildschirm', o.kamera), fKnopf = flaeche(12 * mm * rand, 12 * mm * rand, 6 * mm, 6.7 * mm, 25.3 * mm, 19 * mm, 'foto', o.kamera);
const fShello = new T.Mesh(new T.SphereGeometry(1.02, 24, 16)); fShello.visible = false; fShello.name = 'shello'; sh.koerper.add(fShello);
const fMuschel = new T.Mesh(new T.CylinderGeometry(1.75, 1.75, .35, 24)); fMuschel.visible = false; fMuschel.name = 'shello'; fMuschel.position.y = 0; sh.flug.add(fMuschel);
const greifbar = [fSchirm, fKnopf, fKoerper, fKopf, fShello, fMuschel];

/* ---------- Zustand ---------- */
const HAND = V(-2.30, 1.10, 1.40), DREH = -.16;
const hand = HAND.clone(), handZiel = HAND.clone(), tempo = V();        // Kamera haengt an einer weichen Feder
let kippX = 0, kippZ = 0, dreh = DREH, drehZiel = 0, neigZiel = 0, drehIst = 0, neigIst = 0, schwung = 0;
let linseZuDir = false, schirmQuer = false, schirmW = 0, zerlegt = false, zeit = 0, trick = -1, blitzRot = 0;
let zug = null, letzteHand = -1e9, zeigerZeit = -1e9, benutzt = false; const zeiger = new T.Vector2(9, 9);
const schulter = new T.Object3D(); sh.flug.add(schulter);
const pan = { ist: 0 }, neig = { ist: -.5 }, blick = new T.Vector2(), kW = new T.Vector2();
let lidZeit = 2, lid = 1, sichtX = 0, sichtY = 0, abstand = 13, mitteX = -.35, mitteY = 1.62, naeher = 0, weiter = 0;

/* ---------- Bildausschnitt ---------- */
let guete = 0; const FEIN = handy ? [1.75, 1.25, 1] : [2, 1.5, 1];
function groesse() {
  B = Math.max(1, halter.clientWidth); H = Math.max(1, halter.clientHeight); OBEN_MEHR = Math.round(H * (B / H < .95 ? .18 : .30)); const unten = B / H < .95 ? 0 : Math.round(H * .15); HB = H + OBEN_MEHR + unten; r.setPixelRatio(Math.min(devicePixelRatio || 1, FEIN[guete])); r.setSize(B, HB, false); c.style.height = HB + 'px'; c.style.bottom = -unten + 'px'; k.aspect = B / H; k.setViewOffset(B, H, 0, -OBEN_MEHR, B, HB);
  const schmal = k.aspect < 1.1; abstand = Math.max(6.05 / .4986, 6.0 / .4986 / k.aspect); mitteX = schmal ? -.52 : -.35; mitteY = schmal ? 1.45 : 1.66; k.updateProjectionMatrix();
}
const messen = () => { kasten = c.getBoundingClientRect(); };
halter.insertBefore(c, halter.querySelector('[data-tipp]')); halter.insertBefore(g, halter.querySelector('[data-tipp]')); groesse(); new ResizeObserver(() => { if (halter.clientWidth !== B || halter.clientHeight !== H) groesse(); }).observe(halter);

/* ---------- Zeiger ---------- */
const strahl = new T.Raycaster(), ebene = new T.Plane(), treffer = V();
const zuZeiger = (e) => { messen(); zeiger.set(((e.clientX - kasten.left) / B) * 2 - 1, 1 - ((e.clientY - kasten.top) / HB) * 2); };
const was = () => { strahl.setFromCamera(zeiger, k); return strahl.intersectObjects(greifbar, false)[0]; };
g.addEventListener('pointerdown', (e) => {
  if (e.button) return; zuZeiger(e); const t = was(); g.setPointerCapture(e.pointerId); benutzt = true; tipp.classList.remove('da');
  zug = { name: t ? t.object.name : '', x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, weit: false };
  if (zug.name && zug.name !== 'shello') { const p = o.kamera.getWorldPosition(V()); ebene.setFromNormalAndCoplanarPoint(k.getWorldDirection(V()).negate(), t.point); zug.versatz = p.sub(t.point); zug.kamera = true; }
  schwung = 0;
});
g.addEventListener('pointermove', (e) => {
  zuZeiger(e); zeigerZeit = performance.now();
  if (!zug) { const t = was(), n = t && t.object.name; g.classList.toggle('klickbar', n === 'shello' || n === 'foto' || n === 'bildschirm'); return; }
  if (!zug.weit && Math.hypot(e.clientX - zug.x, e.clientY - zug.y) > 7) { zug.weit = true; g.classList.add('greift'); }
  if (!zug.weit) return;
  if (zug.kamera) { strahl.setFromCamera(zeiger, k); if (strahl.ray.intersectPlane(ebene, treffer)) { handZiel.copy(welt.worldToLocal(treffer.add(zug.versatz))); begrenze(handZiel); letzteHand = performance.now(); } }
  else { const dx = (e.clientX - zug.lx) * .0062; drehZiel += dx; schwung = dx; neigZiel = klemme(neigZiel + (e.clientY - zug.ly) * .003, -.35, .5); }
  zug.lx = e.clientX; zug.ly = e.clientY;
});
const los = (e) => { if (!zug) return; const z = zug; zug = null; g.classList.remove('greift'); if (e.type === 'pointerup' && !z.weit) { if (z.name === 'shello') tat.trick(); else if (tat[z.name]) tat[z.name](); } };
g.addEventListener('pointerup', los); g.addEventListener('pointercancel', los); g.addEventListener('pointerleave', () => { zeigerZeit = -1e9; });
/* Handy: Wischen scrollt die Seite wie immer. Nur wenn der Finger auf der Kamera startet, bewegt er die Kamera. */
g.addEventListener('touchstart', (e) => { if (e.touches.length > 1) return; zuZeiger(e.touches[0]); const t = was(); if (t && t.object.name !== 'shello') e.preventDefault(); }, { passive: false });
/* So weit reicht der Arm, und die Kamera faehrt nie durch Shello durch */
const SCHULTER = V(-.75, 1.2, .4);
function begrenze(p) { const d = p.clone().sub(SCHULTER); if (d.length() > 2.15) p.copy(SCHULTER).addScaledVector(d.normalize(), 2.15); p.y = klemme(p.y, .1, 2.05); p.x = klemme(p.x, -2.9, 1.15);
  const nah = Math.hypot(p.x, (p.y + .8 - 1.5) * .7); p.z = Math.max(p.z, .70 + 1.40 * (1 - glatt(nah, .8, 2.1))); }

/* ---------- Was die Kamera kann ---------- */
const knopf = (n) => leiste.querySelector(`[data-tat="${n}"]`), merke = (n, w) => knopf(n).setAttribute('aria-pressed', String(w));
const tat = {
  trick() { if (trick < 0 && !zerlegt) trick = 0; },
  linse() { linseZuDir = !linseZuDir; merke('linse', linseZuDir); },
  bildschirm() { schirmQuer = !schirmQuer; merke('bildschirm', schirmQuer); },
  zerlegen() { zerlegt = !zerlegt; merke('zerlegen', zerlegt); knopf('zerlegen').textContent = zerlegt ? 'Zusammenbauen' : 'Zerlegen'; fotoKarte.hidden = true; if (zerlegt) { handZiel.copy(HAND); letzteHand = -1e9; } if (zerlegt && trick >= 0) trick = -1; },
  foto() { blitzRot = 1; const q = schirmQuer ? [1350, 1012] : [1080, 1440]; const l = o.linse, alt = l.aspect, dreht = l.quaternion.clone(), pr = r.getPixelRatio();
    if (schirmQuer) l.rotateZ(schirmW); l.aspect = q[0] / q[1]; l.updateProjectionMatrix(); l.updateMatrixWorld(true); r.setPixelRatio(1); r.setSize(q[0], q[1], false); h.setzeLicht(0); insBild(l); r.render(s, l); sh.haut.uniforms.blick.value.copy(kW);
    const url = c.toDataURL('image/jpeg', .92); l.aspect = alt; l.quaternion.copy(dreht); l.updateProjectionMatrix(); r.setPixelRatio(pr); groesse(); r.render(s, k);
    const f = fotoKarte; f.hidden = true; f.querySelector('img').src = url; void f.offsetWidth; f.hidden = false; const b = blitz; b.classList.remove('an'); void b.offsetWidth; b.classList.add('an'); },
};
leiste.addEventListener('click', (e) => { const n = e.target.dataset && e.target.dataset.tat; if (n) { benutzt = true; tipp.classList.remove('da'); tat[n](); } });
fotoKarte.querySelector('button').addEventListener('click', () => { fotoKarte.hidden = true; });

/* ---------- Bewegung ---------- */
const daempf = (a, b, l, dt) => T.MathUtils.damp(a, b, l, dt), kurz = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const a0 = V(), a1 = V(), a2 = V(), a3 = V(), b0 = V(), b3 = V(), m0 = V(), mL = V(), z0 = V(), ziel = V(), q0 = new T.Quaternion(), mt = new T.Matrix4(), OBEN = V(0, 1, 0);
const TEILE_ENDE = 1.35; const weich = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
let uhr = 0, tAlt = performance.now(), bildNr = 0;

function rechne(dt, jetzt) {
  uhr += dt; const ruhe = ruhig ? 0 : 1, e = weich(klemme(zeit / TEILE_ENDE, 0, 1));
  zeit = klemme(zeit + (zerlegt ? dt : -dt * 1.15), 0, TEILE_ENDE);
  /* alles drehen */
  if (!zug) { drehZiel += schwung; schwung *= Math.pow(.90, dt * 60); neigZiel = daempf(neigZiel, 0, .7, dt); }
  drehIst = daempf(drehIst, drehZiel, 14, dt); neigIst = daempf(neigIst, neigZiel, 10, dt); welt.rotation.set(0, drehIst, 0);
  sichtX = daempf(sichtX, zug || handy ? 0 : klemme(zeiger.x, -1, 1) * (Math.abs(zeiger.x) > 1 ? 0 : 1), 2.5, dt); sichtY = daempf(sichtY, zug || handy ? 0 : klemme(zeiger.y, -1, 1) * (Math.abs(zeiger.y) > 1 ? 0 : 1), 2.5, dt);
  naeher = daempf(naeher, zerlegt ? 1 : 0, 3.2, dt);
  /* Beim Drehen wandert die Mitte mit, am Handy geht die Sicht etwas zurueck: so bleibt alles im Bild */
  const cw = Math.cos(drehIst), schraeg = 1 - Math.max(0, cw) ** 2, schmal = k.aspect < 1.1; weiter = daempf(weiter, schmal && trick >= 0 && trick < .74 ? 1 : 0, 8, dt); const mitteD = mitteX * cw - .3 * Math.sin(drehIst) + .60 * weiter;
  const d = abstand * (1 - .03 * naeher) * (1 + (schmal ? .12 : 0) * schraeg + .24 * weiter), w = sichtX * .045; const mx = misch(mitteD, mitteD - (k.aspect < 1.1 ? .05 : .5), naeher), my = misch(mitteY, mitteY + .2, naeher);
  k.position.set(mx + Math.sin(w) * d, my + .25 + sichtY * .25 + neigIst * d * .5, Math.cos(w) * d); k.lookAt(mx, my, 0);

  /* Trick: Kickflip. Er springt ab, die Muschel dreht sich unter ihm, er landet wieder */
  let sprung = 0, dreher = 0, ducken = 0, froh = 0;
  if (trick >= 0) { trick += dt / 1.55; const t = trick; if (t >= 1) trick = -1; else { ducken = .16 * (glatt(t, 0, .12) - glatt(t, .12, .22)) + .20 * (glatt(t, .82, .88) - glatt(t, .88, 1)); const f = klemme((t - .14) / .70, 0, 1); sprung = 4 * f * (1 - f) * 1.5; dreher = weich(klemme((t - .20) / .56, 0, 1)); froh = glatt(t, .1, .2) - glatt(t, .92, 1); } }
  const bob = ruhe * (Math.sin(uhr * 1.25) * .075 + Math.sin(uhr * .57) * .04), wank = ruhe * Math.sin(uhr * .83);
  sh.flug.position.y = bob + sprung * .35; sh.flug.rotation.set(.12 + ruhe * Math.sin(uhr * .9) * .025 + klemme(-tempo.y * .012, -.08, .08), -.42 + wank * .03, .19 + wank * .035 + klemme(tempo.x * .018, -.1, .1), 'YXZ');
  sh.muschel.rotation.z = dreher * Math.PI * 2; sh.muschel.position.y = -Math.sin(dreher * Math.PI) * .25; sh.muschel.position.x = -Math.sin(dreher * Math.PI) * .55;
  sh.segelHalter.rotation.x = -.30 + ruhe * Math.sin(uhr * 1.7) * .028 - froh * .12;
  sh.koerper.position.y = 1.22 + sprung * .92 - ducken; const quetsch = 1 - ducken * .55 + (trick >= 0 ? .03 * Math.sin(sprung * 2) : 0); sh.koerper.scale.set(1 / Math.sqrt(quetsch), quetsch, 1 / Math.sqrt(quetsch));
  sh.beine.forEach((b, i) => { const u = b.userData; b.position.set(u.x, -.145 + sprung * .98, u.z); b.rotation.set(-sprung * .24 * (i ? 1 : -.7), u.dreh, u.kipp * (1 + sprung * .8), 'YXZ'); b.scale.y = 1 - ducken * .6; });

  /* Kamera in der Hand: Feder, kippt beim Bewegen leicht mit */
  if (!zug && jetzt - letzteHand > 5000) handZiel.lerp(HAND, 1 - Math.exp(-1.1 * dt));
  const n = Math.max(1, Math.ceil(dt / .008)), ds = dt / n; for (let i = 0; i < n; i++) { ziel.copy(handZiel); ziel.y += bob * .45 + sprung * .80; tempo.addScaledVector(ziel.sub(hand), 150 * ds).multiplyScalar(Math.exp(-17 * ds)); hand.addScaledVector(tempo, ds); }
  o.kamera.position.copy(hand); const vor = klemme((hand.x - HAND.x) / 2.6, 0, 1); sh.faust.rotation.y = daempf(sh.faust.rotation.y, 1.75 * glatt(hand.x, -1.75, -.35), 12, dt);
  kippZ = daempf(kippZ, klemme(-tempo.x * .075, -.55, .55) + .05 - vor * .18, 12, dt); kippX = daempf(kippX, klemme(tempo.y * .05, -.4, .4), 12, dt);
  dreh = daempf(dreh, misch(misch(DREH, .12, vor), -.62, naeher), 5, dt); o.kamera.rotation.set(kippX, dreh, kippZ, 'YXZ');

  /* Shello schaut in die Linse, oder kurz zu dir, wenn du den Zeiger bewegst */
  welt.updateMatrixWorld(true); sh.koerper.getWorldPosition(m0); welt.worldToLocal(mL.copy(m0)); o.kopf.getWorldPosition(z0);
  const zuDir = linseZuDir || zerlegt || (!handy && !zug && jetzt - zeigerZeit < 1600 && Math.abs(zeiger.x) <= 1);
  sh.flug.worldToLocal(a0.copy(zuDir ? a1.set(m0.x + (Math.abs(zeiger.x) <= 1 ? zeiger.x * 3 : 0), m0.y + (Math.abs(zeiger.y) <= 1 ? zeiger.y * 2.4 : 0), m0.z + 7) : z0)).sub(sh.koerper.position);
  const gier = klemme(Math.atan2(a0.x, a0.z), -.85, 1.0), nick = klemme(Math.atan2(a0.y, Math.hypot(a0.x, a0.z)), -.5, .6);
  sh.koerper.rotation.set(daempf(sh.koerper.rotation.x, -nick * .42 - sprung * .05, 6, dt), daempf(sh.koerper.rotation.y, zuDir ? gier * .85 : (gier - .42) * .32 + .42, 5, dt), 0, 'YXZ');
  blick.set(klemme(gier - sh.koerper.rotation.y, -.13, .13), klemme(nick * .3, -.12, .14)); kW.x = daempf(kW.x, blick.x, 12, dt); kW.y = daempf(kW.y, blick.y, 12, dt);
  lidZeit -= dt; if (lidZeit < 0) { lidZeit = 2.2 + Math.random() * 3.2; } lid = lidZeit < .16 ? Math.abs(lidZeit - .08) / .08 : 1;
  const u = sh.haut.uniforms; u.blick.value.copy(kW); u.auge.value = lid; u.froh.value = daempf(u.froh.value, froh, 14, dt); u.mund.value = daempf(u.mund.value, .75 + .25 * froh + (zug && zug.kamera ? .2 : 0), 8, dt);

  /* Gimbal: der Kopf haelt sein Ziel, egal wie du den Griff bewegst */
  const innen = o.innen.children[0]; if (linseZuDir) ziel.copy(k.position); else ziel.copy(m0).addScaledVector(OBEN, .12);
  if (zerlegt) { a2.set(0, 0, 0); } else { a2.copy(innen.worldToLocal(a3.copy(ziel))).sub(a1.set(.005, .1217, .001)); }
  const zp = zerlegt ? .95 : Math.atan2(-a2.x, -a2.z), zn = zerlegt ? 0 : klemme(Math.atan2(a2.y, Math.hypot(a2.x, a2.z)), -.95, .6);
  pan.ist += kurz(zp - pan.ist) * (1 - Math.exp(-(zerlegt ? 4 : 11) * dt)); neig.ist = daempf(neig.ist, zn, zerlegt ? 4 : 11, dt); o.pan.rotation.y = pan.ist; o.neig.rotation.x = neig.ist;
  schirmW = daempf(schirmW, schirmQuer ? Math.PI / 2 : 0, 7, dt); o.schirm.rotation.z = schirmW;
  for (const t of o.teile) t.o.position.copy(t.ruhe).addScaledVector(t.weg, weich(klemme((zeit - t.verz) / 1.1, 0, 1)));
  o.schirm.position.z = -.013 - .0065 * Math.sin(schirmW * 2) * 0;
  blitzRot = Math.max(0, blitzRot - dt * .7); o.led.emissive.setRGB(misch(.02, 1, glatt(blitzRot, 0, .2)), misch(.9, .05, glatt(blitzRot, 0, .2)), misch(.14, .03, glatt(blitzRot, 0, .2)));
  /* Bild der Linse bleibt gerade, auch wenn der Bildschirm sich dreht */
  welt.updateMatrixWorld(true); o.linse.getWorldPosition(a1); a2.set(0, 0, -1).transformDirection(o.kopf.matrixWorld); mt.lookAt(a1, a3.copy(a1).add(a2), OBEN); q0.setFromRotationMatrix(mt); o.linse.parent.getWorldQuaternion(o.linse.quaternion).invert().multiply(q0); o.linse.rotateZ(-schirmW); o.linse.updateMatrixWorld(true);

  /* Arme: Schultern gehen mit dem Koerper mit, aber drehen sich nur halb mit dem Kopf */
  schulter.position.copy(sh.koerper.position); schulter.rotation.set(0, sh.koerper.rotation.y * .35, 0); schulter.updateMatrixWorld(true); sh.beine.forEach((b) => b.updateMatrixWorld(true));
  const inWelt = (p, von) => welt.worldToLocal(von.localToWorld(p));
  inWelt(a0.set(-.64, -.04, .52), schulter); inWelt(b3.copy(GELENK), sh.faust); inWelt(b0.copy(GELENK_RICHTUNG).add(GELENK), sh.faust).sub(b3).normalize(); b0.multiplyScalar(.62).addScaledVector(a1.copy(a0).sub(b3).normalize(), .38).normalize();
  const lang = a0.distanceTo(b3), haenge = klemme(1 - lang / 1.9, 0, .7);
  a1.copy(a0).sub(mL).setY(-.16).normalize(); a1.multiplyScalar(.30 + lang * .16).add(a0); a1.y -= haenge * .12;
  a2.copy(b3).addScaledVector(b0, .26 + lang * .26); a2.y -= haenge * .20; sh.armHalt.setze(a0, a1, a2, b3, mL);
  inWelt(a0.set(.74, .10, .10), schulter); inWelt(b3.set(1.58 - sprung * .08, .62 + ruhe * Math.sin(uhr * 1.9) * .06 + sprung * .10 + froh * .22, .16 + ruhe * Math.sin(uhr * 1.3) * .05), schulter);
  a1.copy(a0).sub(mL).setY(.02).normalize().multiplyScalar(.52).add(a0); a2.copy(b3).addScaledVector(a3.copy(b3).sub(a0).normalize(), -.26); a2.y -= .12 + klemme(tempo.y * .01, -.1, .1); sh.armFrei.setze(a0, a1, a2, b3, mL);
  a3.copy(b3).sub(a2).normalize(); sh.winkHand.position.copy(b3).addScaledVector(a3, .06); a1.set(-.10, 0, 1).addScaledVector(a3, -a3.z).normalize(); a2.crossVectors(a3, a1).normalize(); a1.crossVectors(a2, a3); mt.makeBasis(a2, a3, a1); sh.winkHand.quaternion.setFromRotationMatrix(mt);
  sh.winkHand.rotateZ(ruhe * Math.sin(uhr * 2.3) * .10 + froh * Math.sin(uhr * 14) * .22);
  sh.beine.forEach((b, i) => { b.localToWorld(a1.set(0, .05, .10)); sh.fuss.value[i].set(a1.x, a1.y, a1.z, .30 + sprung * .5); });
  sh.perle.value.set(m0.x, m0.y, m0.z, 1);
}
/* Fuer die Linse schaut er direkt in die Linse, damit man auf dem Bildschirm und auf dem Foto sein Gesicht sieht */
function insBild(l) { sh.koerper.worldToLocal(l.getWorldPosition(a1)); sh.haut.uniforms.blick.value.set(Math.atan2(a1.x, a1.z), Math.atan2(a1.y, Math.hypot(a1.x, a1.z)) * .82); }
function spiegle() { sh.kugel.visible = false; h.setzeLicht(.55); kL.position.copy(m0); kL.update(r, s); sh.kugel.visible = true; }
function filme() { h.setzeLicht(0); insBild(o.linse); r.setRenderTarget(o.ziel); r.render(s, o.linse); r.setRenderTarget(null); sh.haut.uniforms.blick.value.copy(kW); }
/* Jedes Material einmal klein vorzeichnen, mit Luft dazwischen: so verteilt sich die erste Arbeit der Grafikkarte, statt die Seite anzuhalten */
async function waermeAuf() {
  const netze = [], nachStoff = new Map(); s.traverse((m) => { if (m.isMesh && m.visible) { netze.push(m); nachStoff.set(m.material, [...(nachStoff.get(m.material) || []), m]); } });
  const probe = (samples) => new T.WebGLRenderTarget(64, 64, { type: T.HalfFloatType, samples }), proben = [probe(4), probe(0), null];
  const muster = [...nachStoff.values()].map((g) => g[0]), speicher = await bereite(r, s, k, proben[0], muster), schirm = await bereite(r, s, k, null, muster);
  r.setRenderTarget(o.ziel); r.setRenderTarget(wL); r.setRenderTarget(null); k.layers.enable(1); netze.forEach((m) => { m.visible = false; });
  for (const p of proben) { const da = new Set(); if (!p) k.layers.disable(1);
    for (const [stoff, g] of nachStoff) { const q = (p ? speicher : schirm).get(stoff); if (p !== proben[0] && da.has(q)) continue; da.add(q); g.forEach((m) => { m.visible = true; }); r.setRenderTarget(p); r.render(s, k); r.setRenderTarget(null); g.forEach((m) => { m.visible = false; }); await luft(); } }
  netze.forEach((m) => { m.visible = true; }); proben.forEach((p) => p && p.dispose());
}
function zeichne() { const jedes = handy ? 3 : 2; bildNr++; if (bildNr % jedes === 1) spiegle(); if (bildNr % jedes === 0) filme(); r.render(s, k); }
/* Hinweis haengt an der Kamera, bis man sie zum ersten Mal anfasst */
function hinweis() { if (benutzt) return; o.kamera.localToWorld(a1.set(0, 2.42, 0)).project(k); const x = (a1.x * .5 + .5) * B, y = (.5 - a1.y * .5) * HB - OBEN_MEHR; tipp.style.left = tipp.style.top = '0'; tipp.style.transform = `translate(${klemme(x, 78, B - 78).toFixed(1)}px,${Math.max(14, y - 40).toFixed(1)}px) translateX(-50%)`; tipp.classList.add('da'); }
/* Nur rechnen, wenn man es sieht. Wird es zu langsam, sinkt zuerst die Schaerfe. */
let sichtbar = false, an = false, summe = 0, anzahl = 0;
const bild = (t) => {
  const roh = (t - tAlt) / 1000, dt = klemme(roh, .001, .05); tAlt = t; rechne(dt, performance.now()); zeichne(); hinweis();
  if (roh < .25) { summe += roh; if (++anzahl === 90) { if (summe / anzahl > .024 && guete < FEIN.length - 1) { guete++; groesse(); } summe = anzahl = 0; } }
};
const schalte = () => { const soll = sichtbar && !document.hidden; if (soll === an) return; an = soll; tAlt = performance.now(); summe = anzahl = 0; r.setAnimationLoop(an ? bild : null); };
for (let i = 0; i < 70; i++) rechne(.033, performance.now()); uhr = 0; rechne(0, performance.now()); await waermeAuf(); spiegle(); await luft(); filme(); await luft(); r.render(s, k); hinweis(); halter.classList.add('ist-bereit');
new IntersectionObserver((es) => { sichtbar = es[es.length - 1].isIntersecting; schalte(); }, { rootMargin: '80px' }).observe(halter); document.addEventListener('visibilitychange', schalte);
return { r, s, k, o, sh, tat, welt, dreheAuf: (w) => { drehZiel = w; }, zustand: () => ({ zerlegt, schirmQuer, linseZuDir, trick, guete, an, hand: hand.toArray() }) };
}
