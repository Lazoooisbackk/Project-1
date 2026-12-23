// Shello: schwarze Perle mit Gesicht, zwei biegsame Arme, zwei Beine, orange Muschel (unten Brett, oben Segel).
import * as T from 'three';
import { KORN } from './kamera.js';
import { luft } from './himmel.js';
export const BRETT_L = 3.35, BRETT_B = 3.5;
const FARBEN = `vec3 oel(float t){ return .5 + .5 * cos(6.28318 * (t + vec3(0.0, .33, .67))); }`;

/* ---------- Perle: spiegelt live, was um sie herum ist (Kamera, Muschel, Himmel) ---------- */
export function perlenStoff(spiegel, gesicht) {
  return new T.ShaderMaterial({
    defines: gesicht ? { GESICHT: 1 } : {},
    uniforms: { spiegel: { value: spiegel }, auge: { value: 1 }, froh: { value: 0 }, mund: { value: 1 }, blick: { value: new T.Vector2() } },
    vertexShader: `attribute float dunkel; varying float vD; varying vec3 vN, vP, vO; void main(){ vO = position; vD = dunkel; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz;
      vN = normalize(mat3(transpose(inverse(modelMatrix))) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform samplerCube spiegel; uniform float auge, froh, mund; uniform vec2 blick; varying vec3 vN, vP, vO; varying float vD;
      ${KORN} ${FARBEN}
      #ifdef GESICHT
      float ell(vec2 q, vec2 s){ float k = length(q / s); return (k - 1.0) * min(s.x, s.y) * 1.15; }
      #endif
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vP); float nv = clamp(dot(N, V), 0.0, 1.0);
        vec3 R = reflect(-V, N); vec3 umwelt = textureCube(spiegel, R).rgb;
        vec3 q = normalize(vO + 1e-4) * 1.5; float w = n3(q * 1.3 + 4.0); float dick = n3(q + w * 1.6) * 1.1 + (1.0 - nv) * .95;
        vec3 schiller = oel(dick);
        float F = .085 + .915 * pow(1.0 - nv, 4.2);
        vec3 c = umwelt * F * mix(vec3(1.0), schiller * 1.5, .34 * smoothstep(.05, .5, 1.0 - nv) * (1.0 - .75 * smoothstep(.72, 1.0, 1.0 - nv)) + .14);
        #ifndef GESICHT
          c = umwelt * (.064 + .42 * pow(1.0 - nv, 4.0)); c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .55); c *= 1.0 - .93 * vD; c += vec3(.0032, .0035, .005) * (1.0 - vD);
        #else
          c += vec3(.0035, .004, .007) + schiller * .006 * (1.0 - nv);
          vec3 p = normalize(vO); p.xz = vec2(p.x * cos(blick.x) - p.z * sin(blick.x), p.x * sin(blick.x) + p.z * cos(blick.x)); p.yz = vec2(p.y * cos(blick.y) - p.z * sin(blick.y), p.y * sin(blick.y) + p.z * cos(blick.y));
          vec2 g = vec2(atan(p.x, p.z), asin(p.y)); float weich = fwidth(g.y) * 1.1 + .0008;
          float an = step(0.0, p.z);
          vec2 s = vec2(.083, .168 * max(auge, .06)); vec2 l = g - vec2(-.265, .085), r = g - vec2(.265, .085);
          float dl = ell(l, s), dr = ell(r, s);
          if (froh > .01) { vec2 u = vec2(0.0, -.115 - .10 * (1.0 - froh) * 4.0); vec2 s2 = vec2(.098, .165); dl = max(dl, -ell(l - u, s2)); dr = max(dr, -ell(r - u, s2)); }
          float d = min(dl, dr);
          float br = mix(.085, .165, mund), hoch = mix(.5, 3.3, mund); float x = g.x, y = g.y + .215; float f = hoch * x * x - .03;
          float m = abs(y - f) / sqrt(1.0 + pow(2.0 * hoch * x, 2.0)) - .0125 * sqrt(max(0.0, 1.0 - pow(x / br, 2.0))); if (abs(x) > br) m = 1.0;
          d = min(d, m); float drin = (1.0 - smoothstep(-weich, weich, d)) * an;
          c = mix(c, vec3(1.55, 1.58, 1.65), drin); c += vec3(.55, .62, .85) * exp(-max(d, 0.0) * 42.0) * .16 * an;
        #endif
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/* ---------- Muschel ---------- */
/* Umriss der Muschel: glatte Grundform und dazu, wie weit die Wellen am Rand hinaus gehen */
function grundform(phi, L, B) { const y = L * .5 + L * .5 * Math.cos(phi); return [B * .5 * Math.sin(phi) * (1 - .40 * Math.exp(-((y / L / .25) ** 2))), y]; }
function wellen(phi) { return 1 + .115 * T.MathUtils.smoothstep(Math.cos(phi), -.62, .05) * (Math.sqrt(Math.cos(4.5 * phi) ** 2 + .30) - .87); }
function umriss(phi, L, B) { const [x, y] = grundform(phi, L, B), f = wellen(phi); return [x * f, L * .5 + (y - L * .5) * f]; }
/* Zur Mitte hin wird die Mulde ein reines Oval: so spiegelt sie ohne Knick */
const mulde = (t, tief) => -tief * (1 - (.7 * t * t + .3 * t * t * t));
const oval = (phi, x, B, tw) => T.MathUtils.lerp(Math.hypot(x / (B * .5), Math.cos(phi)), 1, T.MathUtils.smootherstep(tw, .1, 1));
/* Die Schale ist innen eine glatte Mulde. Die Wellen schneiden nur ihren Rand zu, sie laufen nicht als Kanten bis in die Mitte. */
function schale(L, B, tief, aussen, bauch) {
  const N = 288, M = 48, pos = [], idx = []; const my = L * .5;
  for (let j = 0; j <= M; j++) { const t = j / M;
    for (let i = 0; i <= N; i++) { const phi = (i / N) * Math.PI * 2, [ox, oy] = grundform(phi, L, B), tw = t * (1 + (wellen(phi) - 1) * t ** 4); const x = ox * tw, y = my + (oy - my) * tw;
      const a = Math.atan2(x, y + .35), rippe = aussen ? Math.cos(a * 15) * T.MathUtils.smoothstep(y / L, .12, .75) * .055 * T.MathUtils.smoothstep(t, .1, .8) : 0;
      let z = mulde(tw * oval(phi, ox, B, tw), tief) + rippe; if (aussen) z -= bauch * Math.pow(Math.max(0, 1 - Math.pow(T.MathUtils.lerp(Math.min(1, tw), t, T.MathUtils.smoothstep(t, .6, 1)), 3.2)), .62) + .03;
      pos.push(x, y, z); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (aussen) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (N + 1), b = a + N; const v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  for (let i = 0; i <= N; i++) n.setXYZ(i, 0, 0, aussen ? -1 : 1);
  return g;
}
const WELT_V = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt, vOrt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position; vWelt = (modelMatrix * vec4(position, 1.0)).xyz;'); };
/* Die Perle wirft auf die Muschel einen weichen Schatten und spiegelt sich darin (gerechnet, ohne Schattenkarte) */
const PERLE_DA = `{ vec3 nW = inverseTransformDirection(normal, viewMatrix), vW = normalize(cameraPosition - vWelt), l = perle.xyz - vWelt; float d2 = dot(l, l), dd = sqrt(d2);
   float zu = max(dot(nW, l / dd), 0.0) * perle.w * perle.w / d2; outgoingLight *= 1.0 - .78 * clamp(zu, 0.0, 1.0);
   vec3 rW = reflect(-vW, nW); float b = dot(l, rW); if (b > 0.0) { float q = sqrt(max(d2 - b * b, 0.0)); float h = 1.0 - smoothstep(perle.w * .80, perle.w * 1.12, q); outgoingLight *= 1.0 - h * SPIEGEL * smoothstep(0.0, .75, b); }
   for (int i = 0; i < 2; i++) { vec3 m = fuss[i].xyz - vWelt; float r = length(m) / fuss[i].w; outgoingLight *= 1.0 - .72 * exp(-r * r * 1.5) * smoothstep(-.12, .02, dot(nW, m)); } }`;
function stoffe(umgebung, perle, fuss) {
  const innen = new T.MeshPhysicalMaterial({ color: 0xd9d2dc, roughness: .17, metalness: .12, clearcoat: 1, clearcoatRoughness: .06, iridescence: .9, iridescenceIOR: 1.55, iridescenceThicknessRange: [320, 320], envMap: umgebung, envMapIntensity: 1.05 });
  innen.onBeforeCompile = (s) => { WELT_V(s); s.uniforms.perle = perle; s.uniforms.fuss = fuss;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWelt, vOrt; uniform vec4 perle, fuss[2];\n${KORN}\n${FARBEN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 q = vOrt * vec3(1.15, .62, 1.0); float w = n3(q * 1.4 + 9.0); float t = n3(q * 1.1 + w * 2.6) * 1.35 + n3(q * 5.0 + w * 3.0) * .22; float nvv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
          vec3 b = oel(t + (1.0 - nvv) * .7 + .05); diffuseColor.rgb *= mix(vec3(1.0), b * 1.35 + .18, .62); }`)
      .replace('#include <opaque_fragment>', PERLE_DA.replace('SPIEGEL', '.62') + '\n#include <opaque_fragment>'); };
  const orange = new T.MeshPhysicalMaterial({ color: 0xff4200, roughness: .38, clearcoat: .6, clearcoatRoughness: .12, envMap: umgebung, envMapIntensity: .72, emissive: 0xa02a00, emissiveIntensity: .34 });
  orange.onBeforeCompile = (s) => { WELT_V(s); s.uniforms.perle = perle; s.uniforms.fuss = fuss;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWelt, vOrt; uniform vec4 perle, fuss[2];').replace('#include <opaque_fragment>', PERLE_DA.replace('SPIEGEL', '.30') + '\n#include <opaque_fragment>'); };
  return { innen, orange };
}
function haelfte(L, B, tief, st, bauch, rand) {
  const g = new T.Group(); g.add(new T.Mesh(schale(L, B, tief, false), st.innen), new T.Mesh(schale(L, B, tief, true, bauch), st.orange));
  const pts = []; for (let i = 0; i < 180; i++) { const [x, y] = umriss((i / 180) * Math.PI * 2, L, B); pts.push(new T.Vector3(x, y, mulde(wellen((i / 180) * Math.PI * 2), tief) - .03)); }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 360, rand, 24, true), st.orange)); return g;
}

