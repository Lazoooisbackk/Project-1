// Radaufhängung vorne (rechte Seite) mit Antriebswelle, Radlager, Bremse, Federbein und Koppelstange.
// Einheit: 1 = 10 cm. Radachse = X (nach außen), oben = Y, vorn = Z.
import * as THREE from 'three';
import { drehkoerperX, zylinderX, zylinderY, ringX, stab, rohr, balg, kantig, sektor, netz, gruppe } from './bausteine.js';

const GRAD = Math.PI / 180;
const J = new THREE.Vector3(-0.75, 0, 0); // Mitte des äußeren Gleichlaufgelenks, liegt auf der Lenkachse
const INNEN = new THREE.Vector3(-6.2, 0, 0); // Mitte des inneren Gelenks
const SATTEL_WINKEL = 150 * GRAD;
const polar = (r, a, x) => new THREE.Vector3(x, r * Math.sin(a), r * Math.cos(a));

// Stab, der jedes Bild zwischen zwei Punkten neu ausgerichtet wird
function beweglicherStab(mat, r) {
  const g = new THREE.CylinderGeometry(r, r, 1, 18);
  g.translate(0, 0.5, 0);
  const m = netz(g, mat);
  const oben = new THREE.Vector3(0, 1, 0);
  const d = new THREE.Vector3();
  m.userData.setze = (a, b) => {
    d.subVectors(b, a);
    const l = d.length() || 1e-6;
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(oben, d.divideScalar(l));
    m.scale.set(1, l, 1);
  };
  return m;
}

function wendel(r, hoehe, windungen, draht) {
  class Helix extends THREE.Curve {
    getPoint(t, ziel = new THREE.Vector3()) {
      const a = t * windungen * Math.PI * 2;
      // Enden flach geschliffen: dort steigt die Windung kaum
      const s = t < 0.06 ? t * 0.35 : t > 0.94 ? 1 - (1 - t) * 0.35 : 0.021 + (t - 0.06) * (0.958 / 0.88);
      return ziel.set(r * Math.cos(a), s * hoehe, r * Math.sin(a));
    }
  }
  return new THREE.TubeGeometry(new Helix(), Math.round(windungen * 48), draht, 10, false);
}

