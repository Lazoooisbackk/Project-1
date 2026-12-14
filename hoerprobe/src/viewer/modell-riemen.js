// Riementrieb vorne am Motor: Kurbelwelle, Klimakompressor, Wasserpumpe, Umlenkrolle, Lichtmaschine, Spannrolle.
// Ansicht von vorn, Riemenebene = XY, Einheit 1 = 10 cm.
import * as THREE from 'three';
import { netz, gruppe } from './bausteine.js';

const DICKE = 0.075;
const BREITE = 0.34;

// Riemenscheiben in Laufrichtung (gegen den Uhrzeigersinn). seite +1: Rippenseite liegt an, −1: Rücken liegt an.
const SCHEIBEN = [
  { name: 'kurbel', x: 0, y: -2.2, r: 0.85, seite: 1, rippen: true },
  { name: 'spann', x: 0.42, y: 0.02, r: 0.36, seite: -1, rippen: false },
  { name: 'licht', x: 1.85, y: 2.15, r: 0.33, seite: 1, rippen: true },
  { name: 'umlenk', x: 0.1, y: 1.28, r: 0.34, seite: -1, rippen: false },
  { name: 'pumpe', x: -1.6, y: 1.45, r: 0.55, seite: 1, rippen: true },
  { name: 'klima', x: -2.45, y: -1.0, r: 0.62, seite: 1, rippen: true },
];

// Weg des Riemens (Innenseite): Tangenten zwischen den Scheiben und Bögen darum
export function riemenWeg(scheiben = SCHEIBEN, schritt = 0.04) {
  const R = (s) => s.seite * (s.seite > 0 ? s.r : s.r + DICKE);
  const tang = scheiben.map((a, i) => {
    const b = scheiben[(i + 1) % scheiben.length];
    const dx = b.x - a.x, dy = b.y - a.y;
    const L = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx) - Math.acos((R(a) - R(b)) / L);
    const n = [Math.cos(phi), Math.sin(phi)];
    return { von: [a.x + R(a) * n[0], a.y + R(a) * n[1]], nach: [b.x + R(b) * n[0], b.y + R(b) * n[1]] };
  });
  const punkte = [];
  scheiben.forEach((s, i) => {
    const ein = tang[(i - 1 + scheiben.length) % scheiben.length].nach;
    const aus = tang[i].von;
    const rr = Math.abs(R(s));
    let a0 = Math.atan2(ein[1] - s.y, ein[0] - s.x);
    let a1 = Math.atan2(aus[1] - s.y, aus[0] - s.x);
    if (s.seite > 0) { while (a1 < a0) a1 += Math.PI * 2; } else { while (a1 > a0) a1 -= Math.PI * 2; }
    const n = Math.max(2, Math.ceil((Math.abs(a1 - a0) * rr) / schritt));
    for (let k = 0; k <= n; k++) {
      const a = a0 + ((a1 - a0) * k) / n;
      punkte.push(new THREE.Vector2(s.x + rr * Math.cos(a), s.y + rr * Math.sin(a)));
    }
    const ziel = tang[i].nach;
    const l = Math.hypot(ziel[0] - aus[0], ziel[1] - aus[1]);
    const m = Math.max(1, Math.ceil(l / schritt));
    for (let k = 1; k < m; k++) punkte.push(new THREE.Vector2(aus[0] + ((ziel[0] - aus[0]) * k) / m, aus[1] + ((ziel[1] - aus[1]) * k) / m));
  });
  return punkte;
}