/* ---------- biegsamer Arm ---------- */
export class Arm {
  constructor(stoff, r0, r1) { this.N = 30; this.M = 18; this.r0 = r0; this.r1 = r1; const n = (this.N + 1) * (this.M + 1); const g = this.g = new T.BufferGeometry();
    this.p = new Float32Array(n * 3); this.n = new Float32Array(n * 3); const idx = []; for (let i = 0; i < this.N; i++) for (let j = 0; j < this.M; j++) { const a = i * (this.M + 1) + j, b = a + this.M + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new T.BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.BufferAttribute(this.n, 3)); this.d = new Float32Array(n); g.setAttribute('dunkel', new T.BufferAttribute(this.d, 1)); g.setIndex(idx); this.netz = new T.Mesh(g, stoff); this.netz.frustumCulled = false;
    this.k = new T.CubicBezierCurve3(new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()); this.q = new T.Vector3(); this.t = new T.Vector3(); this.u = new T.Vector3(); this.w = new T.Vector3(); }
  /* mitte = Koerper: wo der Arm aus der Perle kommt, liegt ein weicher Schatten */
  setze(a, b, c, d, mitte) { this.k.v0.copy(a); this.k.v1.copy(b); this.k.v2.copy(c); this.k.v3.copy(d); const { N, M, p, n, q, t, u, w } = this; u.set(0, 0, 1); let o = 0;
    /* Der Arm geht immer aussen um die Perle herum, nie durch sie durch */
    const L = this.L || (this.L = Array.from({ length: N + 1 }, () => new T.Vector3()));
    for (let i = 0; i <= N; i++) { const s = i / N; this.k.getPoint(s, L[i]); q.copy(L[i]).sub(mitte); const e = q.length(), min = 1.0 + this.r0 * 1.04, fehlt = min - e; if (fehlt > 0) L[i].addScaledVector(q.divideScalar(e || 1), fehlt * T.MathUtils.smoothstep(s, .04, .46)); }
    for (let w = 0; w < 8; w++) for (let i = 1; i < N; i++) L[i].multiplyScalar(.5).addScaledVector(L[i - 1], .25).addScaledVector(L[i + 1], .25);
    for (let i = 0; i <= N; i++) { const s = i / N; q.copy(L[i]); t.copy(L[Math.min(N, i + 1)]).sub(L[Math.max(0, i - 1)]).normalize(); u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u); const r = T.MathUtils.lerp(this.r0, this.r1, s);
      for (let j = 0; j <= M; j++) { const f = (j / M) * Math.PI * 2, x = Math.cos(f), y = Math.sin(f); const nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; p[o++] = q.x + nx * r; p[o++] = q.y + ny * r; p[o++] = q.z + nz * r; this.d[o / 3 - 1] = 1 - T.MathUtils.smoothstep(Math.hypot(p[o - 3] - mitte.x, p[o - 2] - mitte.y, p[o - 1] - mitte.z), .99, 1.17); } }
    this.g.attributes.dunkel.needsUpdate = true;
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; }
}