export function baueRadseite(m, teil) {
  const wurzel = gruppe('radseite');
  const hervor = new Set();
  const akz = (mesh, ja) => { if (ja) { mesh.material = m.akzent; hervor.add(mesh); } return mesh; };
  const istGelenk = teil === 'gleichlaufgelenk', istLager = teil === 'radlager';
  const istBelag = teil === 'bremsbelag', istScheibe = teil === 'bremsscheibe', istKoppel = teil === 'koppelstange';

  // ---------------- gelenkter Teil ----------------
  const lenkung = gruppe('lenkung');
  lenkung.position.copy(J);
  const innen = gruppe('lenkungInnen');
  innen.position.copy(J).negate();
  lenkung.add(innen);
  wurzel.add(lenkung);

  // Achsschenkel
  const achsschenkel = gruppe('achsschenkel');
  achsschenkel.add(
    netz(drehkoerperX(kantig([[0.43, -0.22], [0.69, -0.22], [0.73, -0.17], [0.73, 0.11], [0.68, 0.15], [0.43, 0.15], [0.43, -0.22]])), m.guss),
    netz(stab(new THREE.Vector3(-0.08, 0.5, 0), new THREE.Vector3(-0.75, 1.98, 0), 0.17), m.guss),
    netz(stab(new THREE.Vector3(-0.08, -0.5, 0), new THREE.Vector3(-0.75, -1.12, 0), 0.17), m.guss),
    netz(stab(new THREE.Vector3(-0.08, -0.2, -0.55), new THREE.Vector3(-0.5, -0.3, -1.45), 0.12), m.guss),
    netz(stab(new THREE.Vector3(-0.04, 0.55, -0.4), new THREE.Vector3(-0.02, 0.82, -1.05), 0.1), m.guss),
    netz(stab(new THREE.Vector3(-0.04, -0.1, -0.68), new THREE.Vector3(-0.02, 0.05, -1.25), 0.1), m.guss),
  );
  const klemme = netz(zylinderY(0.37, 1.9, 2.62), m.guss);
  klemme.position.x = -0.75;
  achsschenkel.add(klemme);
  const kugelUnten = netz(new THREE.SphereGeometry(0.17, 24, 16), m.dunkel);
  kugelUnten.position.set(-0.75, -1.2, 0);
  achsschenkel.add(kugelUnten);
  const staubblech = netz(drehkoerperX([[0.72, 0.1], [1.0, 0.11], [1.3, 0.13], [1.33, 0.17], [1.3, 0.18], [1.0, 0.14], [0.72, 0.13]], 72), m.dunkel);
  innen.add(achsschenkel, staubblech);

  // Radlager: Außenring im Achsschenkel, Innenring und Kugeln drehen mit
  const lager = gruppe('lager');
  const lagerAussen = akz(netz(ringX(0.36, 0.43, -0.2, 0.14), m.stahl), istLager);
  lager.add(lagerAussen);
  innen.add(lager);

  // Nabe mit Bremsscheibe: dreht sich
  const nabe = gruppe('nabe');
  const lagerInnen = akz(netz(ringX(0.19, 0.27, -0.2, 0.14), m.stahl), istLager);
  const lagerKugeln = gruppe('lagerKugeln');
  const kugelGeo = new THREE.SphereGeometry(0.048, 16, 12);
  for (const x of [-0.1, 0.05]) {
    for (let i = 0; i < 14; i++) {
      const k = akz(netz(kugelGeo, m.stahlHell), istLager);
      k.position.copy(polar(0.315, (i / 14) * Math.PI * 2 + (x > 0 ? 0.22 : 0), x));
      lagerKugeln.add(k);
    }
  }
  const lagerTeile = gruppe('lagerDreh', lagerInnen, lagerKugeln);
  nabe.add(lagerTeile);
  nabe.add(
    netz(zylinderX(0.19, -0.2, 0.62, 40), m.stahl),
    netz(drehkoerperX(kantig([[0.0001, 0.6], [0.6, 0.6], [0.64, 0.63], [0.64, 0.74], [0.0001, 0.74]])), m.stahl),
    netz(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 6).rotateZ(-Math.PI / 2).translate(0.87, 0, 0), m.stahlHell),
  );
  const bolzenGeo = drehkoerperX(kantig([[0.0001, 0.74], [0.055, 0.74], [0.055, 1.08], [0.035, 1.16], [0.0001, 1.16]]), 20);
  for (let i = 0; i < 5; i++) {
    const b = netz(bolzenGeo, m.stahlHell);
    b.position.copy(polar(0.47, (i / 5) * Math.PI * 2 + 0.3, 0));
    nabe.add(b);
  }

  const scheibe = gruppe('scheibe');
  const scheibenMat = istScheibe ? m.akzent : m.scheibe;
  const plattenInnen = netz(ringX(0.86, 1.45, 0.24, 0.32), scheibenMat);
  const plattenAussen = netz(ringX(0.86, 1.45, 0.43, 0.51), scheibenMat);
  akz(plattenInnen, istScheibe); akz(plattenAussen, istScheibe);
  scheibe.add(plattenInnen, plattenAussen,
    netz(ringX(0.72, 0.8, 0.45, 0.8), m.scheibe),
    netz(ringX(0.2, 0.8, 0.74, 0.8), m.scheibe),
    netz(ringX(0.76, 0.9, 0.42, 0.51), m.scheibe));
  const rippen = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.5, 0.035), scheibenMat, 36);
  rippen.castShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    dummy.position.copy(polar(1.16, a, 0.375));
    dummy.rotation.set(-a + Math.PI / 2, 0, 0);
    dummy.updateMatrix();
    rippen.setMatrixAt(i, dummy.matrix);
  }
  akz(rippen, istScheibe);
  scheibe.add(rippen);
  if (istScheibe) {
    // Riefen auf der Reibfläche und ein Grat am Rand
    for (const r of [0.98, 1.08, 1.17, 1.29, 1.37]) {
      const riefe = netz(new THREE.TorusGeometry(r, 0.006, 6, 120).rotateY(Math.PI / 2).translate(0.512, 0, 0), m.dunkel);
      scheibe.add(riefe);
    }
    scheibe.add(netz(ringX(1.43, 1.47, 0.5, 0.53), m.scheibe));
  }
  nabe.add(scheibe);
  innen.add(nabe);

  // Glocke des äußeren Gleichlaufgelenks: dreht mit der Nabe
  const glocke = gruppe('glocke');
  const glockeNetz = akz(netz(drehkoerperX(kantig([[0.0001, -0.58], [0.34, -0.6], [0.38, -0.66], [0.38, -1.02], [0.5, -1.02], [0.53, -0.96], [0.53, -0.78], [0.5, -0.6], [0.4, -0.48], [0.26, -0.42], [0.2, -0.4], [0.2, -0.2], [0.0001, -0.2]]), 72), m.stahl), istGelenk);
  glocke.add(glockeNetz);
  innen.add(glocke);

  // Bremssattel mit Belägen: gelenkt, dreht nicht
  const sattel = gruppe('sattel');
  const sattelGehaeuse = gruppe('sattelGehaeuse',
    netz(sektor(0.95, 1.66, SATTEL_WINKEL, 62 * GRAD, -0.16, 0.16, 0.03), m.gussHell),
    netz(sektor(0.98, 1.66, SATTEL_WINKEL, 54 * GRAD, 0.58, 0.72, 0.03), m.gussHell),
    netz(sektor(1.49, 1.66, SATTEL_WINKEL, 54 * GRAD, 0.16, 0.58, 0.02), m.gussHell));
  const kolben = netz(zylinderX(0.22, 0.1, 0.17, 32), m.stahlHell);
  kolben.position.copy(polar(1.18, SATTEL_WINKEL, 0));
  sattelGehaeuse.add(kolben);
  const abnutzung = istScheibe ? 0.01 : istBelag ? 0.016 : 0.034;
  const belagInnen = gruppe('belagInnen',
    netz(sektor(0.9, 1.45, SATTEL_WINKEL, 54 * GRAD, 0.17, 0.205, 0.008), m.stahl),
    akz(netz(sektor(0.93, 1.42, SATTEL_WINKEL, 48 * GRAD, 0.205, 0.205 + abnutzung, 0.004), m.belag), istBelag));
  const belagAussen = gruppe('belagAussen',
    akz(netz(sektor(0.93, 1.42, SATTEL_WINKEL, 48 * GRAD, 0.545 - abnutzung, 0.545, 0.004), m.belag), istBelag),
    netz(sektor(0.9, 1.45, SATTEL_WINKEL, 54 * GRAD, 0.545, 0.58, 0.008), m.stahl));
  if (istBelag) {
    // Verschleißanzeiger: Blechzunge am inneren Belag, kurz vor der Scheibe
    const zunge = akz(netz(new THREE.BoxGeometry(0.035, 0.16, 0.05), m.stahlHell), true);
    zunge.position.copy(polar(1.43, SATTEL_WINKEL + 22 * GRAD, 0.215));
    zunge.rotation.x = -(SATTEL_WINKEL + 22 * GRAD) + Math.PI / 2;
    belagInnen.add(zunge);
  }
  if (istScheibe) {
    // Belag bis aufs Blech: Trägerplatten in Akzentfarbe, sie schleifen auf der Scheibe
    akz(belagInnen.children[0], true);
    akz(belagAussen.children[1], true);
  }
  sattel.add(sattelGehaeuse, belagInnen, belagAussen);
  innen.add(sattel);

  // Anker für das Schild „Vermutlich hier“
  const anker = new THREE.Object3D();
  innen.add(anker);

  // ---------------- Antriebswelle (nicht gelenkt) ----------------
  const wellenSystem = gruppe('wellenSystem');
  wellenSystem.position.copy(INNEN);
  const wellenInnen = gruppe('wellenInnen');
  wellenInnen.position.copy(INNEN).negate();
  wellenSystem.add(wellenInnen);
  wurzel.add(wellenSystem);

  const welle = gruppe('welle');
  const welleKurz = netz(zylinderX(0.15, -1.75, -0.7, 32), m.stahl);
  const welleLang = gruppe('welleLang',
    netz(zylinderX(0.15, -5.0, -1.75, 32), m.stahl),
    netz(drehkoerperX(kantig([[0.15, -3.62], [0.25, -3.58], [0.25, -3.22], [0.15, -3.18]]), 40), m.gummi));
  const innenstern = akz(netz(drehkoerperX(kantig([[0.0001, -0.9], [0.2, -0.9], [0.27, -0.83], [0.27, -0.67], [0.2, -0.6], [0.0001, -0.6]]), 48), m.stahlHell), istGelenk);
  const welleStab = gruppe('welleStab', welleKurz, innenstern, welleLang);
  const innenBalg = gruppe('innenBalg', netz(balg(0.56, 0.17, -5.86, -4.86, 6), m.gummi));
  const innenGelenk = gruppe('innenGelenk',
    netz(drehkoerperX(kantig([[0.0001, -6.62], [0.42, -6.62], [0.44, -6.5], [0.62, -6.42], [0.65, -6.2], [0.62, -5.9], [0.56, -5.84], [0.0001, -5.84]]), 64), m.stahl),
    netz(zylinderX(0.23, -7.1, -6.6, 32), m.stahl));
  welle.add(welleStab, innenBalg, innenGelenk);
  wellenInnen.add(welle);

  // Käfig mit sechs Kugeln: liegt immer in der Winkelhalbierenden zwischen Glocke und Welle
  const kaefig = gruppe('kaefig');
  kaefig.position.copy(J);
  const kaefigDreh = gruppe('kaefigDreh');
  kaefig.add(kaefigDreh);
  const kaefigMat = istGelenk ? m.akzent : m.stahlHell;
  for (let i = 0; i < 6; i++) kaefigDreh.add(akz(netz(sektor(0.305, 0.36, (i * 60 + 30) * GRAD, 30 * GRAD, -0.12, 0.12, 0.008), kaefigMat), istGelenk));
  kaefigDreh.add(akz(netz(ringX(0.305, 0.36, -0.13, -0.1), kaefigMat), istGelenk), akz(netz(ringX(0.305, 0.36, 0.1, 0.13), kaefigMat), istGelenk));
  const gelenkKugelGeo = new THREE.SphereGeometry(0.085, 24, 16);
  for (let i = 0; i < 6; i++) {
    const k = netz(gelenkKugelGeo, m.stahlHell);
    k.position.copy(polar(0.335, i * 60 * GRAD, 0));
    kaefigDreh.add(k);
  }
  wellenInnen.add(kaefig);

  // Äußere Manschette: wird beim Lenken gebogen (Eckpunkte werden jedes Bild verschoben)
  const manschetteGeo = balg(0.5, 0.17, -0.98, -1.95, 5);
  const manschette = netz(manschetteGeo, m.gummi, 'manschette');
  const mPos = manschetteGeo.attributes.position, mNorm = manschetteGeo.attributes.normal;
  const mPos0 = mPos.array.slice(), mNorm0 = mNorm.array.slice();
  const manschetteGruppe = gruppe('manschetteGruppe', manschette);
  wellenInnen.add(manschetteGruppe);
  let manschetteWinkel = null;
  function biegeManschette(winkel) {
    if (manschetteWinkel !== null && Math.abs(winkel - manschetteWinkel) < 0.002) return;
    manschetteWinkel = winkel;
    const p = mPos.array, n = mNorm.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = mPos0[i], z = mPos0[i + 2];
      const u = Math.min(1, Math.max(0, (-0.98 - x) / 0.97));
      const a = winkel * (1 - u * u * (3 - 2 * u));
      const c = Math.cos(a), s = Math.sin(a);
      const dx = x - J.x;
      p[i] = J.x + dx * c + z * s;
      p[i + 2] = -dx * s + z * c;
      const nx = mNorm0[i], nz = mNorm0[i + 2];
      n[i] = nx * c + nz * s;
      n[i + 2] = -nx * s + nz * c;
    }
    mPos.needsUpdate = true;
    mNorm.needsUpdate = true;
    manschetteGeo.computeBoundingSphere();
  }
  biegeManschette(0);

  // ---------------- Querlenker und Spurstange ----------------
  const querlenker = gruppe('querlenker');
  const lenkerDreh = new THREE.Vector3(-3.6, -1.25, 0);
  querlenker.position.copy(lenkerDreh);
  const lenkerInnen = gruppe('lenkerInnen',
    netz(stab(new THREE.Vector3(-0.75, -1.2, 0), new THREE.Vector3(-3.7, -1.25, 0.75), 0.13), m.dunkel),
    netz(stab(new THREE.Vector3(-0.75, -1.2, 0), new THREE.Vector3(-3.35, -1.25, -1.05), 0.15), m.dunkel),
    netz(zylinderX(0.22, -4.0, -3.45, 28).translate(0, -1.25, 0.75), m.gummi),
    netz(zylinderX(0.25, -3.65, -3.1, 28).translate(0, -1.25, -1.05), m.gummi));
  lenkerInnen.position.copy(lenkerDreh).negate();
  querlenker.add(lenkerInnen);
  wurzel.add(querlenker);

  const spurAussen = new THREE.Vector3(-0.5, -0.3, -1.45);
  const spurInnenPunkt = new THREE.Vector3(-4.3, -0.32, -1.45);
  const spurstange = beweglicherStab(m.stahl, 0.07);
  const spurKopf = netz(new THREE.SphereGeometry(0.13, 20, 14), m.dunkel);
  const lenkgetriebe = gruppe('lenkgetriebe',
    netz(balg(0.22, 0.09, -4.75, -4.25, 5).translate(0, -0.32, -1.45), m.gummi),
    netz(zylinderX(0.2, -7.2, -4.75, 28).translate(0, -0.32, -1.45), m.dunkel));
  wurzel.add(spurstange, spurKopf, lenkgetriebe);

  // ---------------- Federbein ----------------
  const federbeinUnten = gruppe('federbeinUnten',
    netz(zylinderY(0.3, 2.0, 4.15).translate(-0.75, 0, 0), m.dunkel),
    netz(zylinderY(0.76, 3.28, 3.34, 56).translate(-0.75, 0, 0), m.dunkel));
  const halter = netz(new THREE.BoxGeometry(0.22, 0.2, 0.2).translate(-0.86, 3.0, -0.36), m.dunkel);
  federbeinUnten.add(halter);
  const federGeo = wendel(0.62, 2.18, 5.5, 0.085);
  const feder = netz(federGeo, m.feder, 'feder');
  const federGruppe = gruppe('federGruppe', feder);
  federGruppe.position.set(-0.75, 3.34, 0);
  const federbeinOben = gruppe('federbeinOben',
    netz(zylinderY(0.1, 4.1, 5.95).translate(-0.75, 0, 0), m.stahlHell),
    netz(zylinderY(0.78, 5.52, 5.6, 56).translate(-0.75, 0, 0), m.dunkel),
    netz(zylinderY(0.46, 5.6, 5.9, 40).translate(-0.75, 0, 0), m.gummi),
    netz(zylinderY(0.6, 5.9, 5.96, 40).translate(-0.75, 0, 0), m.dunkel));
  wurzel.add(federbeinUnten, federGruppe, federbeinOben);

  // ---------------- Stabilisator und Koppelstange ----------------
  const stabiAchse = new THREE.Vector3(0, 1.0, -1.1);
  const stabilisator = gruppe('stabilisator');
  stabilisator.position.copy(stabiAchse);
  const stabiEndeLokal = new THREE.Vector3(-1.15, 1.2, -0.62);
  const stabiInnen = gruppe('stabiInnen',
    netz(rohr([stabiEndeLokal, new THREE.Vector3(-1.7, 1.12, -0.78), new THREE.Vector3(-2.6, 1.02, -1.05), new THREE.Vector3(-3.6, 1.0, -1.12), new THREE.Vector3(-7.2, 1.0, -1.12)], 0.11, 120, 18), m.feder),
    netz(zylinderX(0.24, -4.6, -4.1, 28).translate(0, 1.0, -1.12), m.gummi));
  stabiInnen.position.copy(stabiAchse).negate();
  stabilisator.add(stabiInnen);
  wurzel.add(stabilisator);

  const koppel = gruppe('koppelstange');
  const koppelMat = istKoppel ? m.akzent : m.stahl;
  const koppelStab = akz(beweglicherStab(koppelMat, 0.06), istKoppel);
  const kugelkopf = () => {
    const g = gruppe('kugelkopf',
      akz(netz(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 28, 1, true), istKoppel ? m.akzent : m.dunkel), istKoppel),
      netz(new THREE.SphereGeometry(0.105, 24, 16), m.stahlHell),
      netz(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 28).translate(0, 0.13, 0), istKoppel ? m.akzent : m.dunkel),
      netz(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 28).translate(0, -0.13, 0), istKoppel ? m.akzent : m.dunkel));
    g.rotation.z = Math.PI / 2;
    const huelle = gruppe('kugelkopfHuelle', g);
    return huelle;
  };
  const kopfOben = kugelkopf(), kopfUnten = kugelkopf();
  for (const k of [kopfOben, kopfUnten]) k.traverse((o) => { if (o.isMesh && istKoppel && o.material === m.akzent) hervor.add(o); });
  koppel.add(koppelStab, kopfOben, kopfUnten);
  wurzel.add(koppel);

  // ---------------- Zerlegen ----------------
  const zerlegen = [
    [nabe, new THREE.Vector3(1.15, 0, 0)],
    [lager, new THREE.Vector3(0.55, 0, 0)],
    [sattel, new THREE.Vector3(0.6, 0.35, -0.2)],
    [belagAussen, new THREE.Vector3(0.3, 0, 0)],
    [belagInnen, new THREE.Vector3(-0.2, 0, 0)],
    [glocke, new THREE.Vector3(-0.3, 0, 0)],
    [kaefig, new THREE.Vector3(-0.85, 0, 0)],
    [welleStab, new THREE.Vector3(-1.3, 0, 0)],
    [manschetteGruppe, new THREE.Vector3(-1.05, 0, 0)],
    [innenBalg, new THREE.Vector3(-1.75, 0, 0)],
    [innenGelenk, new THREE.Vector3(-2.2, 0, 0)],
    [federbeinOben, new THREE.Vector3(0, 1.1, 0)],
    [federGruppe, new THREE.Vector3(0, 0.55, 0)],
    [querlenker, new THREE.Vector3(0, -0.6, 0)],
    [stabilisator, new THREE.Vector3(-0.3, -0.35, -0.9)],
  ].map(([o, v]) => ({ o, basis: o.position.clone(), v }));
  const koppelVersatz = new THREE.Vector3(0.1, 0, -0.5);
  let zerlegt = 0;
  function explodiere(f) {
    zerlegt = f;
    for (const z of zerlegen) z.o.position.copy(z.basis).addScaledVector(z.v, f);
    // Lager-Innenring und Kugeln bleiben beim Lager, nicht bei der Nabe
    lagerTeile.position.set(-0.6 * f, 0, 0);
  }

  // ---------------- Bewegung ----------------
  const zustand = { lenkwinkel: 0, drehung: 0, federweg: 0, bremsen: 0 };
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const halterPunkt = new THREE.Vector3(-0.92, 3.0, -0.46);

  function setze({ lenkwinkel = 0, drehung = 0, federweg = 0, bremsen = 0 }) {
    Object.assign(zustand, { lenkwinkel, drehung, federweg, bremsen });
    lenkung.rotation.y = lenkwinkel;
    lenkung.position.set(J.x, federweg, 0);
    nabe.rotation.x = drehung;
    glocke.rotation.x = drehung;
    lagerKugeln.rotation.x = -drehung * 0.6;
    welle.rotation.x = drehung;
    const neigung = Math.atan2(federweg, J.x - INNEN.x);
    wellenSystem.rotation.z = neigung;
    kaefig.rotation.y = lenkwinkel / 2;
    kaefigDreh.rotation.x = drehung;
    biegeManschette(lenkwinkel);
    querlenker.rotation.z = Math.atan2(federweg, J.x - lenkerDreh.x);
    federbeinUnten.position.y = federweg;
    const unten = 3.34 + federweg, oben = 5.52;
    federGruppe.position.y = unten + (zerlegt ? 0.55 * zerlegt : 0);
    feder.scale.y = (oben - unten) / (oben - 3.34);
    stabilisator.rotation.x = -1.1 * federweg;
    belagInnen.position.x = (zerlegt ? -0.2 * zerlegt : 0) + bremsen * 0.03;
    belagAussen.position.x = (zerlegt ? 0.3 * zerlegt : 0) - bremsen * 0.03;

    wurzel.updateMatrixWorld(true);
    // Spurstange: vom Lenkhebel (dreht mit) zum Lenkgetriebe
    innen.localToWorld(tmpA.copy(spurAussen));
    spurstange.userData.setze(tmpA, spurInnenPunkt);
    spurKopf.position.copy(tmpA);
    // Koppelstange: vom Halter am Federbein zum Ende des Stabilisators
    federbeinUnten.localToWorld(tmpA.copy(halterPunkt));
    stabiInnen.localToWorld(tmpB.copy(stabiEndeLokal));
    tmpA.addScaledVector(koppelVersatz, zerlegt);
    tmpB.addScaledVector(koppelVersatz, zerlegt);
    koppelStab.userData.setze(tmpB, tmpA);
    kopfOben.position.copy(tmpA);
    kopfUnten.position.copy(tmpB);
  }

  // Leuchtpunkt und Anker je Bauteil
  const leuchtPunkt = new THREE.Vector3();
  const ankerLokal = {
    gleichlaufgelenk: new THREE.Vector3(-0.62, 0.5, 0.18),
    radlager: new THREE.Vector3(0.08, 0.68, 0.32),
    bremsbelag: polar(1.47, SATTEL_WINKEL + 26 * GRAD, 0.38),
    bremsscheibe: polar(1.45, 70 * GRAD, 0.5),
  }[teil];
  if (ankerLokal) anker.position.copy(ankerLokal);

  function leuchtpunkt(ziel = leuchtPunkt) {
    if (teil === 'gleichlaufgelenk') return kaefig.getWorldPosition(ziel);
    if (teil === 'radlager') return lager.localToWorld(ziel.set(0, 0, 0));
    if (teil === 'bremsbelag' || teil === 'bremsscheibe') return sattel.localToWorld(ziel.copy(polar(1.18, SATTEL_WINKEL, 0.38)));
    return ziel.copy(kopfOben.position);
  }
  function ankerpunkt(ziel) {
    if (teil === 'koppelstange') return ziel.copy(kopfOben.position).lerp(kopfUnten.position, 0.35);
    return anker.getWorldPosition(ziel);
  }

  // Was in „Nur Bauteil“ sichtbar bleibt und aufgeschnitten wird
  const bauteil = {
    gleichlaufgelenk: { zeigen: [glocke, kaefig, innenstern, welleKurz], schnitt: [glockeNetz] },
    radlager: { zeigen: [lagerAussen, lagerInnen, lagerKugeln], schnitt: [lagerAussen, lagerInnen, ...lagerKugeln.children] },
    bremsbelag: { zeigen: [belagInnen, belagAussen], schnitt: [] },
    bremsscheibe: { zeigen: [scheibe, belagInnen, belagAussen], schnitt: [] },
    koppelstange: { zeigen: [koppel], schnitt: [...kopfOben.children[0].children.slice(0, 1), ...kopfUnten.children[0].children.slice(0, 1)] },
  }[teil];

  const abdeckung = {
    gleichlaufgelenk: [manschetteGruppe],
    radlager: [achsschenkel, staubblech, sattel, scheibe],
    bremsbelag: [sattelGehaeuse],
    bremsscheibe: [sattelGehaeuse],
    koppelstange: [federGruppe],
  }[teil];

  // Kamera: Ziel, Blickrichtung (vom Ziel zur Kamera) und Abstand
  const kamera = {
    gleichlaufgelenk: { ziel: new THREE.Vector3(-2.4, 0.8, 0), richtung: new THREE.Vector3(0.55, 0.5, 1), abstand: 14.5 },
    radlager: { ziel: new THREE.Vector3(-0.8, 0.5, 0), richtung: new THREE.Vector3(0.9, 0.45, 1), abstand: 10.5 },
    bremsbelag: { ziel: new THREE.Vector3(-0.4, 0.4, -0.2), richtung: new THREE.Vector3(1, 0.5, 0.35), abstand: 10.5 },
    bremsscheibe: { ziel: new THREE.Vector3(-0.4, 0.3, -0.1), richtung: new THREE.Vector3(1, 0.45, 0.6), abstand: 10.5 },
    koppelstange: { ziel: new THREE.Vector3(-1.4, 1.9, -0.4), richtung: new THREE.Vector3(0.45, 0.35, -1), abstand: 13.5 },
  }[teil];

  // Ablauf der Bewegung im Modus „Bewegung“
  let t = 0;
  function animiere(dt, { bewegt }) {
    if (bewegt) t += dt;
    const lenk = istGelenk ? 30 * GRAD * Math.sin((t * Math.PI * 2) / 6) : 0;
    const feder = istKoppel ? 0.24 * Math.sin(t * Math.PI * 2 * 0.55) + 0.07 * Math.sin(t * Math.PI * 2 * 1.7) : 0;
    const bremsPhase = (t % 3) / 3;
    const bremsen = istBelag || istScheibe ? (bremsPhase < 0.5 ? Math.sin(bremsPhase * 2 * Math.PI) : 0) : 0;
    setze({ lenkwinkel: lenk, drehung: t * Math.PI * 2 * (istKoppel ? 0.25 : 0.55), federweg: feder, bremsen: Math.max(0, bremsen) });
    if (istGelenk) return { label: 'Lenkeinschlag', wert: `${Math.round(Math.abs(lenk) / GRAD)}°`, drehung: -lenk };
    if (istKoppel) return { label: 'Federweg', wert: `${Math.round(feder * 100)} mm`.replace('-', '−'), drehung: 0 };
    return null;
  }

  setze({});
  return { wurzel, hervor: [...hervor], explodiere, animiere, leuchtpunkt, ankerpunkt, bauteil, abdeckung, kamera };
}
