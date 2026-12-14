// Werkstoffe und Grundformen für die Modelle. Alles wird im Code gebaut, es gibt keine Modelldateien.
import * as THREE from 'three';

export function werkstoffe(akzent) {
  return {
    stahl: new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.9, roughness: 0.32 }),
    stahlHell: new THREE.MeshStandardMaterial({ color: 0xd9dde1, metalness: 0.95, roughness: 0.2 }),
    guss: new THREE.MeshStandardMaterial({ color: 0x4b5058, metalness: 0.55, roughness: 0.6 }),
    gussHell: new THREE.MeshStandardMaterial({ color: 0x6a7079, metalness: 0.6, roughness: 0.5 }),
    scheibe: new THREE.MeshStandardMaterial({ color: 0x8d9298, metalness: 0.85, roughness: 0.42 }),
    dunkel: new THREE.MeshStandardMaterial({ color: 0x2a2d32, metalness: 0.5, roughness: 0.55 }),
    gummi: new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0, roughness: 0.78 }),
    belag: new THREE.MeshStandardMaterial({ color: 0x3b3430, metalness: 0.1, roughness: 0.95 }),
    feder: new THREE.MeshStandardMaterial({ color: 0x2f3440, metalness: 0.6, roughness: 0.45 }),
    akzent: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(akzent), metalness: 0.25, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.3,
      emissive: new THREE.Color(akzent), emissiveIntensity: 0.06,
    }),
    leuchten: new THREE.MeshBasicMaterial({ color: new THREE.Color(akzent), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
}

// Drehkörper um die X-Achse aus einem Profil [[radius, x], ...]
export function drehkoerperX(profil, segmente = 64) {
  const g = new THREE.LatheGeometry(profil.map(([r, x]) => new THREE.Vector2(Math.max(0.0001, r), x)), segmente);
  g.rotateZ(-Math.PI / 2);
  return g;
}

export function zylinderX(r, x0, x1, segmente = 48, offen = false) {
  const g = new THREE.CylinderGeometry(r, r, Math.abs(x1 - x0), segmente, 1, offen);
  g.rotateZ(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, 0);
  return g;
}

export function zylinderY(r, y0, y1, segmente = 40) {
  const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), segmente);
  g.translate(0, (y0 + y1) / 2, 0);
  return g;
}

// Ring (Scheibe mit Loch) um die X-Achse
export function ringX(rInnen, rAussen, x0, x1, segmente = 72) {
  return drehkoerperX([[rInnen, x0], [rAussen, x0], [rAussen, x1], [rInnen, x1], [rInnen, x0]], segmente);
}

// Stab zwischen zwei Punkten
export function stab(a, b, r, segmente = 20) {
  const richtung = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, richtung.length(), segmente);
  g.translate(0, richtung.length() / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), richtung.clone().normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  return g;
}

export function rohr(punkte, r, segmente = 80, radial = 16) {
  const kurve = new THREE.CatmullRomCurve3(punkte, false, 'centripetal');
  return new THREE.TubeGeometry(kurve, segmente, r, radial, false);
}

// Faltenbalg (Manschette) entlang X: weit bei xWeit, eng bei xEng
export function balg(rWeit, rEng, xWeit, xEng, falten = 5, segmente = 56) {
  const xa = Math.min(xWeit, xEng), xb = Math.max(xWeit, xEng);
  const radius = (x) => {
    const u = (x - xWeit) / (xEng - xWeit);
    const basis = rWeit + (rEng - rWeit) * Math.pow(u, 0.85);
    const welle = 0.5 - 0.5 * Math.cos(u * falten * Math.PI * 2);
    const amp = 0.09 * (1 - u * 0.55) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 6);
    return basis - amp * welle;
  };
  const n = 140;
  const profil = [[0.0001, xa], [radius(xa) * 0.97, xa]];
  for (let i = 0; i <= n; i++) {
    const x = xa + ((xb - xa) * i) / n;
    profil.push([radius(x), x]);
  }
  profil.push([radius(xb) * 0.97, xb], [0.0001, xb]);
  return drehkoerperX(profil, segmente);
}

// Profil mit harten Kanten: jeder innere Punkt doppelt, damit die Normalen nicht verschmieren
export function kantig(profil) {
  const out = [];
  profil.forEach((p, i) => {
    out.push(p);
    if (i > 0 && i < profil.length - 1) out.push([p[0], p[1]]);
  });
  return out;
}

// Kreisring-Ausschnitt in der YZ-Ebene, Dicke entlang X. Winkel 0 zeigt nach vorn (+Z), 90° nach oben (+Y).
export function sektor(rInnen, rAussen, winkelMitte, winkelBreite, x0, x1, fase = 0.02) {
  const form = new THREE.Shape();
  const a0 = winkelMitte - winkelBreite / 2, a1 = winkelMitte + winkelBreite / 2;
  form.absarc(0, 0, rAussen, a0, a1, false);
  form.absarc(0, 0, rInnen, a1, a0, true);
  form.closePath();
  const tiefe = Math.abs(x1 - x0) - 2 * fase;
  const g = new THREE.ExtrudeGeometry(form, {
    depth: Math.max(0.001, tiefe), bevelEnabled: fase > 0, bevelThickness: fase, bevelSize: fase, bevelSegments: 2, curveSegments: 32,
  });
  // Form liegt in XY (x wird Welt-Z, y bleibt Welt-Y), die Tiefe zeigt danach entlang −X
  g.rotateY(-Math.PI / 2);
  g.translate(Math.max(x0, x1) - fase, 0, 0);
  return g;
}

export function netz(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  if (name) m.name = name;
  return m;
}

export function gruppe(name, ...kinder) {
  const g = new THREE.Group();
  g.name = name;
  for (const k of kinder) if (k) g.add(k);
  return g;
}