export async function baueShello(umgebung, spiegelLive, spiegelRuhig, daten) {
  const perle = { value: new T.Vector4(0, 0, 0, 1) }; const fuss = { value: [new T.Vector4(0, 0, 0, .3), new T.Vector4(0, 0, 0, .3)] }; const st = stoffe(umgebung, perle, fuss);
  const haut = perlenStoff(spiegelLive, true), glied = perlenStoff(spiegelRuhig, false);
  const flug = new T.Group();                                  // alles, was fliegt
  const muschel = new T.Group(); flug.add(muschel);            // dreht sich beim Trick
  const brett = haelfte(BRETT_L, BRETT_B, .15, st, .34, .098); brett.rotation.x = Math.PI / 2; brett.scale.z = -1;   // liegt flach, Perlmutt nach oben
  brett.position.set(0, 0, -1.55); await luft();
  const segelHalter = new T.Group(); segelHalter.position.set(0, .16, -1.55); const segel = haelfte(BRETT_L * .98, BRETT_B * 1.04, .42, st, .16, .112); segelHalter.add(segel); segelHalter.rotation.x = -.30; await luft();
  const scharnier = new T.Mesh(new T.CapsuleGeometry(.17, .95, 8, 24), st.orange); scharnier.rotation.z = Math.PI / 2; scharnier.position.set(0, .06, -1.6);
  muschel.add(brett, segelHalter, scharnier);
  const koerper = new T.Group(); koerper.position.set(0, 1.22, .12); flug.add(koerper);
  const kugel = new T.Mesh(new T.SphereGeometry(1, 96, 64), haut); koerper.add(kugel);
  const bg = daten.bein, beine = [-1, 1].map((x) => { const m = new T.Mesh(bg, glied); m.userData = { x: x * .60, z: x < 0 ? .30 : .02, dreh: x * .42 - .05, kipp: x * .27 }; flug.add(m); return m; });
  const armHalt = new Arm(glied, .178, .150), armFrei = new Arm(glied, .178, .148);
  const faust = new T.Mesh(daten.faust, glied), winkHand = new T.Mesh(daten.wink, glied);
  return { flug, muschel, brett, segelHalter, segel, koerper, kugel, beine, armHalt, armFrei, faust, winkHand, haut, glied, perle, fuss, st };
}
