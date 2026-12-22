// Die Kamera in Shellos Hand: 23 Teile aus Blender mit echten Gelenken (drehen, neigen) und drehbarem Bildschirm.
import * as T from 'three';
const MM = .001; export const GROSS = 2.2 / .1397;   // 13,97 cm -> 2,2 Einheiten
const v = (x, y, z) => new T.Vector3(x, z, -y).multiplyScalar(MM);   // Blender mm -> glTF m
const WEG = { Schulter: [0, 0, 7], Lautsprecher: [0, 10, 0], LED: [0, 12, 0], Bedienfeld: [0, 0, 0], 'Ruecken-Platte': [0, -13, 27],
  'Bildschirm-Modul': [0, 15, 0], Bildschirm: [0, 27, 0], Joystick: [0, 25, -3], Aufnahmeknopf: [0, 25, -3], 'Pan-Motor': [0, 0, 15],
  'Gimbal-Arm': [-15, 0, 22], 'Motor-Deckel': [-28, 0, 22], 'C-Rahmen': [-4, 0, 30], 'Deckel-oben': [0, 0, 45], 'Deckel-unten': [0, 0, 21],
  'Kopf-hinten': [0, -24, 30], 'Kopf-vorne': [0, 8, 30], 'Kamera-Rahmen': [0, 19, 30], 'Linsen-Tubus': [0, 30, 30], 'Linsen-Innen': [0, 41, 30],
  'Weitwinkel-Aufsatz': [0, 53, 30], 'Aufsatz-Glas': [0, 66, 30] };
const PAN = ['Gimbal-Arm', 'Motor-Deckel'], NEIG = ['C-Rahmen', 'Deckel-oben', 'Deckel-unten'],
  KOPF = ['Kopf-vorne', 'Kopf-hinten', 'Kamera-Rahmen', 'Weitwinkel-Aufsatz', 'Linsen-Tubus', 'Linsen-Innen', 'Aufsatz-Glas'], SCHIRM = ['Bildschirm-Modul', 'Bildschirm'];