function streifenTextur(farbe, risse) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = farbe; g.fillRect(0, 0, c.width, c.height);
  if (risse) {
    // Rippen längs, dazu feine Querrisse
    g.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 0; i < 6; i++) g.fillRect(0, 5 + i * 10, c.width, 3);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2;
    for (let x = 14; x < c.width; x += 23 + ((x * 7) % 17)) { g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 3, 30 + ((x * 13) % 26)); g.stroke(); }
  } else {
    g.fillStyle = 'rgba(255,255,255,.55)';
    for (let x = 0; x < c.width; x += 128) { g.fillRect(x + 20, 26, 46, 4); g.fillRect(x + 76, 26, 10, 4); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function riemenNetz(punkte, matInnen, matAussen, matKante) {
  const n = punkte.length;
  const laengen = [0];
  for (let i = 1; i <= n; i++) laengen.push(laengen[i - 1] + punkte[i % n].distanceTo(punkte[i - 1]));
  const gesamt = laengen[n];
  const flaeche = (versatz, z0, z1, normalArt) => {
    const pos = [], nor = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const p = punkte[i % n], v = punkte[(i - 1 + n) % n], w = punkte[(i + 1) % n];
      const t = new THREE.Vector2().subVectors(w, v).normalize();
      const rechts = new THREE.Vector2(t.y, -t.x);
      const o0 = versatz[0], o1 = versatz[1];
      const a = new THREE.Vector2().copy(p).addScaledVector(rechts, o0);
      const b = new THREE.Vector2().copy(p).addScaledVector(rechts, o1);
      pos.push(a.x, a.y, z0, b.x, b.y, z1);
      const u = laengen[i] / gesamt;
      uv.push(u, 0, u, 1);
      let nr;
      if (normalArt === 'innen') nr = [-rechts.x, -rechts.y, 0];
      else if (normalArt === 'aussen') nr = [rechts.x, rechts.y, 0];
      else nr = [0, 0, normalArt === 'vorn' ? 1 : -1];
      nor.push(...nr, ...nr);
      if (i < n) {
        const k = i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };
  const h = BREITE / 2;
  const innen = netz(flaeche([0, 0], h, -h, 'innen'), matInnen);
  const aussen = netz(flaeche([DICKE, DICKE], -h, h, 'aussen'), matAussen);
  const vorn = netz(flaeche([0, DICKE], h, h, 'vorn'), matKante);
  const hinten = netz(flaeche([DICKE, 0], -h, -h, 'hinten'), matKante);
  for (const m of [innen, aussen, vorn, hinten]) m.material.side = THREE.DoubleSide;
  return { meshes: [innen, aussen, vorn, hinten], gesamt };
}

function scheibe(s, m) {
  const g = gruppe('scheibe-' + s.name);
  g.position.set(s.x, s.y, 0);
  const dreh = gruppe('dreh');
  g.add(dreh);
  const zylZ = (r, z0, z1, seg = 64) => new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);
  const rand = 0.05;
  dreh.add(netz(zylZ(s.r, -BREITE / 2 - 0.02, BREITE / 2 + 0.02), s.rippen ? m.stahl : m.stahlHell));
  dreh.add(netz(zylZ(s.r + rand, BREITE / 2 + 0.02, BREITE / 2 + 0.06), m.stahl));
  dreh.add(netz(zylZ(s.r + rand, -BREITE / 2 - 0.06, -BREITE / 2 - 0.02), m.stahl));
  if (s.rippen) for (let i = 0; i < 5; i++) dreh.add(netz(new THREE.TorusGeometry(s.r + 0.004, 0.008, 6, 96).translate(0, 0, -0.12 + i * 0.06), m.dunkel));
  dreh.add(netz(zylZ(Math.min(0.16, s.r * 0.45), BREITE / 2, BREITE / 2 + 0.14, 6), m.stahlHell));
  // Speichen-Andeutung, damit man das Drehen sieht
  for (let i = 0; i < 3; i++) {
    const sp = netz(new THREE.BoxGeometry(s.r * 0.9, 0.06, 0.03).translate(s.r * 0.45, 0, BREITE / 2 + 0.07), m.dunkel);
    sp.rotation.z = (i / 3) * Math.PI * 2;
    dreh.add(sp);
  }
  return { g, dreh };
}

export function baueRiementrieb(m) {
  const wurzel = gruppe('riementrieb');
  const scheiben = SCHEIBEN.map((s) => ({ ...s, ...scheibe(s, m) }));
  const koerper = gruppe('aggregate');
  const zylZ = (r, z0, z1, seg = 48) => new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2);

  const block = netz(new THREE.BoxGeometry(6.4, 6.2, 0.4).translate(-0.2, 0.1, -2.05), m.gussHell);
  koerper.add(block);
  const licht = scheiben.find((s) => s.name === 'licht');
  const klima = scheiben.find((s) => s.name === 'klima');
  const pumpe = scheiben.find((s) => s.name === 'pumpe');
  const kurbel = scheiben.find((s) => s.name === 'kurbel');
  const lichtKoerper = gruppe('lichtmaschine', netz(zylZ(0.78, -1.85, -0.35), m.stahl));
  for (let i = 0; i < 18; i++) {
    const rippe = netz(new THREE.BoxGeometry(0.06, 0.12, 1.3).translate(0, 0.8, -1.1), m.stahlHell);
    rippe.rotation.z = (i / 18) * Math.PI * 2;
    lichtKoerper.add(rippe);
  }
  lichtKoerper.position.set(licht.x, licht.y, 0);
  const klimaKoerper = gruppe('klima', netz(zylZ(0.7, -1.85, -0.4), m.gussHell), netz(zylZ(0.5, -0.4, -0.22), m.dunkel));
  klimaKoerper.position.set(klima.x, klima.y, 0);
  const pumpenKoerper = gruppe('pumpe', netz(zylZ(0.5, -1.85, -0.3, 40), m.guss));
  pumpenKoerper.position.set(pumpe.x, pumpe.y, 0);
  const kurbelKoerper = gruppe('kurbelnabe', netz(zylZ(0.55, -1.85, -0.25), m.dunkel), netz(zylZ(0.96, -0.36, -0.24, 80), m.gummi));
  kurbelKoerper.position.set(kurbel.x, kurbel.y, 0);
  koerper.add(lichtKoerper, klimaKoerper, pumpenKoerper, kurbelKoerper);

  // Spanner: Arm mit Drehpunkt und Dämpfer
  const spann = scheiben.find((s) => s.name === 'spann');
  const spanner = gruppe('spanner',
    netz(new THREE.BoxGeometry(0.95, 0.24, 0.12).translate(0.36, 0, -0.32), m.gussHell),
    netz(zylZ(0.22, -1.85, -0.25, 32).translate(0.78, 0, 0), m.guss));
  spanner.position.set(spann.x, spann.y, 0);
  spanner.rotation.z = -0.55;
  koerper.add(spanner);
  wurzel.add(koerper);
  for (const s of scheiben) wurzel.add(s.g);

  const matInnen = m.akzent.clone();
  matInnen.map = streifenTextur('#ffffff', true);
  const matAussen = m.akzent.clone();
  matAussen.map = streifenTextur('#ffffff', false);
  const riemen = gruppe('riemen');
  const { meshes, gesamt } = riemenNetz(riemenWeg(), matInnen, matAussen, m.akzent);
  for (const mesh of meshes) riemen.add(mesh);
  wurzel.add(riemen);

  const zerlegen = [
    [riemen, new THREE.Vector3(0, 0, 1.1)],
    [koerper, new THREE.Vector3(0, 0, -0.9)],
    ...scheiben.map((s, i) => [s.g, new THREE.Vector3(0, 0, 0.25 + (i % 3) * 0.18)]),
  ].map(([o, v]) => ({ o, basis: o.position.clone(), v }));
  function explodiere(f) {
    for (const z of zerlegen) z.o.position.copy(z.basis).addScaledVector(z.v, f);
  }

  let t = 0;
  function animiere(dt, { bewegt }) {
    if (bewegt) t += dt;
    const weg = t * 2.2;
    matAussen.map.offset.x = -(weg / gesamt) * 8;
    matInnen.map.offset.x = -(weg / gesamt) * 8;
    for (const s of scheiben) s.dreh.rotation.z = (s.seite * weg) / s.r;
    spanner.rotation.z = -0.55 + 0.03 * Math.sin(t * 9);
    return null;
  }
  matAussen.map.repeat.x = 8;
  matInnen.map.repeat.x = 8;

  const ankerWelt = new THREE.Vector3(0.95, 1.85, BREITE / 2);
  const leucht = new THREE.Vector3(spann.x + spann.r + DICKE, spann.y, 0);
  const hervor = [...meshes];
  for (const mesh of meshes) mesh.material.userData.akzentKopie = true;

  return {
    wurzel,
    hervor,
    zusatzMaterial: [matInnen, matAussen],
    explodiere,
    animiere,
    leuchtpunkt: (ziel = new THREE.Vector3()) => riemen.localToWorld(ziel.copy(leucht)),
    ankerpunkt: (ziel) => riemen.localToWorld(ziel.copy(ankerWelt)),
    bauteil: { zeigen: [riemen, spann.g], schnitt: [] },
    abdeckung: null,
    kamera: { ziel: new THREE.Vector3(-0.2, 0.1, 0), richtung: new THREE.Vector3(0.3, 0.22, 1), abstand: 14.5 },
  };
}
