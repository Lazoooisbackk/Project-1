// Der Himmel der Startseite als Umgebung: er spiegelt sich in Perle, Muschel und Kamera, und die Linse filmt ihn.
import * as T from 'three';
export const SONNE = new T.Vector3(-.93, .10, -.36).normalize();
/* Kurz Luft lassen, damit die Seite zwischen zwei Aufbauschritten weiter scrollt */
export const luft = (ms = 0) => new Promise((f) => setTimeout(f, ms));
/* Grafikprogramme im Hintergrund uebersetzen: einmal fuer Bilder im Speicher (Spiegelung, Linse), einmal fuer den Schirm. Sonst steht die Seite beim ersten Bild. */
export async function bereite(r, s, k, ziel, netze = [null]) {
  const programme = new Map();
  for (const n of netze) { r.setRenderTarget(ziel); let stoffe; try { stoffe = n ? r.compile(n, k, s) : r.compile(s, k); } finally { r.setRenderTarget(null); } stoffe.forEach((m) => { const q = r.properties.get(m).currentProgram; if (q) programme.set(m, q); }); await luft(); }
  const alle = [...new Set(programme.values())]; let versuche = 0; do await luft(50); while (++versuche < 160 && !alle.every((q) => q.isReady()));   // jede Nachfrage haelt kurz an, darum selten fragen
  return programme;
}
export async function baueHimmel(renderer, szene, bild) {
  const foto = await new T.TextureLoader().loadAsync(bild); if (foto.image.decode) await foto.image.decode().catch(() => {});
  foto.colorSpace = T.SRGBColorSpace; foto.wrapS = T.MirroredRepeatWrapping; foto.wrapT = T.ClampToEdgeWrapping;
  foto.generateMipmaps = false; foto.minFilter = T.LinearFilter;
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { foto: { value: foto }, licht: { value: 1 }, sonne: { value: SONNE } },
    vertexShader: 'varying vec3 vR; void main(){ vR = (modelMatrix * vec4(position, 0.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D foto; uniform float licht; uniform vec3 sonne; varying vec3 vR;
      float feld(vec3 d, vec3 m, vec3 r, float b, float h){ vec3 u = normalize(cross(r, m)); vec3 v = cross(m, u); float t = dot(d, m); if (t <= 0.0) return 0.0;
        vec2 q = abs(vec2(dot(d, u), dot(d, v)) / t) / vec2(b, h); return (1.0 - smoothstep(.35, 1.0, q.x)) * (1.0 - smoothstep(.45, 1.0, q.y)); }
      void main(){
        vec3 d = normalize(vR); float lon = atan(d.x, -d.z), lat = asin(clamp(d.y, -1.0, 1.0));
        float y = .405 - lat / 1.767; vec3 c = texture2D(foto, vec2(lon / 3.14159265 + .5, 1.0 - clamp(y, .004, .996))).rgb;
        c = mix(c, vec3(.045, .09, .22), smoothstep(0.0, .5, -y));
        c *= 1.25;
        float s = max(dot(d, sonne), 0.0);
        c += vec3(1.0, .55, .28) * (pow(s, 90.0) * 7.0 + pow(s, 10.0) * .35) * licht;
        c += vec3(1.0, .97, .94) * feld(d, normalize(vec3(-.35, .80, .55)), vec3(0., 1., .2), .62, .34) * 3.4 * licht;
        c += vec3(.80, .88, 1.0) * feld(d, normalize(vec3(.93, .22, .30)), vec3(0., 1., 0.), .16, .95) * 2.4 * licht;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const kugel = new T.Mesh(new T.SphereGeometry(60, 48, 32), mat); kugel.layers.set(1); kugel.renderOrder = -10; kugel.frustumCulled = false;
  const s = new T.Scene(); const k2 = kugel.clone(); k2.layers.set(0); s.add(k2);
  const probe = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); await bereite(renderer, s, new T.PerspectiveCamera(), probe); renderer.setRenderTarget(probe); renderer.initTexture(foto); renderer.setRenderTarget(null); await luft();
  const pm = new T.PMREMGenerator(renderer);
  if (pm._setSize && pm._allocateTargets) { pm._setSize(256); pm._allocateTargets(); if (pm._blurMaterial) { const m = new T.Mesh(new T.PlaneGeometry(1, 1), pm._blurMaterial); await bereite(renderer, m, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), probe); } await luft(); }
  const umgebung = pm.fromScene(s, .012, .1, 100).texture; pm.dispose(); probe.dispose(); await luft();
  szene.add(kugel); szene.environment = umgebung;
  return { kugel, umgebung, setzeLicht: (v) => { mat.uniforms.licht.value = v; } };
}