export const KORN = `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
 float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function koernung(m, fein, tief) {   // feine Narbung wie beim echten Kunststoff, ohne Bilddatei
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt;\n' + KORN)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q = vOrt * ${fein.toFixed(1)}; float nah = 1.0 - smoothstep(.25, .9, length(fwidth(q)));
          if (nah > 0.0) { float a = n3(q); vec3 g = vec3(n3(q + vec3(.15,0,0)) - a, n3(q + vec3(0,.15,0)) - a, n3(q + vec3(0,0,.15)) - a) / .15;
            g -= dot(g, normal) * normal; normal = normalize(normal - g * ${tief.toFixed(3)} * nah); } }`);
  };
  m.customProgramCacheKey = () => 'korn' + fein + '_' + tief;
}
export function baueKamera(umgebung, g) {
  g.updateMatrixWorld(true);
  const nach = {}, teile = [];
  for (const n of Object.keys(WEG).concat('Griff')) nach[n] = g.getObjectByName(n) || g.getObjectByName(n.replace(/[^\w-]/g, ''));
  const fertig = new Map();
  const mach = (m) => { if (fertig.has(m)) return fertig.get(m); const P = (o) => new T.MeshPhysicalMaterial({ name: m.name, color: m.color, roughness: m.roughness, metalness: m.metalness, envMap: umgebung, ...o }); let n;
    switch (m.name) {
      case 'Gehaeuse': n = P({ roughness: .46, clearcoat: .22, clearcoatRoughness: .42 }); koernung(n, 2400, .10); break;
      case 'Leder': case 'Rillen': n = P({ roughness: .5, clearcoat: .14, clearcoatRoughness: .5 }); koernung(n, 2100, .16); break;
      case 'Schulter': n = P({ roughness: .33, clearcoat: .35, clearcoatRoughness: .25 }); break;
      case 'Gimbal': n = P({ color: new T.Color('#17171a'), roughness: .27, metalness: .35, clearcoat: .4, clearcoatRoughness: .2 }); break;
      case 'Deckel': n = P({ roughness: .34, metalness: .3 }); break;
      case 'Knopf': case 'Gummi': n = P({ roughness: .4, clearcoat: .3, clearcoatRoughness: .3 }); break;
      case 'Rahmen': case 'Aufsatz_glatt': n = P({ roughness: .18, clearcoat: .7, clearcoatRoughness: .08 }); break;
      case 'Orange': n = P({ color: new T.Color('#e86a08'), emissive: new T.Color('#e05c00'), emissiveIntensity: .25 }); break;
      case 'LED': n = P({ color: new T.Color(0), emissive: new T.Color('#2bff66'), emissiveIntensity: 3 }); break;
      case 'Linse_Element': n = P({ roughness: .02, specularColor: new T.Color('#6dffb0'), iridescence: .6, iridescenceIOR: 1.38, iridescenceThicknessRange: [300, 300] }); break;
      case 'Linse_Kern': n = P({ roughness: .03, specularColor: new T.Color('#d8f08a') }); break;
      case 'Glas_Linse': n = P({ color: new T.Color(0), roughness: 0, ior: 1.52, specularColor: new T.Color('#8dffc4'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, envMapIntensity: .8 }); break;
      default: n = P({}); }
    fertig.set(m, n); return n; };
  g.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(mach) : mach(o.material); });
  const gruppe = (x, y, z, in_) => { const q = new T.Group(); q.position.copy(v(x, y, z)); in_.add(q); q.updateMatrixWorld(true); return q; };
  const pan = gruppe(0, -1, 96.5, g), neig = new T.Group(), kopf = new T.Group(), schirm = gruppe(0, 13, 63, g);
  neig.position.copy(v(-22, -1, 121.7)).sub(v(0, -1, 96.5)); pan.add(neig); kopf.position.copy(v(5, -1, 121.7)).sub(v(-22, -1, 121.7)); neig.add(kopf); g.updateMatrixWorld(true);
  PAN.forEach((n) => pan.attach(nach[n])); NEIG.forEach((n) => neig.attach(nach[n])); KOPF.forEach((n) => kopf.attach(nach[n])); SCHIRM.forEach((n) => schirm.attach(nach[n]));
  for (const [n, w] of Object.entries(WEG)) teile.push({ n, o: nach[n], ruhe: nach[n].position.clone(), weg: v(...w), verz: 0 });
  teile.forEach((t) => { t.verz = .25 * (1 - Math.min(1, Math.max(0, (WEG[t.n][2] + 3) / 48))); });
  // Linse = echte zweite Kamera, die filmt, was vor ihr ist
  const linse = new T.PerspectiveCamera(80, 28 / 47, .05, 200); linse.position.copy(v(5, 17.5, 121.7)).sub(v(5, -1, 121.7)); linse.layers.enable(1); kopf.add(linse);
  // Bildschirm zeigt das Bild der Linse
  const ziel = new T.WebGLRenderTarget(420, 704, { type: T.HalfFloatType, samples: 4 });
  const glas = nach.Bildschirm; let sm = glas; glas.traverse((o) => { if (o.isMesh) sm = o; });
  const p = sm.geometry.attributes.position, uv = new Float32Array(p.count * 2); sm.geometry.computeBoundingBox(); const b = sm.geometry.boundingBox;
  for (let i = 0; i < p.count; i++) { uv[2 * i] = (b.max.x - p.getX(i)) / (b.max.x - b.min.x); uv[2 * i + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); }
  sm.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2)); ziel.texture.center.set(.5, .5);
  const anzeige = new T.MeshPhysicalMaterial({ color: 0, roughness: .08, envMap: umgebung, envMapIntensity: .35, emissive: 0xffffff, emissiveMap: ziel.texture, emissiveIntensity: 1.15 });
  sm.material = anzeige;
  const innen = new T.Group(); innen.add(g); innen.rotation.y = Math.PI; innen.scale.setScalar(GROSS);
  const kamera = new T.Group(); kamera.add(innen);
  const led = [...fertig.values()].find((m) => m.name === 'LED');
  return { kamera, innen, pan, neig, kopf, schirm, linse, ziel, anzeige, teile, led, nach };
}
